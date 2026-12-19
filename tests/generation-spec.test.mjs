import assert from "node:assert/strict";
import { test } from "vitest";

import { openaiImageSize } from "../src/lib/providers/aspect.ts";
import { aspectsFor, claritiesFor, countsFor, lookAspectFor, resolveAspect } from "../src/lib/generation/spec.ts";

test("openai image size refuses unsupported aspect instead of silent fallback", () => {
  assert.throws(() => openaiImageSize("4:3"), /当前模型没有这一档画幅/);
});

test("model spec tables expose extra ratios only where adapters can send them", () => {
  assert.deepEqual(aspectsFor("openaiImage", "image"), ["16:9", "9:16", "1:1"]);
  assert.ok(aspectsFor("googleGeminiImage", "image").includes("3:4"));
  assert.ok(aspectsFor("byteDanceVideo", "video").includes("21:9"));
  assert.deepEqual(claritiesFor("openaiImage"), ["1k"]);
  assert.deepEqual(claritiesFor("xaiImage"), ["1k", "2k"]);
  assert.deepEqual(countsFor("openaiImage"), [1, 2, 4]);
  assert.deepEqual(countsFor("xaiImage"), [1]);
  assert.equal(lookAspectFor("googleGeminiImage"), "3:4");
  assert.equal(lookAspectFor("openaiImage"), "1:1");
});

test("resolveAspect keeps project default unless node overrides and model allows it", () => {
  assert.equal(resolveAspect({ projectAspect: "16:9", kind: "image", format: "openaiImage" }), "16:9");
  assert.equal(resolveAspect({ projectAspect: "16:9", nodeAspect: "9:16", kind: "image", format: "openaiImage" }), "9:16");
  assert.equal(resolveAspect({ projectAspect: "16:9", nodeAspect: "21:9", kind: "image", format: "openaiImage" }), "16:9");
  assert.equal(resolveAspect({ projectAspect: "16:9", look: true, kind: "image", format: "googleGeminiImage" }), "3:4");
});
