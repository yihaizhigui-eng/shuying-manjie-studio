import { AppError } from "../errors.ts";
import type { AspectRatio, ImageClarity } from "./types.ts";

export const PRODUCT_ASPECTS: AspectRatio[] = ["16:9", "9:16", "1:1"];
export const WORK_ASPECTS = ["16:9", "9:16"] as const;

const OPENAI_IMAGE_SIZE: Partial<Record<AspectRatio, string>> = {
  "16:9": "1536x1024",
  "9:16": "1024x1536",
  "1:1": "1024x1024",
};

export function openaiImageSize(aspect: AspectRatio): string {
  const size = OPENAI_IMAGE_SIZE[aspect];
  if (!size) throw new AppError("invalid_request", "当前模型没有这一档画幅");
  return size;
}

export function defaultDuration(scale: "concept" | "short" | "feature" | "series" | undefined): number {
  if (scale === "concept") return 4;
  return 6;
}

export function clampVideoDuration(seconds: number): number {
  if (!Number.isFinite(seconds)) return 5;
  return Math.max(2, Math.min(15, Math.round(seconds)));
}

export function clampImageCount(n: number | undefined): number {
  if (!n || !Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(4, Math.round(n)));
}

export function geminiImageSize(clarity: ImageClarity | undefined): "1K" | "2K" {
  return clarity === "2k" ? "2K" : "1K";
}

export function xaiImageResolution(clarity: ImageClarity | undefined): "1k" | "2k" {
  return clarity === "2k" ? "2k" : "1k";
}
