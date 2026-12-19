"use client";

import { useState } from "react";
import type { ProjectSummary } from "@/lib/project/types";

export function WorkCard({
  work,
  onOpen,
  onRename,
  onDelete,
}: {
  work: ProjectSummary;
  onOpen: () => void;
  onRename?: (title: string) => void;
  onDelete?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="mj-work-tile group relative">
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <div className="mj-work-media">
          {work.posterDataUri ? <img src={work.posterDataUri} alt="" /> : null}
          <span className="mj-work-badge">{work.lastMode === "canvas" ? "画布" : "工坊"}</span>
        </div>
      </button>
      <div className="mj-work-foot">
        {editing ? (
          <input
            autoFocus
            className="mj-input h-7 rounded-md px-2 text-[13px]"
            defaultValue={work.title}
            onBlur={(event) => {
              const title = event.target.value.trim();
              setEditing(false);
              if (title && title !== work.title) onRename?.(title);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") (event.target as HTMLInputElement).blur();
              if (event.key === "Escape") setEditing(false);
            }}
          />
        ) : (
          <button type="button" className="mj-work-foot-title w-full text-left" onClick={onOpen}>
            {work.title}
          </button>
        )}
        <div className="mj-work-foot-meta">{work.aspectRatio}</div>
      </div>
      {(onRename || onDelete) && !editing ? (
        <div className="absolute right-2 bottom-2 hidden gap-2 group-hover:flex">
          {onRename ? (
            <button
              type="button"
              className="text-[11px] text-white/60 transition-colors duration-200 hover:text-white"
              onClick={() => setEditing(true)}
            >
              重命名
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              className="text-[11px] text-[#FF5C67] transition-colors duration-200 hover:text-[#ff7a82]"
              onClick={onDelete}
            >
              删除
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function BlankWorkCard({ label = "空白作品", onClick }: { label?: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="mj-work-tile">
      <div className="mj-work-media mj-work-media-blank">+</div>
      <div className="mj-work-foot">
        <div className="mj-work-foot-title">{label}</div>
        <div className="mj-work-foot-meta">从这里开始</div>
      </div>
    </button>
  );
}
