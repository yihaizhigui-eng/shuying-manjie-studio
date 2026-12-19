import { AppError } from "../errors.ts";
import { xaiImageResolution } from "./aspect.ts";
import { asRecord, asString, mediaToUrlOrData, pickTokens } from "./media.ts";
import type { GatewayTransport, ImageRequest, ImageResult } from "./types.ts";

export function buildXaiImageBody(modelId: string, request: ImageRequest) {
  const body: Record<string, unknown> = {
    model: modelId,
    prompt: request.prompt,
    n: 1,
    aspect_ratio: request.aspectRatio,
    resolution: xaiImageResolution(request.resolution),
    response_format: "b64_json",
  };
  const refs = request.references || [];
  if (refs.length === 1) {
    body.image = { url: mediaToUrlOrData(refs[0]) };
  } else if (refs.length > 1) {
    body.images = refs.slice(0, 3).map((ref) => ({ url: mediaToUrlOrData(ref) }));
  }
  return body;
}

export async function generateXaiImage(
  transport: GatewayTransport,
  apiKey: string,
  modelId: string,
  request: ImageRequest,
): Promise<ImageResult> {
  const hasRefs = Boolean(request.references?.length);
  const response = await transport.request({
    method: "POST",
    path: hasRefs ? "/v1/images/edits" : "/v1/images/generations",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: buildXaiImageBody(modelId, request),
  });
  const json = asRecord(response.json) || {};
  if (response.status >= 400) {
    throw new AppError("upstream_error", asString(asRecord(json.error)?.message) || asString(json.message) || "出图失败");
  }
  const data = Array.isArray(json.data) ? asRecord(json.data[0]) : null;
  if (!data) throw new AppError("upstream_error", "图像接口没有返回图片");
  return {
    kind: "image",
    b64: asString(data.b64_json) || undefined,
    url: asString(data.url) || undefined,
    mimeType: asString(data.mime_type) || "image/jpeg",
    tokens: pickTokens(json),
  };
}
