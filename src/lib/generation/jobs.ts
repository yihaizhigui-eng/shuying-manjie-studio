"use client";

import { AppError, messageFromUnknown } from "../errors.ts";
import { toDataUri } from "../providers/media.ts";
import { generateImage, pollVideo, submitVideo } from "../providers/index.ts";
import type { CatalogModel, ImageClarity, MediaRef, VideoResolution } from "../providers/types.ts";
import { resolveAspect } from "./spec.ts";
import { copyAssetsIntoProject, subjectAssetIds, subjectPromptBlock } from "../library/library-store.ts";
import { layoutStoryboardWorkflow } from "../project/layout.ts";
import { useProjectStore } from "../project/project-store.ts";
import type { CanvasNode, Project } from "../project/types.ts";
import { gatewayTransport, pickModel, useSessionStore } from "../session/session-store.ts";
import { useUiStore } from "../ui/ui-store.ts";

function mediaRef(project: Project, id?: string): MediaRef | undefined {
  if (!id) return undefined;
  const item = project.media.find((media) => media.id === id);
  if (!item) return undefined;
  return { mimeType: item.mimeType, dataUri: item.dataUri, url: item.path, fileName: item.name };
}

async function saveMediaToProject(
  project: Project,
  input: { name: string; mimeType: string; b64?: string; url?: string; kind: "image" | "video"; prompt?: string; boardShotId?: string; characterId?: string },
) {
  let dataUri = input.b64 ? toDataUri(input.mimeType, input.b64) : undefined;
  let path: string | undefined;
  if (typeof window !== "undefined" && window.shuyingDesktop) {
    const saved = await window.shuyingDesktop.saveGeneratedMedia({
      projectId: project.id,
      fileName: input.name,
      mimeType: input.mimeType,
      b64: input.b64,
      url: input.url,
    });
    if (saved.ok) {
      path = saved.path;
      dataUri = saved.dataUri || dataUri;
    }
  } else if (input.url && !dataUri) {
    dataUri = input.url;
  }
  const item = {
    id: crypto.randomUUID(),
    kind: input.kind,
    name: input.name,
    mimeType: input.mimeType,
    createdAt: new Date().toISOString(),
    source: "generated" as const,
    path,
    dataUri,
    prompt: input.prompt,
    boardShotId: input.boardShotId,
    characterId: input.characterId,
  };
  project.media.push(item);
  return item;
}

function requireModel(model: CatalogModel | undefined, kind: string): CatalogModel | null {
  if (!model) {
    useUiStore.getState().toast(`请在设置里填写服务地址与${kind}模型`);
    return null;
  }
  return model;
}

export async function runImageJob(input: {
  prompt: string;
  refs?: string[];
  boardShotId?: string;
  characterId?: string;
  nodeId?: string;
  aspectRatio?: Project["aspectRatio"] | CanvasNode["data"]["aspectRatio"];
  resolution?: ImageClarity;
  n?: number;
}) {
  const project = useProjectStore.getState().project;
  if (!project) return;
  const model = requireModel(pickModel("image"), "图像");
  if (!model) return;
  const apiKey = useSessionStore.getState().apiKey;
  const node = input.nodeId ? project.graph.nodes.find((item) => item.id === input.nodeId) : undefined;
  const aspectRatio = resolveAspect({
    projectAspect: project.aspectRatio,
    nodeAspect: input.aspectRatio || node?.data.aspectRatio,
    look: Boolean(input.characterId || node?.data.characterId || node?.data.subjectIds?.length),
    format: model.apiFormat,
    kind: "image",
  });
  const resolution = (input.resolution || node?.data.resolution) as ImageClarity | undefined;
  const n = input.n || node?.data.count;
  useUiStore.getState().setBusy("image");
  if (input.nodeId) {
    await useProjectStore.getState().patchProject((next) => {
      const found = next.graph.nodes.find((item) => item.id === input.nodeId);
      if (found) found.data.status = "running";
    });
  }
  try {
    const result = await generateImage(gatewayTransport, apiKey, model, {
      prompt: input.prompt,
      aspectRatio,
      resolution,
      n,
      references: (input.refs || []).map((id) => mediaRef(project, id)).filter(Boolean) as MediaRef[],
    });
    const next = structuredClone(useProjectStore.getState().project!);
    const media = await saveMediaToProject(next, {
      name: `still-${Date.now()}.png`,
      mimeType: result.mimeType,
      b64: result.b64,
      url: result.url,
      kind: "image",
      prompt: input.prompt,
      boardShotId: input.boardShotId,
      characterId: input.characterId,
    });
    if (input.characterId) {
      const card = next.pipeline.characters.characters?.find((item) => item.id === input.characterId);
      if (card) card.lookMediaId = media.id;
    }
    if (input.boardShotId) {
      const board = next.pipeline.boards.boards?.find((item) => item.id === input.boardShotId);
      if (board) board.stillMediaId = media.id;
    }
    if (input.nodeId) {
      const node = next.graph.nodes.find((item) => item.id === input.nodeId);
      if (node) {
        if (node.data.outputMediaId) {
          node.data.historyMediaIds = [...(node.data.historyMediaIds || []), node.data.outputMediaId];
        }
        node.data.outputMediaId = media.id;
        node.data.status = "succeeded";
      }
    }
    next.updatedAt = new Date().toISOString();
    await useProjectStore.getState().patchProject((draft) => {
      draft.media = next.media;
      draft.pipeline = next.pipeline;
      draft.graph = next.graph;
    });
  } catch (error) {
    if (input.nodeId) {
      await useProjectStore.getState().patchProject((next) => {
        const node = next.graph.nodes.find((item) => item.id === input.nodeId);
        if (node) {
          node.data.status = "failed";
          node.data.error = messageFromUnknown(error);
        }
      });
    }
    useUiStore.getState().toast(messageFromUnknown(error, "出图失败"));
  } finally {
    useUiStore.getState().setBusy("");
  }
}

export async function runVideoJob(input: {
  prompt: string;
  firstFrameMediaId?: string;
  refs?: string[];
  duration?: number;
  nodeId?: string;
  aspectRatio?: CanvasNode["data"]["aspectRatio"];
  resolution?: VideoResolution;
}) {
  const project = useProjectStore.getState().project;
  if (!project) return;
  const model = requireModel(pickModel("video"), "视频");
  if (!model) return;
  const apiKey = useSessionStore.getState().apiKey;
  const node = input.nodeId ? project.graph.nodes.find((item) => item.id === input.nodeId) : undefined;
  const aspectRatio = resolveAspect({
    projectAspect: project.aspectRatio,
    nodeAspect: input.aspectRatio || node?.data.aspectRatio,
    format: model.apiFormat,
    kind: "video",
  });
  const resolution = (input.resolution || node?.data.resolution) as VideoResolution | undefined;
  useUiStore.getState().setBusy("video");
  if (input.nodeId) {
    await useProjectStore.getState().patchProject((next) => {
      const found = next.graph.nodes.find((item) => item.id === input.nodeId);
      if (found) found.data.status = "running";
    });
  }
  try {
    const submitted = await submitVideo(gatewayTransport, apiKey, model, {
      prompt: input.prompt,
      aspectRatio,
      durationSec: input.duration || node?.data.duration || 5,
      resolution: resolution === "1080p" ? "1080p" : "720p",
      firstFrame: mediaRef(project, input.firstFrameMediaId),
      references: (input.refs || []).map((id) => mediaRef(project, id)).filter(Boolean) as MediaRef[],
    });
    let poll = await pollVideo(gatewayTransport, apiKey, model, submitted.taskId);
    let guard = 0;
    while ((poll.status === "queued" || poll.status === "running") && guard < 120) {
      await new Promise((resolve) => setTimeout(resolve, 4000));
      poll = await pollVideo(gatewayTransport, apiKey, model, submitted.taskId);
      guard += 1;
    }
    if (poll.status !== "succeeded") {
      throw new AppError("upstream_error", poll.status === "failed" ? poll.message : "视频生成未完成");
    }
    const next = structuredClone(useProjectStore.getState().project!);
    const media = await saveMediaToProject(next, {
      name: `shot-${Date.now()}.mp4`,
      mimeType: "video/mp4",
      url: poll.url,
      kind: "video",
      prompt: input.prompt,
    });
    if (input.nodeId) {
      const node = next.graph.nodes.find((item) => item.id === input.nodeId);
      if (node) {
        if (node.data.outputMediaId) {
          node.data.historyMediaIds = [...(node.data.historyMediaIds || []), node.data.outputMediaId];
        }
        node.data.outputMediaId = media.id;
        node.data.status = "succeeded";
        node.data.taskId = submitted.taskId;
      }
    }
    next.updatedAt = new Date().toISOString();
    await useProjectStore.getState().patchProject((draft) => {
      draft.media = next.media;
      draft.graph = next.graph;
    });
  } catch (error) {
    if (input.nodeId) {
      await useProjectStore.getState().patchProject((next) => {
        const node = next.graph.nodes.find((item) => item.id === input.nodeId);
        if (node) {
          node.data.status = "failed";
          node.data.error = messageFromUnknown(error);
        }
      });
    }
    useUiStore.getState().toast(messageFromUnknown(error, "视频生成失败"));
  } finally {
    useUiStore.getState().setBusy("");
  }
}

export async function generateNode(nodeId: string) {
  const project = useProjectStore.getState().project;
  if (!project) return;
  const node = project.graph.nodes.find((item) => item.id === nodeId);
  if (!node) return;
  const working = structuredClone(project);
  const extraRefs = copyAssetsIntoProject(working, subjectAssetIds(node.data.subjectIds));
  if (extraRefs.length) {
    await useProjectStore.getState().patchProject((draft) => {
      draft.media = working.media;
    });
  }
  const live = useProjectStore.getState().project!;
  const prompt = composeNodePrompt(live, nodeId);
  const refs = [...new Set([...(node.data.referenceMediaIds || []), ...extraRefs])];
  if (node.type === "still") {
    await runImageJob({
      prompt,
      refs,
      boardShotId: node.data.shotId,
      characterId: node.data.characterId,
      nodeId,
      aspectRatio: node.data.aspectRatio,
      resolution: node.data.resolution as ImageClarity | undefined,
      n: node.data.count,
    });
  } else if (node.type === "shot") {
    const firstFrame = node.data.firstFrameMediaId || incomingFirstFrame(live, nodeId);
    await runVideoJob({
      prompt,
      firstFrameMediaId: firstFrame,
      refs: refs.filter((id) => id !== firstFrame),
      duration: node.data.duration,
      nodeId,
      aspectRatio: node.data.aspectRatio,
      resolution: node.data.resolution as VideoResolution | undefined,
    });
  }
}

function incomingFirstFrame(project: Project, nodeId: string): string | undefined {
  const incoming = project.graph.edges.filter((edge) => edge.target === nodeId);
  for (const edge of incoming) {
    const source = project.graph.nodes.find((node) => node.id === edge.source);
    if (source?.type === "still" && source.data.outputMediaId) return source.data.outputMediaId;
    if (source?.type === "material" && source.data.mediaId) {
      const media = project.media.find((item) => item.id === source.data.mediaId);
      if (media?.kind === "image") return media.id;
    }
  }
  return undefined;
}

export function composeNodePrompt(project: Project, nodeId: string): string {
  const node = project.graph.nodes.find((item) => item.id === nodeId);
  if (!node) return "";
  const parts = [node.data.prompt || ""];
  const subjects = subjectPromptBlock(node.data.subjectIds);
  if (subjects) parts.push(subjects);
  for (const edge of project.graph.edges.filter((item) => item.target === nodeId)) {
    const source = project.graph.nodes.find((item) => item.id === edge.source);
    if (!source) continue;
    if (source.type === "prompt" && source.data.prompt) parts.push(source.data.prompt);
    if (source.type === "storyboard") {
      const board = project.pipeline.boards.boards?.find((item) => item.id === source.data.shotId);
      if (board) parts.push([board.description, board.camera, board.dialogue].filter(Boolean).join("；"));
      else if (source.data.prompt) parts.push(source.data.prompt);
    }
  }
  return parts.filter(Boolean).join("；");
}

export async function layoutToCanvas(generate: boolean) {
  const project = useProjectStore.getState().project;
  if (!project) return;
  const laid = layoutStoryboardWorkflow(project);
  await useProjectStore.getState().patchProject((next) => {
    next.graph = laid;
    next.lastMode = "canvas";
    next.graphEpoch += 1;
  });
  useUiStore.getState().setWorkView("canvas");
  useUiStore.getState().setRoute("create");
  if (generate) {
    useUiStore.getState().askConfirm({
      title: "开始生成？",
      body: "会先出图、再出视频。未确认不会提交。",
      confirmLabel: "先出图",
      onConfirm: () => {
        useUiStore.getState().clearConfirm();
        const stills = useProjectStore.getState().project?.graph.nodes.filter((node) => node.type === "still" && node.data.status !== "succeeded") || [];
        void (async () => {
          for (const node of stills) await generateNode(node.id);
        })();
      },
    });
  } else {
    useUiStore.getState().askConfirm({
      title: "节点已铺好",
      body: "只摆了节点并挂上参考，还没有提交生成。下一步要出图吗？",
      confirmLabel: "开始出图",
      onConfirm: () => {
        useUiStore.getState().clearConfirm();
        void layoutToCanvas(true);
      },
    });
    useUiStore.getState().toast("已铺到画布，尚未生成");
  }
}

export const generateStill = runImageJob;
export const generateShot = runVideoJob;
