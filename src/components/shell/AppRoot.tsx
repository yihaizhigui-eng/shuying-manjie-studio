"use client";

import { useEffect } from "react";
import { AgentDock } from "@/components/agent/AgentDock";
import { InfiniteCanvas } from "@/components/canvas/InfiniteCanvas";
import { HomeScreen } from "@/components/home/HomeScreen";
import { AssetLibraryPage } from "@/components/library/AssetLibraryPage";
import { SkillManagerPage } from "@/components/library/SkillManagerPage";
import { SubjectLibraryPage } from "@/components/library/SubjectLibraryPage";
import { SettingsPage } from "@/components/settings/SettingsPage";
import { ConfirmDialog } from "@/components/ui/Modal";
import { LinearWorkshop } from "@/components/workshop/LinearWorkshop";
import { WorksPage } from "@/components/works/WorksPage";
import { useLibraryStore } from "@/lib/library/library-store";
import { useProjectStore } from "@/lib/project/project-store";
import { useSessionStore } from "@/lib/session/session-store";
import { useUiStore } from "@/lib/ui/ui-store";
import { NavRail } from "./NavRail";
import { TitleBar } from "./TitleBar";
import { WorkChrome } from "./WorkChrome";

export default function AppRoot() {
  const ready = useSessionStore((s) => s.ready);
  const bootstrap = useSessionStore((s) => s.bootstrap);
  const hydrateLibrary = useLibraryStore((s) => s.hydrate);
  const route = useUiStore((s) => s.route);
  const workView = useUiStore((s) => s.workView);
  const confirm = useUiStore((s) => s.confirm);
  const notice = useUiStore((s) => s.notice);
  const clearConfirm = useUiStore((s) => s.clearConfirm);
  const project = useProjectStore((s) => s.project);

  useEffect(() => {
    void bootstrap();
    void hydrateLibrary().then(() => {
      const prefs = useLibraryStore.getState().canvasPrefs;
      useUiStore.getState().setMinimapOpen(prefs.minimap);
      useUiStore.getState().setSnapToGrid(prefs.snap);
    });
  }, [bootstrap, hydrateLibrary]);

  if (!ready) {
    return (
      <div className="flex h-full flex-col bg-[#0C0C0D] text-white">
        <TitleBar />
        <div className="grid min-h-0 flex-1 place-items-center text-white/60">述影漫界</div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0C0C0D] text-white">
      <TitleBar />
      <div className="relative flex min-h-0 flex-1">
        <NavRail />
        <main className="relative flex min-w-0 flex-1 flex-col">
          {route === "home" ? (
            <div key="home" className="mj-page-fade h-full min-h-0">
              <HomeScreen />
            </div>
          ) : null}
          {route === "works" ? (
            <div key="works" className="mj-page-fade h-full min-h-0">
              <WorksPage />
            </div>
          ) : null}
          {route === "assets" ? (
            <div key="assets" className="mj-page-fade h-full min-h-0">
              <AssetLibraryPage />
            </div>
          ) : null}
          {route === "subjects" ? (
            <div key="subjects" className="mj-page-fade h-full min-h-0">
              <SubjectLibraryPage />
            </div>
          ) : null}
          {route === "skills" ? (
            <div key="skills" className="mj-page-fade h-full min-h-0">
              <SkillManagerPage />
            </div>
          ) : null}
          {route === "create" ? (
            project ? (
              <div key="create" className="mj-page-fade flex min-h-0 flex-1 flex-col">
                <WorkChrome />
                <div className="relative min-h-0 flex-1">
                  {workView === "workshop" ? <LinearWorkshop /> : <InfiniteCanvas />}
                </div>
              </div>
            ) : (
              <div key="create-empty" className="mj-page-fade h-full min-h-0">
                <HomeScreen />
              </div>
            )
          ) : null}
          {route === "settings" ? (
            <div key="settings" className="mj-page-fade h-full min-h-0">
              <SettingsPage />
            </div>
          ) : null}
          {notice ? <div className="pointer-events-none absolute bottom-4 left-6 z-30 text-[12px] text-white/50">{notice}</div> : null}
        </main>
        {route === "create" && project ? <AgentDock /> : null}
        {confirm ? (
          <ConfirmDialog
            title={confirm.title}
            body={confirm.body}
            confirmLabel={confirm.confirmLabel}
            onConfirm={confirm.onConfirm}
            onCancel={clearConfirm}
          />
        ) : null}
      </div>
    </div>
  );
}
