import type { ApiFormat, AspectRatio, CatalogModel, ImageClarity, VideoResolution, WorkAspectRatio } from "../providers/types.ts";

export const WORK_ASPECTS: WorkAspectRatio[] = ["16:9", "9:16"];
export const IMAGE_CLARITIES: ImageClarity[] = ["1k", "2k"];
export const VIDEO_RESOLUTIONS: VideoResolution[] = ["720p", "1080p"];
export const VIDEO_DURATIONS = [2, 4, 5, 6, 8, 10, 15] as const;
export const IMAGE_COUNTS = [1, 2, 4] as const;

export function isWorkAspect(value: string | undefined): value is WorkAspectRatio {
  return value === "16:9" || value === "9:16";
}

export function aspectsFor(format: ApiFormat | undefined, kind: "image" | "video"): AspectRatio[] {
  if (kind === "image") {
    if (format === "googleGeminiImage") return ["16:9", "9:16", "1:1", "4:3", "3:4"];
    return ["16:9", "9:16", "1:1"];
  }
  if (format === "byteDanceVideo") return ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"];
  return ["16:9", "9:16", "1:1"];
}

export function claritiesFor(format: ApiFormat | undefined): ImageClarity[] {
  if (format === "xaiImage" || format === "googleGeminiImage") return ["1k", "2k"];
  return ["1k"];
}

export function countsFor(format: ApiFormat | undefined): number[] {
  if (format === "openaiImage") return [1, 2, 4];
  return [1];
}

export function lookAspectFor(format: ApiFormat | undefined): AspectRatio {
  const allowed = aspectsFor(format, "image");
  if (allowed.includes("3:4")) return "3:4";
  if (allowed.includes("1:1")) return "1:1";
  return allowed[0] || "16:9";
}

export function supportsAspect(format: ApiFormat | undefined, kind: "image" | "video", aspect: AspectRatio): boolean {
  return aspectsFor(format, kind).includes(aspect);
}

export function resolveAspect(input: {
  projectAspect: WorkAspectRatio;
  nodeAspect?: AspectRatio;
  look?: boolean;
  format?: ApiFormat;
  kind: "image" | "video";
}): AspectRatio {
  const allowed = aspectsFor(input.format, input.kind);
  const preferred = input.nodeAspect || (input.look ? lookAspectFor(input.format) : input.projectAspect);
  if (allowed.includes(preferred)) return preferred;
  if (allowed.includes(input.projectAspect)) return input.projectAspect;
  return allowed[0] || "16:9";
}

export function specLabel(input: {
  aspect: AspectRatio;
  follow?: boolean;
  clarity?: ImageClarity;
  resolution?: VideoResolution;
  duration?: number;
  kind: "image" | "video";
}): string {
  const aspect = input.follow ? "跟随" : input.aspect;
  if (input.kind === "video") {
    return `${aspect} · ${(input.resolution || "720p").toUpperCase()} · ${input.duration || 5}S`;
  }
  return `${aspect} · ${(input.clarity || "1k").toUpperCase()}`;
}

export function modelFormat(model: CatalogModel | undefined): ApiFormat | undefined {
  return model?.apiFormat;
}
