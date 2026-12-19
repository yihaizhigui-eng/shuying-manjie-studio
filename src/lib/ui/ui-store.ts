"use client";

import { create } from "zustand";
import type { WorkMode } from "../project/types.ts";

export type AppRoute = "home" | "works" | "create" | "settings" | "assets" | "subjects" | "skills";
export type WorkView = WorkMode;
export type LibraryDrawer = "assets" | "subjects" | null;

export type ConfirmState = {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
} | null;

type UiState = {
  route: AppRoute;
  workView: WorkView;
  homeMode: WorkView;
  agentOpen: boolean;
  agentHistoryOpen: boolean;
  confirm: ConfirmState;
  notice: string;
  busy: string;
  selectedNodeId: string | null;
  libraryDrawer: LibraryDrawer;
  handMode: boolean;
  minimapOpen: boolean;
  snapToGrid: boolean;
  setRoute: (route: AppRoute) => void;
  setWorkView: (view: WorkView) => void;
  setHomeMode: (mode: WorkView) => void;
  setAgentOpen: (open: boolean) => void;
  setAgentHistoryOpen: (open: boolean) => void;
  setSelectedNodeId: (id: string | null) => void;
  setLibraryDrawer: (drawer: LibraryDrawer) => void;
  setHandMode: (handMode: boolean) => void;
  setMinimapOpen: (minimapOpen: boolean) => void;
  setSnapToGrid: (snapToGrid: boolean) => void;
  setBusy: (busy: string) => void;
  toast: (notice: string) => void;
  askConfirm: (confirm: NonNullable<ConfirmState>) => void;
  clearConfirm: () => void;
};

let noticeTimer: ReturnType<typeof setTimeout> | null = null;

export const useUiStore = create<UiState>((set) => ({
  route: "home",
  workView: "workshop",
  homeMode: "workshop",
  agentOpen: true,
  agentHistoryOpen: false,
  confirm: null,
  notice: "",
  busy: "",
  selectedNodeId: null,
  libraryDrawer: null,
  handMode: false,
  minimapOpen: true,
  snapToGrid: false,
  setRoute: (route) => set({ route, selectedNodeId: null, libraryDrawer: null, agentHistoryOpen: false }),
  setWorkView: (workView) => set({
    workView,
    agentOpen: workView === "workshop",
    selectedNodeId: null,
    libraryDrawer: null,
  }),
  setHomeMode: (homeMode) => set({ homeMode }),
  setAgentOpen: (agentOpen) => set(agentOpen ? { agentOpen: true } : { agentOpen: false, agentHistoryOpen: false }),
  setAgentHistoryOpen: (agentHistoryOpen) => set({ agentHistoryOpen }),
  setSelectedNodeId: (selectedNodeId) => set({ selectedNodeId }),
  setLibraryDrawer: (libraryDrawer) => set({ libraryDrawer }),
  setHandMode: (handMode) => set({ handMode }),
  setMinimapOpen: (minimapOpen) => set({ minimapOpen }),
  setSnapToGrid: (snapToGrid) => set({ snapToGrid }),
  setBusy: (busy) => set({ busy }),
  toast: (notice) => {
    if (noticeTimer) clearTimeout(noticeTimer);
    set({ notice });
    if (notice) {
      noticeTimer = setTimeout(() => {
        set({ notice: "" });
        noticeTimer = null;
      }, 3200);
    }
  },
  askConfirm: (confirm) => set({ confirm }),
  clearConfirm: () => set({ confirm: null }),
}));

if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  (window as Window & { __ui?: typeof useUiStore }).__ui = useUiStore;
}
