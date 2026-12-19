import type { AspectRatio, ImageClarity, VideoResolution, WorkAspectRatio } from "../providers/types.ts";

export const STAGE_IDS = [
  "premise",
  "characters",
  "world",
  "outline",
  "screenplay",
  "boards",
  "media",
  "stills",
  "shots",
] as const;

export type StageId = (typeof STAGE_IDS)[number];
export const WRITING_STAGE_IDS = ["premise", "world", "outline", "screenplay"] as const;
export type WritingStageId = (typeof WRITING_STAGE_IDS)[number];

export function isWritingStage(id: StageId): id is WritingStageId {
  return (WRITING_STAGE_IDS as readonly StageId[]).includes(id);
}

export type StageStatus = "empty" | "draft" | "passed";
export type StoryScale = "concept" | "short" | "feature" | "series";
export type WorkMode = "workshop" | "canvas";
export type CanvasNodeType = "prompt" | "material" | "storyboard" | "still" | "shot" | "region";

export const STAGE_META: Record<StageId, { name: string; group: "story" | "make"; hint: string }> = {
  premise: { name: "破题", group: "story", hint: "一句话核、一段话梗概、体量" },
  characters: { name: "人物", group: "story", hint: "可拍的外形、欲望、缺陷、定妆" },
  world: { name: "世界", group: "story", hint: "短片精简；概念片可跳过" },
  outline: { name: "大纲", group: "story", hint: "节拍与场次骨架" },
  screenplay: { name: "剧本", group: "story", hint: "可拍摄的场景、动作、台词" },
  boards: { name: "分镜", group: "story", hint: "画面、秒数、运镜、对白" },
  media: { name: "素材", group: "make", hint: "上传或收纳定妆与关键帧" },
  stills: { name: "画面", group: "make", hint: "定妆、分镜关键帧、单独出图" },
  shots: { name: "镜头", group: "make", hint: "有关键帧则图生视频，没有则文生" },
};

export type CharacterCard = {
  id: string;
  name: string;
  signature: string;
  want?: string;
  need?: string;
  flaw?: string;
  look?: string;
  lookMediaId?: string;
};

export type BoardShot = {
  id: string;
  index: number;
  description: string;
  seconds: number;
  camera: string;
  dialogue: string;
  stillMediaId?: string;
  videoNodeId?: string;
  stillNodeId?: string;
};

export type StageDraft = {
  id: StageId;
  status: StageStatus;
  body: string;
  includeUpstream: boolean;
  characters?: CharacterCard[];
  boards?: BoardShot[];
  lastPrompt?: string;
};

export type MediaItem = {
  id: string;
  kind: "image" | "video";
  name: string;
  mimeType: string;
  createdAt: string;
  source: "upload" | "generated";
  path?: string;
  dataUri?: string;
  characterId?: string;
  boardShotId?: string;
  prompt?: string;
};

export type CanvasNodeData = {
  label: string;
  stageId?: StageId;
  shotId?: string;
  characterId?: string;
  prompt?: string;
  mediaId?: string;
  outputMediaId?: string;
  firstFrameMediaId?: string;
  referenceMediaIds?: string[];
  modelId?: string;
  aspectRatio?: AspectRatio;
  resolution?: ImageClarity | VideoResolution;
  count?: number;
  subjectIds?: string[];
  duration?: number;
  status?: "idle" | "running" | "succeeded" | "failed";
  error?: string;
  taskId?: string;
  historyMediaIds?: string[];
};

export type CanvasNode = {
  id: string;
  type: CanvasNodeType;
  position: { x: number; y: number };
  data: CanvasNodeData;
  width?: number;
  height?: number;
};

export type CanvasEdge = {
  id: string;
  source: string;
  target: string;
};

export type AgentChatMessage = {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
  stageId?: StageId;
  mediaIds?: string[];
  pendingConfirm?: { kind: "layout" | "generate" | "clear"; payload?: unknown };
};

export type AgentConversation = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: AgentChatMessage[];
  enabledSkillIds: string[];
};

export type ProjectAgent = {
  conversations: AgentConversation[];
  currentId: string;
};

export type Project = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  aspectRatio: WorkAspectRatio;
  scale: StoryScale;
  lastMode: WorkMode;
  lastStageId: StageId;
  pipeline: Record<StageId, StageDraft>;
  graph: { nodes: CanvasNode[]; edges: CanvasEdge[] };
  graphEpoch: number;
  media: MediaItem[];
  agent: ProjectAgent;
};

export type ProjectSummary = {
  id: string;
  title: string;
  updatedAt: string;
  createdAt: string;
  aspectRatio: WorkAspectRatio;
  scale: StoryScale;
  lastMode?: WorkMode;
  posterMediaId?: string;
  posterDataUri?: string;
};

export function emptyStage(id: StageId): StageDraft {
  return {
    id,
    status: "empty",
    body: "",
    includeUpstream: true,
    characters: id === "characters" ? [] : undefined,
    boards: id === "boards" ? [] : undefined,
  };
}

export function asWorkAspect(value?: string | null): WorkAspectRatio {
  return value === "9:16" ? "9:16" : "16:9";
}

export function conversationTitle(messages: AgentChatMessage[]): string {
  const first = messages.find((item) => item.role === "user" && item.content.trim());
  if (!first) return "新对话";
  const text = first.content.trim().replace(/\s+/g, " ");
  return text.length > 18 ? `${text.slice(0, 18)}…` : text;
}

export function createConversation(enabledSkillIds: string[], now = new Date().toISOString()): AgentConversation {
  return {
    id: crypto.randomUUID(),
    title: "新对话",
    createdAt: now,
    updatedAt: now,
    messages: [],
    enabledSkillIds: enabledSkillIds.length ? enabledSkillIds : ["shanyin-screenwriting-master"],
  };
}

export function emptyAgent(enabledSkillIds?: string[]): ProjectAgent {
  const conversation = createConversation(enabledSkillIds || ["shanyin-screenwriting-master"]);
  return { conversations: [conversation], currentId: conversation.id };
}

export function migrateProject(project: Project): Project {
  if (typeof project.graphEpoch !== "number") project.graphEpoch = 0;
  project.aspectRatio = asWorkAspect(project.aspectRatio);
  const agent = project.agent as ProjectAgent & {
    messages?: AgentChatMessage[];
    enabledSkillIds?: string[];
  };
  if (!agent.conversations?.length) {
    const messages = agent.messages || [];
    const conversation: AgentConversation = {
      id: `conv-${project.id}`,
      title: conversationTitle(messages),
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
      messages,
      enabledSkillIds: agent.enabledSkillIds?.length ? agent.enabledSkillIds : ["shanyin-screenwriting-master"],
    };
    project.agent = { conversations: [conversation], currentId: conversation.id };
  } else if (!project.agent.conversations.some((item) => item.id === project.agent.currentId)) {
    project.agent.currentId = project.agent.conversations[0].id;
  }
  return project;
}

export function currentConversation(project: Project): AgentConversation {
  migrateProject(project);
  return project.agent.conversations.find((item) => item.id === project.agent.currentId) || project.agent.conversations[0];
}

export function createEmptyProject(partial?: Partial<Pick<Project, "title" | "aspectRatio" | "scale">> & { enabledSkillIds?: string[] }): Project {
  const now = new Date().toISOString();
  const pipeline = Object.fromEntries(STAGE_IDS.map((id) => [id, emptyStage(id)])) as Record<StageId, StageDraft>;
  return {
    id: crypto.randomUUID(),
    title: partial?.title?.trim() || "未命名作品",
    createdAt: now,
    updatedAt: now,
    aspectRatio: asWorkAspect(partial?.aspectRatio),
    scale: partial?.scale || "short",
    lastMode: "workshop",
    lastStageId: "premise",
    pipeline,
    graph: { nodes: [], edges: [] },
    graphEpoch: 0,
    media: [],
    agent: emptyAgent(partial?.enabledSkillIds),
  };
}

function isMediaItemList(
  source: Project | Pick<Project, "media"> | readonly MediaItem[],
): source is readonly MediaItem[] {
  return Array.isArray(source);
}

export function mediaListOf(
  source: Project | Pick<Project, "media"> | readonly MediaItem[] | null | undefined,
): readonly MediaItem[] {
  if (!source) return [];
  if (isMediaItemList(source)) return source;
  return source.media;
}

export function mediaOfKind(
  source: Project | Pick<Project, "media"> | readonly MediaItem[] | null | undefined,
  kind: MediaItem["kind"],
): MediaItem[] {
  return mediaListOf(source).filter((item) => item.kind === kind);
}

export function lastMediaOfKind(
  source: Project | Pick<Project, "media"> | readonly MediaItem[] | null | undefined,
  kind: MediaItem["kind"],
): MediaItem | undefined {
  const list = mediaListOf(source);
  for (let index = list.length - 1; index >= 0; index -= 1) {
    if (list[index].kind === kind) return list[index];
  }
  return undefined;
}

export function projectSummary(project: Project): ProjectSummary {
  return {
    id: project.id,
    title: project.title,
    updatedAt: project.updatedAt,
    createdAt: project.createdAt,
    aspectRatio: project.aspectRatio,
    scale: project.scale,
    lastMode: project.lastMode,
    posterMediaId: lastMediaOfKind(project, "image")?.id,
    posterDataUri: posterFrom(project),
  };
}

function posterFrom(project: Project): string | undefined {
  const image = lastMediaOfKind(project, "image");
  const uri = image?.dataUri;
  if (!uri || uri.length > 180_000) return undefined;
  return uri;
}

export const SCALE_LABEL: Record<StoryScale, string> = {
  concept: "概念短片",
  short: "叙事短片",
  feature: "长片（只写剧本）",
  series: "剧集（只写剧本）",
};

export const UPSTREAM_OF: Record<StageId, StageId[]> = {
  premise: [],
  characters: ["premise"],
  world: ["premise", "characters"],
  outline: ["premise", "characters", "world"],
  screenplay: ["premise", "characters", "world", "outline"],
  boards: ["premise", "characters", "world", "outline", "screenplay"],
  media: [],
  stills: ["characters", "boards"],
  shots: ["boards", "stills", "media"],
};
