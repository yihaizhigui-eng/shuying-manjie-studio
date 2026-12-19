import { AppError } from "../errors.ts";
import { clampVideoDuration } from "./aspect.ts";
import { asRecord, asString, mediaToUrlOrData, pickTokens } from "./media.ts";
import type { GatewayTransport, VideoPollResult, VideoRequest, VideoSubmitResult } from "./types.ts";

export function buildXaiVideoBody(modelId: string, request: VideoRequest) {
  const body: Record<string, unknown> = {
    model: modelId,
    prompt: request.prompt,
    duration: clampVideoDuration(request.durationSec),
    aspect_ratio: request.aspectRatio,
    resolution: request.resolution || "720p",
  };
  if (request.firstFrame) {
    body.image = { url: mediaToUrlOrData(request.firstFrame) };
  } else if (request.references?.length) {
    body.reference_images = request.references.map((ref) => ({ url: mediaToUrlOrData(ref) }));
  }
  return body;
}

export async function submitXaiVideo(
  transport: GatewayTransport,
  apiKey: string,
  modelId: string,
  request: VideoRequest,
): Promise<VideoSubmitResult> {
  const response = await transport.request({
    method: "POST",
    path: "/v1/videos/generations",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: buildXaiVideoBody(modelId, request),
  });
  const json = asRecord(response.json) || {};
  if (response.status >= 400) {
    throw new AppError("upstream_error", asString(json.error) || asString(json.message) || "视频提交失败");
  }
  const taskId = asString(json.request_id) || asString(json.id);
  if (!taskId) throw new AppError("upstream_error", "网关未返回 request_id");
  return { kind: "video-task", taskId };
}

export async function pollXaiVideo(
  transport: GatewayTransport,
  apiKey: string,
  taskId: string,
): Promise<VideoPollResult> {
  const response = await transport.request({
    method: "GET",
    path: `/v1/videos/${encodeURIComponent(taskId)}`,
    headers: { Authorization: `Bearer ${apiKey}` },
  });
  const json = asRecord(response.json) || {};
  const status = asString(json.status);
  if (status === "pending" || status === "processing" || status === "queued" || status === "running") {
    return { status: status === "running" || status === "processing" ? "running" : "queued", taskId };
  }
  if (status === "done" || status === "succeeded") {
    const video = asRecord(json.video) || json;
    const respect = video.respect_moderation;
    if (respect === false) {
      return { status: "failed", taskId, errorCode: "moderation", message: "视频未通过审核" };
    }
    const url = asString(video.url) || asString(asRecord(json.video)?.url);
    if (!url) throw new AppError("upstream_error", "任务完成但没有视频地址");
    return { status: "succeeded", taskId, url, tokens: pickTokens(json) };
  }
  return {
    status: "failed",
    taskId,
    errorCode: asString(json.error) || status || "failed",
    message: asString(asRecord(json.error)?.message) || asString(json.message) || "视频生成失败",
  };
}
