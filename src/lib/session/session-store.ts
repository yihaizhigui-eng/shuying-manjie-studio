"use client";

import { create } from "zustand";
import { loadSettings, saveSettings, loadProjectIndex } from "../persist.ts";
import { loadAllSkills } from "../skills/load.ts";
import { createGatewayTransport, normalizeBase } from "../transport/gateway.ts";
import { KIND_FORMATS, type ApiFormat, type CatalogModel, type ModelKind } from "../providers/types.ts";
import { useUiStore } from "../ui/ui-store.ts";

export const kinds: ModelKind[] = ["llm", "image", "video"];
export type ProviderSettings = {
  baseUrl: string;
  models: Record<ModelKind, { format: ApiFormat; ids: string }>;
};
export const blankSettings: ProviderSettings = {
  baseUrl: "",
  models: { llm: { format: "openaiChat", ids: "" }, image: { format: "openaiImage", ids: "" },
    video: { format: "byteDanceVideo", ids: "" } },
};
const key = "community-providers-v1";

export function normalizeSettings(input: ProviderSettings): ProviderSettings {
  const settings = structuredClone(blankSettings);
  settings.baseUrl = input.baseUrl.trim() ? normalizeBase(input.baseUrl) : "";
  for (const kind of kinds) {
    const row = input.models[kind];
    if (!KIND_FORMATS[kind].includes(row.format)) throw new Error("模型协议与类别不匹配");
    settings.models[kind] = {
      format: row.format,
      ids: Array.from(new Set(row.ids.split(/[,，\n]/).map((x) => x.trim()).filter(Boolean))).join(", "),
    };
  }
  return settings;
}

export function catalog(settings: ProviderSettings): CatalogModel[] {
  if (!settings.baseUrl) return [];
  return kinds.flatMap((kind) => {
    const { ids, format } = settings.models[kind];
    return ids.split(",").map((id) => id.trim()).filter(Boolean).map((modelId, sortOrder) => ({
      id: `${kind}:${modelId}`, kind, apiFormat: format, modelId,
      displayName: modelId, enabled: true, sortOrder, createdAt: "", updatedAt: "",
    }));
  });
}

type State = {
  ready: boolean;
  apiKey: string;
  settings: ProviderSettings;
  models: CatalogModel[];
  skills: Awaited<ReturnType<typeof loadAllSkills>>;
  llmModelId: string;
  imageModelId: string;
  videoModelId: string;
  bootstrap: () => Promise<void>;
  saveProvider: (input: ProviderSettings, apiKey: string) => Promise<void>;
  setDefaultModel: (kind: ModelKind, id: string) => Promise<void>;
};

async function selectModels(settings: ProviderSettings) {
  const models = catalog(settings);
  async function selected(kind: ModelKind) {
    const saved = await loadSettings(`community-${kind}`);
    return models.find((m) => m.kind === kind && m.id === saved)?.id
      || models.find((m) => m.kind === kind)?.id || "";
  }
  return { settings, models, llmModelId: await selected("llm"),
    imageModelId: await selected("image"), videoModelId: await selected("video") };
}

export const useSessionStore = create<State>((set, get) => ({
  ready: false, apiKey: "", models: [], skills: [], settings: blankSettings,
  llmModelId: "", imageModelId: "", videoModelId: "",
  bootstrap: async () => {
    try {
      const works = await loadProjectIndex();
      const { useProjectStore } = await import("../project/project-store.ts");
      useProjectStore.setState({ works });
      set({ skills: await loadAllSkills() });
      const raw = await loadSettings(key);
      if (raw) set(await selectModels(normalizeSettings(JSON.parse(raw))));
    } catch {
      useUiStore.getState().toast("部分本地资料未能载入，请检查设置和存储权限");
    } finally { set({ ready: true }); }
  },
  saveProvider: async (input, apiKey) => {
    const settings = normalizeSettings(input);
    const selection = await selectModels(settings);
    await saveSettings(key, JSON.stringify(settings));
    set({ ...selection, apiKey: settings.baseUrl ? apiKey.trim() : "" });
  },
  setDefaultModel: async (kind, id) => {
    if (!get().models.some((m) => m.kind === kind && m.id === id)) return;
    await saveSettings(`community-${kind}`, id);
    if (kind === "llm") set({ llmModelId: id });
    if (kind === "image") set({ imageModelId: id });
    if (kind === "video") set({ videoModelId: id });
  },
}));

export function pickModel(kind: ModelKind) {
  const state = useSessionStore.getState();
  const id = state[`${kind}ModelId` as const];
  return state.models.find((m) => m.id === id && m.kind === kind);
}

export const gatewayTransport = createGatewayTransport(() => useSessionStore.getState().settings.baseUrl);
