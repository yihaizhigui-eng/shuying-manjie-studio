import { AppError } from "../errors.ts";
import { clampImageCount, openaiImageSize } from "./aspect.ts";
import { asRecord, asString, decodeBase64, parseDataUri, pickTokens } from "./media.ts";
import type { GatewayForm, GatewayTransport, ImageRequest, ImageResult } from "./types.ts";

export function buildOpenAiImageJson(modelId: string, request: ImageRequest) {
  return {
    model: modelId,
    prompt: request.prompt,
    size: openaiImageSize(request.aspectRatio),
    quality: "medium",
    n: clampImageCount(request.n),
  };
}

export function buildOpenAiImageEditForm(modelId: string, request: ImageRequest): GatewayForm {
  const files = (request.references || []).map((ref, index) => {
    const data = ref.dataUri || ref.url || "";
    const parsed = parseDataUri(data);
    const bytes = parsed ? decodeBase64(parsed.b64) : decodeBase64(data);
    const fieldName = (request.references || []).length > 1 ? "image[]" : "image";
    return {
      fieldName,
      fileName: ref.fileName || `ref-${index + 1}.png`,
      mimeType: parsed?.mimeType || ref.mimeType || "image/png",
      bytes,
    };
  });
  return {
    fields: {
      model: modelId,
      prompt: request.prompt,
      size: openaiImageSize(request.aspectRatio),
      quality: "medium",
      n: String(clampImageCount(request.n)),
    },
    files,
  };
}

function readImageResult(json: Record<string, unknown>): ImageResult {
  const data = Array.isArray(json.data) ? asRecord(json.data[0]) : null;
  if (!data) throw new AppError("upstream_error", "图像接口没有返回图片");
  const b64 = asString(data.b64_json);
  const url = asString(data.url);
  if (!b64 && !url) throw new AppError("upstream_error", "图像接口没有返回图片数据");
  return {
    kind: "image",
    b64: b64 || undefined,
    url: url || undefined,
    mimeType: "image/png",
    tokens: pickTokens(json),
  };
}

export async function generateOpenAiImage(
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
      ...(hasRefs ? {} : { "Content-Type": "application/json" }),
    },
    body: hasRefs ? undefined : buildOpenAiImageJson(modelId, request),
    form: hasRefs ? buildOpenAiImageEditForm(modelId, request) : undefined,
  });
  const json = asRecord(response.json) || {};
  if (response.status >= 400) {
    throw new AppError("upstream_error", asString(asRecord(json.error)?.message) || asString(json.message) || "出图失败");
  }
  return readImageResult(json);
}
