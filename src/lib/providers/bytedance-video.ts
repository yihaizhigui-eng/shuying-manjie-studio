import { AppError } from "../errors.ts";
import { clampVideoDuration } from "./aspect.ts";
import { asRecord, asString, mediaToUrlOrData, pickTokens } from "./media.ts";
import type { GatewayTransport, VideoPollResult, VideoRequest, VideoSubmitResult } from "./types.ts";

export function buildByteDanceVideoBody(modelId: string, request: VideoRequest) {
  const content: Array<Record<string, unknown>> = [{ type: "text", text: request.prompt }];
  if (request.firstFrame) {
    content.push({
      type: "image_url",
      image_url: { url: mediaToUrlOrData(request.firstFrame) },
      role: "first_frame",
    });
  }
  for (const ref of request.references || []) {
    content.push({
      type: "image_url",
      image_url: { url: mediaToUrlOrData(ref) },
      role: "reference_image",
    });
  }
  return {
    model: modelId,
    content,
    duration: clampVideoDuration(request.durationSec),
    resolution: request.resolution || "720p",
    ratio: request.aspectRatio,
  };
}

export async function submitByteDanceVideo(
  transport: GatewayTransport,
  apiKey: string,
  modelId: string,
  request: VideoRequest,
): Promise<VideoSubmitResult> {
  const response = await transport.request({
    method: "POST",
    path: "/api/v3/contents/generations/tasks",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: buildByteDanceVideoBody(modelId, request),
  });
  const json = asRecord(response.json) || {};
  if (response.status >= 400) {
    throw new AppError("upstream_error", asString(asRecord(json.error)?.message) || asString(json.message) || "视频提交失败");
  }
  const taskId = asString(json.id);
  if (!taskId) throw new AppError("upstream_error", "网关未返回任务 id");
  return { kind: "video-task", taskId };
}

export async function pollByteDanceVideo(
  transport: GatewayTransport,
  apiKey: string,
  taskId: string,
): Promise<VideoPollResult> {
  const response = await transport.request({
    method: "GET",
    path: `/api/v3/contents/generations/tasks/${encodeURIComponent(taskId)}`,
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  const json = asRecord(response.json) || {};
  const status = asString(json.status);
  if (status === "queued" || status === "running") {
    return { status, taskId };
  }
  if (status === "succeeded") {
    const content = asRecord(json.content) || {};
    const url = asString(content.video_url);
    if (!url) throw new AppError("upstream_error", "任务成功但没有视频地址");
    return { status: "succeeded", taskId, url, tokens: pickTokens(json) };
  }
  const error = asRecord(json.error) || {};
  return {
    status: "failed",
    taskId,
    errorCode: asString(error.code) || status || "failed",
    message: asString(error.message) || asString(json.message) || "视频生成失败",
  };
}
