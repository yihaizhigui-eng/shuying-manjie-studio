export const API_FORMATS = [
  "byteDanceVideo",
  "xaiVideo",
  "openaiChat",
  "openaiResponses",
  "googleGemini",
  "openaiImage",
  "xaiImage",
  "googleGeminiImage",
] as const;

export type ApiFormat = (typeof API_FORMATS)[number];
export type ModelKind = "video" | "llm" | "image";
export type WorkAspectRatio = "16:9" | "9:16";
export type AspectRatio = WorkAspectRatio | "1:1" | "4:3" | "3:4" | "21:9";

export type CatalogModel = {
  id: string;
  kind: ModelKind;
  apiFormat: ApiFormat;
  modelId: string;
  displayName: string;
  enabled: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export const KIND_FORMATS: Record<ModelKind, readonly ApiFormat[]> = {
  video: ["byteDanceVideo", "xaiVideo"],
  llm: ["openaiChat", "openaiResponses", "googleGemini"],
  image: ["openaiImage", "xaiImage", "googleGeminiImage"],
};

export function isApiFormat(value: string): value is ApiFormat {
  return (API_FORMATS as readonly string[]).includes(value);
}

export function isModelKind(value: string): value is ModelKind {
  return value === "video" || value === "llm" || value === "image";
}

export function formatMatchesKind(kind: ModelKind, format: ApiFormat): boolean {
  return KIND_FORMATS[kind].includes(format);
}

export function displayModelName(model: Pick<CatalogModel, "displayName" | "modelId">): string {
  return model.displayName.trim() || model.modelId;
}

export function enabledModels(models: readonly CatalogModel[], kind: ModelKind): CatalogModel[] {
  return models.filter((model) => model.kind === kind && model.enabled);
}

export type MediaRef = {
  mimeType: string;
  /** Data URI, https URL, or local file bytes already encoded as data URI. */
  dataUri?: string;
  url?: string;
  fileName?: string;
};

export type ImageClarity = "1k" | "2k";
export type VideoResolution = "720p" | "1080p";

export type ImageRequest = {
  prompt: string;
  aspectRatio: AspectRatio;
  references?: MediaRef[];
  resolution?: ImageClarity;
  n?: number;
};

export type VideoRequest = {
  prompt: string;
  aspectRatio: AspectRatio;
  durationSec: number;
  resolution?: VideoResolution;
  firstFrame?: MediaRef;
  references?: MediaRef[];
};

export type LlmMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string;
  name?: string;
  toolCallId?: string;
  images?: MediaRef[];
};

export type LlmToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type LlmToolCall = {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
};

export type LlmRequest = {
  messages: LlmMessage[];
  tools?: LlmToolDefinition[];
  stream?: boolean;
};

export type ImageResult = {
  kind: "image";
  b64?: string;
  url?: string;
  mimeType: string;
  tokens?: number;
};

export type VideoSubmitResult = {
  kind: "video-task";
  taskId: string;
};

export type VideoResult = {
  kind: "video";
  url: string;
  status: "succeeded";
  tokens?: number;
};

export type VideoPollResult =
  | { status: "queued" | "running"; taskId: string }
  | { status: "succeeded"; taskId: string; url: string; tokens?: number }
  | { status: "failed"; taskId: string; errorCode?: string; message: string };

export type LlmResult = {
  kind: "llm";
  text: string;
  toolCalls?: LlmToolCall[];
  tokens?: number;
};

export type GatewayRequest = {
  method: "GET" | "POST";
  path: string;
  headers?: Record<string, string>;
  body?: unknown;
  /** multipart fields; when set, body is ignored */
  form?: GatewayForm;
  stream?: boolean;
};

export type GatewayForm = {
  fields: Record<string, string>;
  files: Array<{
    fieldName: string;
    fileName: string;
    mimeType: string;
    bytes: Uint8Array;
  }>;
};

export type GatewayResponse = {
  status: number;
  headers: Record<string, string>;
  json?: unknown;
  text?: string;
  bytes?: Uint8Array;
};

export type GatewayTransport = {
  request: (req: GatewayRequest) => Promise<GatewayResponse>;
  stream?: (req: GatewayRequest, onChunk: (text: string) => void) => Promise<GatewayResponse>;
};

export const SEED_MODELS: Array<Omit<CatalogModel, "id" | "createdAt" | "updatedAt">> = [
  { kind: "video", apiFormat: "byteDanceVideo", modelId: "seedance2.0", displayName: "Seedance 2.0", enabled: true, sortOrder: 10 },
  { kind: "video", apiFormat: "byteDanceVideo", modelId: "seedance2.0-se", displayName: "Seedance 2.0 SE", enabled: true, sortOrder: 20 },
  { kind: "video", apiFormat: "byteDanceVideo", modelId: "doubao-seedance-2-0-fast", displayName: "Seedance 2.0 Fast", enabled: true, sortOrder: 30 },
  { kind: "video", apiFormat: "byteDanceVideo", modelId: "doubao-seedance-2-0-mini", displayName: "Seedance 2.0 Mini", enabled: true, sortOrder: 40 },
  { kind: "video", apiFormat: "byteDanceVideo", modelId: "seedance2.5", displayName: "Seedance 2.5", enabled: true, sortOrder: 50 },
  { kind: "video", apiFormat: "byteDanceVideo", modelId: "seedance2.5-se", displayName: "Seedance 2.5 SE", enabled: true, sortOrder: 60 },
  { kind: "video", apiFormat: "xaiVideo", modelId: "grok-imagine-video-1.5", displayName: "Grok Imagine Video 1.5", enabled: true, sortOrder: 70 },
  { kind: "llm", apiFormat: "openaiResponses", modelId: "gpt-5.5", displayName: "GPT-5.5", enabled: true, sortOrder: 110 },
  { kind: "llm", apiFormat: "openaiResponses", modelId: "gpt-5.6-sol", displayName: "GPT-5.6 Sol", enabled: true, sortOrder: 120 },
  { kind: "llm", apiFormat: "openaiResponses", modelId: "gpt-5.6-terra", displayName: "GPT-5.6 Terra", enabled: true, sortOrder: 130 },
  { kind: "llm", apiFormat: "openaiResponses", modelId: "gpt-5.6-luna", displayName: "GPT-5.6 Luna", enabled: true, sortOrder: 140 },
  { kind: "llm", apiFormat: "googleGemini", modelId: "gemini-3.1-pro-preview", displayName: "Gemini 3.1 Pro", enabled: true, sortOrder: 150 },
  { kind: "llm", apiFormat: "googleGemini", modelId: "gemini-3.7-flash", displayName: "Gemini 3.7 Flash", enabled: true, sortOrder: 160 },
  { kind: "image", apiFormat: "openaiImage", modelId: "gpt-image-2", displayName: "GPT Image 2", enabled: true, sortOrder: 210 },
  { kind: "image", apiFormat: "xaiImage", modelId: "grok-imagine-image-2.0", displayName: "Grok Imagine Image 2.0", enabled: true, sortOrder: 220 },
  { kind: "image", apiFormat: "googleGeminiImage", modelId: "nano-banana-2", displayName: "Nano Banana 2", enabled: true, sortOrder: 230 },
];
