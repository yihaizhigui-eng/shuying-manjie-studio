import assert from "node:assert/strict";
import { test } from "vitest";

import { STAGE_IDS } from "../src/lib/project/types.ts";
import { defaultStageForTool, toolForStage, WORKSHOP_TOOLS } from "../src/lib/project/workshop-tools.ts";

test("workshop tools cover every stage exactly once", () => {
  const mapped = WORKSHOP_TOOLS.flatMap((tool) => [...tool.stages]);
  assert.deepEqual([...mapped].sort(), [...STAGE_IDS].sort());
  assert.equal(WORKSHOP_TOOLS.length, 6);
  assert.equal(WORKSHOP_TOOLS[0].name, "写故事");
});

test("tool lookup keeps the current writing stage", () => {
  assert.equal(toolForStage("outline").id, "story");
  assert.equal(defaultStageForTool("story", "screenplay"), "screenplay");
  assert.equal(defaultStageForTool("stills", "premise"), "stills");
  assert.equal(toolForStage("shots").name, "出视频");
});
