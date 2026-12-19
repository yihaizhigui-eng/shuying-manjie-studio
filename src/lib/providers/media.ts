import type { MediaRef } from "./types.ts";

export function mediaToDataUri(media: MediaRef): string | undefined {
  if (media.dataUri) return media.dataUri;
  if (media.url && media.url.startsWith("data:")) return media.url;
  return undefined;
}

export function mediaToUrlOrData(media: MediaRef): string {
  if (media.url) return media.url;
  if (media.dataUri) return media.dataUri;
  throw new Error("缺少可用的图片数据");
}

export function parseDataUri(value: string): { mimeType: string; b64: string } | null {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(value.trim());
  if (!match) return null;
  return { mimeType: match[1], b64: match[2] };
}

export function toDataUri(mimeType: string, b64: string): string {
  return `data:${mimeType};base64,${b64}`;
}

export function decodeBase64(b64: string): Uint8Array {
  if (typeof Buffer !== "undefined") return new Uint8Array(Buffer.from(b64, "base64"));
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function encodeBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== "undefined") return Buffer.from(bytes).toString("base64");
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

export function guessMime(fileName?: string, fallback = "image/png"): string {
  const name = (fileName || "").toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".mp4")) return "video/mp4";
  if (name.endsWith(".webm")) return "video/webm";
  if (name.endsWith(".png")) return "image/png";
  return fallback;
}

export function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

export function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function pickTokens(value: unknown): number | undefined {
  const rec = asRecord(value);
  if (!rec) return undefined;
  const usage = asRecord(rec.usage) || rec;
  const total = usage.total_tokens ?? usage.totalTokens ?? usage.output_tokens;
  return typeof total === "number" ? total : undefined;
}
