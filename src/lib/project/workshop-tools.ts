import { type StageId } from "./types.ts";

export const WORKSHOP_TOOL_IDS = ["story", "characters", "boards", "media", "stills", "shots"] as const;
export type WorkshopToolId = (typeof WORKSHOP_TOOL_IDS)[number];

export const WORKSHOP_TOOLS = [
  {
    id: "story",
    name: "写故事",
    hint: "破题、世界、大纲、剧本，可单独写一格",
    group: "narrative",
    stages: ["premise", "world", "outline", "screenplay"],
  },
  {
    id: "characters",
    name: "角色",
    hint: "外形、欲望、定妆，可单独做",
    group: "narrative",
    stages: ["characters"],
  },
  {
    id: "boards",
    name: "分镜",
    hint: "画面、秒数、运镜，可铺到画布",
    group: "narrative",
    stages: ["boards"],
  },
  {
    id: "media",
    name: "素材库",
    hint: "导入或收纳定妆与关键帧",
    group: "make",
    stages: ["media"],
  },
  {
    id: "stills",
    name: "出图",
    hint: "定妆、关键帧、单独出图",
    group: "make",
    stages: ["stills"],
  },
  {
    id: "shots",
    name: "出视频",
    hint: "有关键帧则图生视频，没有则文生",
    group: "make",
    stages: ["shots"],
  },
] as const satisfies ReadonlyArray<{
  id: WorkshopToolId;
  name: string;
  hint: string;
  group: "narrative" | "make";
  stages: readonly StageId[];
}>;

export const TOOL_GROUP_LABEL = {
  narrative: "叙事",
  make: "制作",
} as const;

export function toolForStage(stageId: StageId) {
  return WORKSHOP_TOOLS.find((tool) => (tool.stages as readonly StageId[]).includes(stageId)) ?? WORKSHOP_TOOLS[0];
}

export function defaultStageForTool(toolId: WorkshopToolId, current: StageId): StageId {
  const tool = WORKSHOP_TOOLS.find((item) => item.id === toolId) ?? WORKSHOP_TOOLS[0];
  if ((tool.stages as readonly StageId[]).includes(current)) return current;
  return tool.stages[0];
}

export function toolHasPassed(
  tool: (typeof WORKSHOP_TOOLS)[number],
  pipeline: Record<StageId, { status: string }>,
) {
  return tool.stages.some((stageId) => pipeline[stageId]?.status === "passed");
}
