"use client";

import { create } from "zustand";
import type { MediaItem, Project } from "../project/types.ts";
import {
  assetDisplayUrl,
  clearAvatar,
  deleteAssetFile,
  importAssetsFromDisk,
  loadAssets,
  loadAvatar,
  loadCanvasPrefs,
  loadDefaultSkillIds,
  loadSubjects,
  saveAssets,
  saveAvatarFromDisk,
  saveCanvasPrefs,
  saveDefaultSkillIds,
  saveSubjects,
  type CanvasPrefs,
} from "./persist.ts";
import type { LibraryAsset, SubjectRecord } from "./types.ts";

type LibraryState = {
  ready: boolean;
  assets: LibraryAsset[];
  subjects: SubjectRecord[];
  avatarUrl: string | null;
  defaultSkillIds: string[];
  canvasPrefs: CanvasPrefs;
  hydrate: () => Promise<void>;
  importAssets: () => Promise<void>;
  ingestProjectMedia: (project: Project, media: MediaItem) => Promise<LibraryAsset | null>;
  renameAsset: (id: string, name: string) => Promise<void>;
  removeAsset: (id: string) => Promise<void>;
  upsertSubject: (subject: SubjectRecord) => Promise<void>;
  removeSubject: (id: string) => Promise<void>;
  setDefaultSkillIds: (ids: string[]) => Promise<void>;
  pickAvatar: () => Promise<void>;
  resetAvatar: () => Promise<void>;
  setCanvasPrefs: (prefs: Partial<CanvasPrefs>) => Promise<void>;
};

export const useLibraryStore = create<LibraryState>((set, get) => ({
  ready: false,
  assets: [],
  subjects: [],
  avatarUrl: null,
  defaultSkillIds: ["shanyin-screenwriting-master"],
  canvasPrefs: { minimap: true, snap: false },

  hydrate: async () => {
    const [assets, subjects, avatarUrl, defaultSkillIds, canvasPrefs] = await Promise.all([
      loadAssets(),
      loadSubjects(),
      loadAvatar(),
      loadDefaultSkillIds(),
      loadCanvasPrefs(),
    ]);
    set({ assets, subjects, avatarUrl, defaultSkillIds, canvasPrefs, ready: true });
  },

  importAssets: async () => {
    const incoming = await importAssetsFromDisk();
    if (!incoming.length) return;
    const assets = [...incoming, ...get().assets];
    await saveAssets(assets);
    set({ assets });
  },

  ingestProjectMedia: async (project, media) => {
    if (get().assets.some((item) => item.fromProjectId === project.id && item.fromMediaId === media.id)) {
      return get().assets.find((item) => item.fromProjectId === project.id && item.fromMediaId === media.id) || null;
    }
    const asset: LibraryAsset = {
      id: crypto.randomUUID(),
      kind: media.kind,
      name: media.name.replace(/\.[^.]+$/, "") || media.name,
      mimeType: media.mimeType,
      createdAt: new Date().toISOString(),
      source: "project",
      fileName: media.name,
      fromProjectId: project.id,
      fromMediaId: media.id,
      dataUri: media.dataUri,
      path: media.path,
    };
    const desktop = typeof window !== "undefined" ? window.shuyingDesktop : undefined;
    if (desktop?.libraryAssetFromProject) {
      const saved = await desktop.libraryAssetFromProject({
        id: asset.id,
        projectId: project.id,
        name: asset.name,
        mimeType: asset.mimeType,
        fileName: asset.fileName,
        kind: asset.kind,
        dataUri: media.dataUri,
        path: media.path,
        fromMediaId: media.id,
      });
      if (saved) {
        const assets = [saved, ...get().assets];
        set({ assets });
        return saved;
      }
    }
    const assets = [asset, ...get().assets];
    await saveAssets(assets);
    set({ assets });
    return asset;
  },

  renameAsset: async (id, name) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const assets = get().assets.map((item) => (item.id === id ? { ...item, name: trimmed } : item));
    await saveAssets(assets);
    set({ assets });
  },

  removeAsset: async (id) => {
    await deleteAssetFile(id);
    const assets = get().assets.filter((item) => item.id !== id);
    const subjects = get().subjects.map((subject) => ({
      ...subject,
      assetIds: subject.assetIds.filter((assetId) => assetId !== id),
    }));
    await saveAssets(assets);
    await saveSubjects(subjects);
    set({ assets, subjects });
  },

  upsertSubject: async (subject) => {
    const current = get().subjects;
    const exists = current.some((item) => item.id === subject.id);
    const subjects = exists
      ? current.map((item) => (item.id === subject.id ? subject : item))
      : [subject, ...current];
    await saveSubjects(subjects);
    set({ subjects });
  },

  removeSubject: async (id) => {
    const subjects = get().subjects.filter((item) => item.id !== id);
    await saveSubjects(subjects);
    set({ subjects });
  },

  setDefaultSkillIds: async (ids) => {
    const next = ids.slice(0, 3);
    await saveDefaultSkillIds(next);
    set({ defaultSkillIds: next });
  },

  pickAvatar: async () => {
    const url = await saveAvatarFromDisk();
    if (url) set({ avatarUrl: url });
  },

  resetAvatar: async () => {
    await clearAvatar();
    set({ avatarUrl: null });
  },

  setCanvasPrefs: async (prefs) => {
    const canvasPrefs = { ...get().canvasPrefs, ...prefs };
    await saveCanvasPrefs(canvasPrefs);
    set({ canvasPrefs });
  },
}));

export function subjectById(id: string): SubjectRecord | undefined {
  return useLibraryStore.getState().subjects.find((item) => item.id === id);
}

export function assetById(id: string): LibraryAsset | undefined {
  return useLibraryStore.getState().assets.find((item) => item.id === id);
}

export function copyAssetsIntoProject(project: Project, assetIds: string[]): string[] {
  const mediaIds: string[] = [];
  for (const assetId of assetIds) {
    const asset = assetById(assetId);
    if (!asset) continue;
    const existing = project.media.find((item) => item.id === `lib-${asset.id}` || (item.name === asset.name && item.source === "upload" && item.mimeType === asset.mimeType));
    if (existing) {
      mediaIds.push(existing.id);
      continue;
    }
    const media: MediaItem = {
      id: `lib-${asset.id}`,
      kind: asset.kind,
      name: asset.fileName || `${asset.name}.png`,
      mimeType: asset.mimeType,
      createdAt: new Date().toISOString(),
      source: "upload",
      dataUri: asset.dataUri,
      path: asset.path || assetDisplayUrl(asset),
    };
    project.media.push(media);
    mediaIds.push(media.id);
  }
  return mediaIds;
}

export function subjectPromptBlock(subjectIds: string[] | undefined): string {
  if (!subjectIds?.length) return "";
  return subjectIds
    .map((id) => subjectById(id))
    .filter((item): item is SubjectRecord => Boolean(item))
    .map((subject) => `${subject.name}（${subject.lookPrompt || subject.aliases.join("、") || "识别符号未写"}）`)
    .join("；");
}

export function subjectAssetIds(subjectIds: string[] | undefined): string[] {
  if (!subjectIds?.length) return [];
  return subjectIds.flatMap((id) => subjectById(id)?.assetIds || []);
}

export { assetDisplayUrl } from "./persist.ts";
