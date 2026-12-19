"use client";

import { useState } from "react";
import { AspectSwitch } from "@/components/ui/AspectSwitch";
import { useProjectStore } from "@/lib/project/project-store";
import { useUiStore } from "@/lib/ui/ui-store";

export function WorkChrome() {
  const project = useProjectStore((s) => s.project);
  const persisted = useProjectStore((s) => s.persisted);
  const patchProject = useProjectStore((s) => s.patchProject);
  const workView = useUiStore((s) => s.workView);
  const setWorkView = useUiStore((s) => s.setWorkView);
  const [editing, setEditing] = useState(false);
  if (!project) return null;

  function switchView(view: "workshop" | "canvas") {
    setWorkView(view);
    void patchProject((next) => {
      next.lastMode = view;
    }, { persist: persisted });
  }

  return (
    <header className="flex h-[52px] shrink-0 items-center gap-5 border-b border-white/5 px-6">
      {editing ? (
        <input
          autoFocus
          className="mj-input h-8 max-w-[240px]"
          defaultValue={project.title}
          onBlur={(event) => {
            const title = event.target.value.trim();
            setEditing(false);
            if (title && title !== project.title) void patchProject((next) => { next.title = title; });
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") (event.target as HTMLInputElement).blur();
            if (event.key === "Escape") setEditing(false);
          }}
        />
      ) : (
        <button
          type="button"
          className={`truncate text-[14px] font-medium transition-colors duration-200 hover:text-white ${persisted ? "text-white" : "text-white/50"}`}
          onClick={() => setEditing(true)}
        >
          {project.title}
        </button>
      )}
      <div className="flex gap-4 text-[14px]">
        <button type="button" className="mj-text-tab" data-active={workView === "workshop"} onClick={() => switchView("workshop")}>
          工坊
        </button>
        <button type="button" className="mj-text-tab" data-active={workView === "canvas"} onClick={() => switchView("canvas")}>
          画布
        </button>
      </div>
      <div className="ml-auto">
        <AspectSwitch
          value={project.aspectRatio}
          onChange={(aspect) => {
            if (project.aspectRatio === aspect) return;
            void patchProject((next) => { next.aspectRatio = aspect; }, { persist: persisted });
          }}
        />
      </div>
    </header>
  );
}
