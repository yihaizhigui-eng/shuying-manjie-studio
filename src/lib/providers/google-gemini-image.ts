import { AppError } from "../errors.ts";
import { geminiImageSize } from "./aspect.ts";
import { asRecord, asString, parseDataUri, pickTokens } from "./media.ts";
import type { GatewayTransport, ImageRequest, ImageResult } from "./types.ts";

export function buildGeminiImageBody(request: ImageRequest) {
  const parts: Array<Record<string, unknown>> = [{ text: request.prompt }];
  for (const ref of request.references || []) {
    const raw = ref.dataUri || ref.url || "";
    const parsed = parseDataUri(raw);
    if (parsed) {
      parts.push({
        inline_data: {
          mime_type: parsed.mimeType,
          data: parsed.b64,
        },
      });
    }
  }
  return {
    contents: [{ role: "user", parts }],
    generationConfig: {
      responseModalities: ["IMAGE"],
      responseFormat: {
        image: {
          aspectRatio: request.aspectRatio,
          imageSize: geminiImageSize(request.resolution),
        },
      },
    },
  };
}

export function extractGeminiImage(json: Record<string, unknown>): ImageResult {
  const candidates = Array.isArray(json.candidates) ? json.candidates : [];
  for (const candidate of candidates) {
    const content = asRecord(asRecord(candidate)?.content);
    const parts = Array.isArray(content?.parts) ? content.parts : [];
    for (const part of parts) {
      const rec = asRecord(part);
      const inline = asRecord(rec?.inline_data) || asRecord(rec?.inlineData);
      const b64 = asString(inline?.data);
      if (b64) {
        return {
          kind: "image",
          b64,
          mimeType: asString(inline?.mime_type || inline?.mimeType) || "image/png",
          tokens: pickTokens(json),
        };
      }
    }
  }
  throw new AppError("upstream_error", "图像接口没有返回图片");
}

export async function generateGeminiImage(
  transport: GatewayTransport,
  apiKey: string,
  modelId: string,
  request: ImageRequest,
): Promise<ImageResult> {
  const response = await transport.request({
    method: "POST",
    path: `/v1beta/models/${encodeURIComponent(modelId)}:generateContent`,
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: buildGeminiImageBody(request),
  });
  const json = asRecord(response.json) || {};
  if (response.status >= 400) {
    throw new AppError("upstream_error", asString(asRecord(json.error)?.message) || asString(json.message) || "出图失败");
  }
  return extractGeminiImage(json);
}
