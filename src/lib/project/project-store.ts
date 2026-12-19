"use client";

import { create } from "zustand";
import { deleteProject as deleteProjectFile, loadProject, loadProjectIndex, saveProject, saveProjectIndex } from "../persist.ts";
import { useUiStore } from "../ui/ui-store.ts";
import { useLibraryStore } from "../library/library-store.ts";
import {
  createEmptyProject,
  projectSummary,
  type CanvasNode,
  type Project,
  type ProjectSummary,
  type StageId,
  type StoryScale,
  type WorkMode,
} from "./types.ts";

const UNDO_LIMIT = 30;

type PatchOptions = { bumpGraph?: boolean; undo?: boolean; persist?: boolean };

type ProjectState = {
  works: ProjectSummary[];
  project: Project | null;
  persisted: boolean;
  canvasPast: Array<{ nodes: Project["graph"]["nodes"]; edges: Project["graph"]["edges"] }>;
  canvasFuture: Array<{ nodes: Project["graph"]["nodes"]; edges: Project["graph"]["edges"] }>;
  enterDraft: (mode: WorkMode) => void;
  discardDraft: () => void;
  createWork: (input?: {
    title?: string;
    scale?: StoryScale;
    aspectRatio?: Project["aspectRatio"];
    seed?: string;
    mode?: WorkMode;
  }) => Promise<Project>;
  openWork: (id: string, mode?: WorkMode) => Promise<void>;
  patchProject: (recipe: (project: Project) => void, options?: PatchOptions) => Promise<void>;
  setStage: (stageId: StageId) => Promise<void>;
  writeStageBody: (stageId: StageId, body: string) => Promise<void>;
  markStage: (stageId: StageId, status: "draft" | "passed") => Promise<void>;
  renameWork: (id: string, title: string) => Promise<void>;
  deleteWork: (id: string) => Promise<void>;
  importMedia: () => Promise<void>;
  persistNodePositions: (positions: Array<{ id: string; position: { x: number; y: number } }>) => Promise<void>;
  pushCanvasUndo: () => void;
  undoCanvas: () => Promise<void>;
  redoCanvas: () => Promise<void>;
  addCanvasNode: (node: CanvasNode) => Promise<void>;
};

async function persistAndIndex(project: Project) {
  await saveProject(project);
  const works = [projectSummary(project), ...(await loadProjectIndex()).filter((item) => item.id !== project.id)].slice(0, 40);
  await saveProjectIndex(works);
  return works;
}

function openCreateView(mode: WorkMode) {
  useUiStore.getState().setHomeMode(mode);
  useUiStore.getState().setWorkView(mode);
  useUiStore.getState().setRoute("create");
  useUiStore.getState().setAgentOpen(mode === "workshop");
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  works: [],
  project: null,
  persisted: false,
  canvasPast: [],
  canvasFuture: [],

  enterDraft: (mode) => {
    const project = createEmptyProject({ enabledSkillIds: useLibraryStore.getState().defaultSkillIds });
    project.lastMode = mode;
    set({ project, persisted: false, canvasPast: [], canvasFuture: [] });
    openCreateView(mode);
  },

  discardDraft: () => {
    if (get().persisted) return;
    set({ project: null, canvasPast: [], canvasFuture: [] });
  },

  createWork: async (input) => {
    const mode = input?.mode || useUiStore.getState().homeMode;
    const project = createEmptyProject({
      title: input?.title,
      scale: input?.scale,
      aspectRatio: input?.aspectRatio,
      enabledSkillIds: useLibraryStore.getState().defaultSkillIds,
    });
    project.lastMode = mode;
    if (input?.seed) {
      project.pipeline.premise.body = input.seed;
      project.pipeline.premise.status = "draft";
    }
    if (mode === "canvas" && input?.seed?.trim()) {
      project.graph.nodes.push({
        id: crypto.randomUUID(),
        type: "prompt",
        position: { x: 240, y: 180 },
        data: {
          label: "提示",
          prompt: input.seed.trim(),
          aspectRatio: project.aspectRatio,
          status: "idle",
        },
      });
      project.graphEpoch += 1;
    }
    const works = await persistAndIndex(project);
    set({ project, works, persisted: true, canvasPast: [], canvasFuture: [] });
    openCreateView(mode);
    return project;
  },

  openWork: async (id, mode) => {
    const project = await loadProject(id);
    if (!project) return;
    if (mode) project.lastMode = mode;
    set({ project, persisted: true, canvasPast: [], canvasFuture: [] });
    openCreateView(project.lastMode || "workshop");
  },

  patchProject: async (recipe, options) => {
    const project = get().project;
    if (!project) return;
    if (options?.undo) get().pushCanvasUndo();
    const next = structuredClone(project);
    recipe(next);
    next.updatedAt = new Date().toISOString();
    if (options?.bumpGraph) next.graphEpoch += 1;
    const shouldPersist = options?.persist ?? true;
    if (shouldPersist) {
      const works = await persistAndIndex(next);
      set({ project: next, works, persisted: true });
    } else {
      set({ project: next });
    }
  },

  setStage: async (stageId) => {
    await get().patchProject((project) => {
      project.lastStageId = stageId;
    }, { persist: get().persisted });
  },

  writeStageBody: async (stageId, body) => {
    await get().patchProject((project) => {
      project.pipeline[stageId].body = body;
      if (project.pipeline[stageId].status === "empty" && body.trim()) {
        project.pipeline[stageId].status = "draft";
      }
    });
  },

  markStage: async (stageId, status) => {
    await get().patchProject((project) => {
      project.pipeline[stageId].status = status;
    });
  },

  renameWork: async (id, title) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    const current = get().project;
    if (current?.id === id) {
      await get().patchProject((project) => {
        project.title = trimmed;
      });
      return;
    }
    const project = await loadProject(id);
    if (!project) return;
    project.title = trimmed;
    project.updatedAt = new Date().toISOString();
    const works = await persistAndIndex(project);
    set({ works });
  },

  deleteWork: async (id) => {
    await deleteProjectFile(id);
    const works = await loadProjectIndex();
    const current = get().project;
    set({
      works,
      project: current?.id === id ? null : current,
      persisted: current?.id === id ? false : get().persisted,
    });
    if (current?.id === id) useUiStore.getState().setRoute("home");
  },

  importMedia: async () => {
    const files = typeof window !== "undefined" && window.shuyingDesktop
      ? await window.shuyingDesktop.importMedia()
      : await pickBrowserFiles();
    await get().patchProject((project) => {
      for (const file of files) {
        project.media.push({
          id: crypto.randomUUID(),
          kind: file.mimeType.startsWith("video/") ? "video" : "image",
          name: file.name,
          mimeType: file.mimeType,
          createdAt: new Date().toISOString(),
          source: "upload",
          dataUri: file.dataUri,
          path: file.path,
        });
      }
    });
  },

  persistNodePositions: async (positions) => {
    await get().patchProject((project) => {
      for (const item of positions) {
        const node = project.graph.nodes.find((entry) => entry.id === item.id);
        if (node) node.position = item.position;
      }
    }, { persist: get().persisted });
  },

  pushCanvasUndo: () => {
    const project = get().project;
    if (!project) return;
    const snapshot = structuredClone(project.graph);
    set({
      canvasPast: [...get().canvasPast, snapshot].slice(-UNDO_LIMIT),
      canvasFuture: [],
    });
  },

  undoCanvas: async () => {
    const past = get().canvasPast;
    const project = get().project;
    if (!project || past.length === 0) return;
    const previous = past[past.length - 1];
    const current = structuredClone(project.graph);
    await get().patchProject((next) => {
      next.graph = structuredClone(previous);
      next.graphEpoch += 1;
    });
    set({
      canvasPast: past.slice(0, -1),
      canvasFuture: [...get().canvasFuture, current],
    });
  },

  redoCanvas: async () => {
    const future = get().canvasFuture;
    const project = get().project;
    if (!project || future.length === 0) return;
    const nextGraph = future[future.length - 1];
    const current = structuredClone(project.graph);
    await get().patchProject((next) => {
      next.graph = structuredClone(nextGraph);
      next.graphEpoch += 1;
    });
    set({
      canvasFuture: future.slice(0, -1),
      canvasPast: [...get().canvasPast, current],
    });
  },

  addCanvasNode: async (node) => {
    await get().patchProject((project) => {
      project.graph.nodes.push(node);
    }, { bumpGraph: true, undo: true });
  },
}));

useUiStore.subscribe((state, prev) => {
  if (prev.route === "create" && state.route !== "create") {
    useProjectStore.getState().discardDraft();
  }
});

async function pickBrowserFiles(): Promise<Array<{ name: string; mimeType: string; dataUri: string; path?: string }>> {
  return new Promise((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*,video/*";
    input.multiple = true;
    input.onchange = async () => {
      const files = Array.from(input.files || []);
      const result = [];
      for (const file of files) {
        const dataUri = await readFileDataUri(file);
        result.push({ name: file.name, mimeType: file.type || "application/octet-stream", dataUri });
      }
      resolve(result);
    };
    input.click();
  });
}

function readFileDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
