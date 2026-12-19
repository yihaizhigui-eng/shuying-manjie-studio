import { generateChat } from "./openai-chat.ts";
import { AppError } from "../errors.ts";
import { generateGeminiImage } from "./google-gemini-image.ts";
import { generateGeminiText } from "./google-gemini.ts";
import { pollByteDanceVideo, submitByteDanceVideo } from "./bytedance-video.ts";
import { generateOpenAiImage } from "./openai-image.ts";
import { generateOpenAiResponses } from "./openai-responses.ts";
import { generateXaiImage } from "./xai-image.ts";
import { pollXaiVideo, submitXaiVideo } from "./xai-video.ts";
import type {
  CatalogModel,
  GatewayTransport,
  ImageRequest,
  ImageResult,
  LlmRequest,
  LlmResult,
  VideoPollResult,
  VideoRequest,
  VideoSubmitResult,
} from "./types.ts";

export * from "./types.ts";
export * from "./aspect.ts";
export { buildByteDanceVideoBody } from "./bytedance-video.ts";
export { buildXaiVideoBody } from "./xai-video.ts";
export { buildOpenAiImageJson, buildOpenAiImageEditForm } from "./openai-image.ts";
export { buildXaiImageBody } from "./xai-image.ts";
export { buildGeminiImageBody, extractGeminiImage } from "./google-gemini-image.ts";
export { buildOpenAiResponsesBody, parseOpenAiResponses } from "./openai-responses.ts";
export { buildGeminiTextBody, parseGeminiText } from "./google-gemini.ts";

export async function submitVideo(
  transport: GatewayTransport,
  apiKey: string,
  model: CatalogModel,
  request: VideoRequest,
): Promise<VideoSubmitResult> {
  if (model.apiFormat === "byteDanceVideo") return submitByteDanceVideo(transport, apiKey, model.modelId, request);
  if (model.apiFormat === "xaiVideo") return submitXaiVideo(transport, apiKey, model.modelId, request);
  throw new AppError("invalid_request", "该模型不是视频模型");
}

export async function pollVideo(
  transport: GatewayTransport,
  apiKey: string,
  model: CatalogModel,
  taskId: string,
): Promise<VideoPollResult> {
  if (model.apiFormat === "byteDanceVideo") return pollByteDanceVideo(transport, apiKey, taskId);
  if (model.apiFormat === "xaiVideo") return pollXaiVideo(transport, apiKey, taskId);
  throw new AppError("invalid_request", "该模型不是视频模型");
}

export async function generateImage(
  transport: GatewayTransport,
  apiKey: string,
  model: CatalogModel,
  request: ImageRequest,
): Promise<ImageResult> {
  if (model.apiFormat === "openaiImage") return generateOpenAiImage(transport, apiKey, model.modelId, request);
  if (model.apiFormat === "xaiImage") return generateXaiImage(transport, apiKey, model.modelId, request);
  if (model.apiFormat === "googleGeminiImage") return generateGeminiImage(transport, apiKey, model.modelId, request);
  throw new AppError("invalid_request", "该模型不是图像模型");
}

export async function generateLlm(
  transport: GatewayTransport,
  apiKey: string,
  model: CatalogModel,
  request: LlmRequest,
  onDelta?: (text: string) => void,
): Promise<LlmResult> {
  if (model.apiFormat === "openaiChat") return generateChat(transport, apiKey, model.modelId, request);
  if (model.apiFormat === "openaiResponses") {
    return generateOpenAiResponses(transport, apiKey, model.modelId, request, onDelta);
  }
  if (model.apiFormat === "googleGemini") {
    return generateGeminiText(transport, apiKey, model.modelId, request, onDelta);
  }
  throw new AppError("invalid_request", "该模型不是文本模型");
}
