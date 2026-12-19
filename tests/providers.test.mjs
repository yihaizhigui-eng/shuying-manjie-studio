import assert from "node:assert/strict";
import { test } from "vitest";

import { openaiImageSize } from "../src/lib/providers/aspect.ts";
import { buildByteDanceVideoBody } from "../src/lib/providers/bytedance-video.ts";
import { buildGeminiImageBody } from "../src/lib/providers/google-gemini-image.ts";
import { buildGeminiTextBody } from "../src/lib/providers/google-gemini.ts";
import { buildOpenAiImageJson } from "../src/lib/providers/openai-image.ts";
import { buildOpenAiResponsesBody } from "../src/lib/providers/openai-responses.ts";
import { KIND_FORMATS, SEED_MODELS, enabledModels, formatMatchesKind } from "../src/lib/providers/types.ts";
import { buildXaiImageBody } from "../src/lib/providers/xai-image.ts";
import { buildXaiVideoBody } from "../src/lib/providers/xai-video.ts";

test("seed models cover seven formats and locked names", () => {
  const ids = SEED_MODELS.map((m) => m.modelId);
  for (const need of ["seedance2.0", "grok-imagine-video-1.5", "gpt-5.6-luna", "gpt-image-2", "grok-imagine-image-2.0", "nano-banana-2"]) {
    assert.ok(ids.includes(need), need);
  }
  assert.equal(SEED_MODELS.find((m) => m.modelId === "gpt-5.6-luna").kind, "llm");
  for (const model of SEED_MODELS) {
    assert.equal(formatMatchesKind(model.kind, model.apiFormat), true);
  }
  assert.deepEqual([...KIND_FORMATS.image], ["openaiImage", "xaiImage", "googleGeminiImage"]);
  const mixed = [
    { ...SEED_MODELS[0], id: "a", kind: "image", enabled: true },
    { ...SEED_MODELS[0], id: "b", kind: "image", enabled: false },
    { ...SEED_MODELS[0], id: "c", kind: "video", enabled: true },
  ];
  assert.deepEqual(enabledModels(mixed, "image").map((model) => model.id), ["a"]);
});

test("product aspect maps to adapter fields", () => {
  assert.equal(openaiImageSize("16:9"), "1536x1024");
  assert.equal(openaiImageSize("9:16"), "1024x1536");
  assert.equal(openaiImageSize("1:1"), "1024x1024");
  const xai = buildXaiImageBody("grok-imagine-image-2.0", { prompt: "雨夜", aspectRatio: "16:9", resolution: "2k" });
  assert.equal(xai.aspect_ratio, "16:9");
  assert.equal(xai.resolution, "2k");
  const gemini = buildGeminiImageBody({ prompt: "雨夜", aspectRatio: "9:16", resolution: "2k" });
  assert.equal(gemini.generationConfig.responseFormat.image.aspectRatio, "9:16");
  assert.equal(gemini.generationConfig.responseFormat.image.imageSize, "2K");
  assert.deepEqual(gemini.generationConfig.responseModalities, ["IMAGE"]);
});

test("video adapters do not send service_tier and keep first frame exclusive from refs on xAI", () => {
  const byte = buildByteDanceVideoBody("seedance2.0", {
    prompt: "推近",
    aspectRatio: "16:9",
    durationSec: 5,
    resolution: "1080p",
    firstFrame: { mimeType: "image/png", url: "https://example.com/a.png" },
  });
  assert.equal(byte.service_tier, undefined);
  assert.equal(byte.ratio, "16:9");
  assert.equal(byte.resolution, "1080p");
  assert.equal(byte.content[1].role, "first_frame");
  const xai = buildXaiVideoBody("grok-imagine-video-1.5", {
    prompt: "推近",
    aspectRatio: "9:16",
    durationSec: 4,
    firstFrame: { mimeType: "image/png", dataUri: "data:image/png;base64,aaa" },
    references: [{ mimeType: "image/png", url: "https://example.com/b.png" }],
  });
  assert.ok(xai.image);
  assert.equal(xai.reference_images, undefined);
});

test("openai image generations stay json, text models stream-ready", () => {
  const json = buildOpenAiImageJson("gpt-image-2", { prompt: "海报", aspectRatio: "1:1", n: 2 });
  assert.equal(json.size, "1024x1024");
  assert.equal(json.n, 2);
  const responses = buildOpenAiResponsesBody("gpt-5.5", {
    messages: [{ role: "user", content: "写破题" }],
    stream: true,
  });
  assert.equal(responses.stream, true);
  const gemini = buildGeminiTextBody({
    messages: [
      { role: "system", content: "你是漫界助理" },
      { role: "user", content: "写破题" },
    ],
  });
  assert.ok(gemini.systemInstruction);
});
