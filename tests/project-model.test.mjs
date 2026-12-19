import assert from "node:assert/strict";
import { test } from "vitest";

import { executeAgentTool } from "../src/lib/agent/tools.ts";
import { composeNodePrompt } from "../src/lib/generation/jobs.ts";
import { useLibraryStore } from "../src/lib/library/library-store.ts";
import { autoLayoutGraph, layoutStoryboardWorkflow } from "../src/lib/project/layout.ts";
import {
  createEmptyProject,
  isWritingStage,
  lastMediaOfKind,
  mediaOfKind,
  migrateProject,
  STAGE_IDS,
  WRITING_STAGE_IDS,
} from "../src/lib/project/types.ts";

test("empty project has nine stages sharing one graph", () => {
  const project = createEmptyProject({ title: "雨夜", scale: "concept" });
  assert.deepEqual(Object.keys(project.pipeline).sort(), [...STAGE_IDS].sort());
  assert.equal(project.graph.nodes.length, 0);
  assert.equal(project.scale, "concept");
  assert.equal(project.agent.conversations.length, 1);
  assert.equal(project.agent.currentId, project.agent.conversations[0].id);
  assert.deepEqual([...WRITING_STAGE_IDS], ["premise", "world", "outline", "screenplay"]);
  assert.equal(isWritingStage("premise"), true);
  assert.equal(isWritingStage("stills"), false);
});

test("media helpers keep last image without copying the store snapshot", () => {
  const project = createEmptyProject();
  project.media = [
    { id: "v1", kind: "video", name: "a.mp4", mimeType: "video/mp4", createdAt: "1", source: "generated" },
    { id: "i1", kind: "image", name: "a.png", mimeType: "image/png", createdAt: "2", source: "generated" },
    { id: "i2", kind: "image", name: "b.png", mimeType: "image/png", createdAt: "3", source: "generated" },
  ];
  assert.deepEqual(mediaOfKind(project, "image").map((item) => item.id), ["i1", "i2"]);
  assert.deepEqual(mediaOfKind(project.media, "video").map((item) => item.id), ["v1"]);
  assert.equal(lastMediaOfKind(project, "image")?.id, "i2");
  assert.equal(lastMediaOfKind([], "image"), undefined);
});

test("layout boards creates still then shot nodes without generating", () => {
  const project = createEmptyProject();
  project.pipeline.characters.characters = [
    { id: "c1", name: "阿青", signature: "红围巾", lookMediaId: "m1" },
  ];
  project.pipeline.boards.boards = [
    { id: "b1", index: 1, description: "阿青站在雨里", seconds: 4, camera: "中景", dialogue: "走吧" },
    { id: "b2", index: 2, description: "便利店灯", seconds: 3, camera: "近景", dialogue: "" },
  ];
  const laid = layoutStoryboardWorkflow(project);
  const stills = laid.nodes.filter((n) => n.type === "still");
  const shots = laid.nodes.filter((n) => n.type === "shot");
  assert.ok(stills.length >= 3);
  assert.equal(shots.length, 2);
  assert.ok(laid.edges.some((e) => e.source.startsWith("still-") && e.target.startsWith("shot-")));
});

test("agent layout tool refuses when there is no board", async () => {
  const project = createEmptyProject();
  const result = await executeAgentTool("layout_boards_to_canvas", {}, { project, models: [], skills: [] });
  assert.equal(result.ok, false);
});

test("agent layout tool only places nodes", async () => {
  const project = createEmptyProject();
  project.pipeline.boards.body = "巷口一个人撑伞";
  const result = await executeAgentTool("layout_boards_to_canvas", {}, { project, models: [], skills: [] });
  assert.equal(result.ok, true);
  assert.ok(result.project.graph.nodes.some((n) => n.type === "shot"));
  assert.equal(result.needsConfirm.kind, "generate");
});

test("old agent messages migrate into a conversation", () => {
  const project = createEmptyProject();
  const legacy = {
    ...project,
    agent: {
      messages: [{ id: "m1", role: "user", content: "写一个雨夜短片", createdAt: project.createdAt }],
      enabledSkillIds: ["director-manju"],
    },
  };
  const migrated = migrateProject(legacy);
  assert.equal(migrated.agent.conversations.length, 1);
  assert.equal(migrated.agent.conversations[0].messages[0].content, "写一个雨夜短片");
  assert.deepEqual(migrated.agent.conversations[0].enabledSkillIds, ["director-manju"]);
  assert.equal(migrated.aspectRatio, "16:9");
});

test("auto layout ranks connected nodes left to right without overlap", () => {
  const nodes = [
    { id: "a", type: "prompt", position: { x: 0, y: 0 }, data: { label: "a" } },
    { id: "b", type: "still", position: { x: 0, y: 0 }, data: { label: "b" } },
    { id: "c", type: "shot", position: { x: 0, y: 0 }, data: { label: "c" } },
  ];
  const edges = [
    { id: "a->b", source: "a", target: "b" },
    { id: "b->c", source: "b", target: "c" },
  ];
  const laid = autoLayoutGraph(nodes, edges);
  const byId = Object.fromEntries(laid.map((node) => [node.id, node.position]));
  assert.ok(byId.b.x > byId.a.x);
  assert.ok(byId.c.x > byId.b.x);
  assert.equal(new Set(laid.map((node) => `${node.position.x},${node.position.y}`)).size, 3);
});

test("composeNodePrompt appends subject look", () => {
  useLibraryStore.setState({
    subjects: [{
      id: "s1",
      name: "阿青",
      aliases: [],
      lookPrompt: "红围巾，短发",
      assetIds: [],
      createdAt: "1",
      updatedAt: "1",
    }],
  });
  const project = createEmptyProject();
  project.graph.nodes.push({
    id: "n1",
    type: "still",
    position: { x: 0, y: 0 },
    data: { label: "画面", prompt: "雨夜巷口", subjectIds: ["s1"] },
  });
  const text = composeNodePrompt(project, "n1");
  assert.match(text, /雨夜巷口/);
  assert.match(text, /阿青/);
  assert.match(text, /红围巾/);
});
