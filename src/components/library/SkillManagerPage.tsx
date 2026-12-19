"use client";

import { useState } from "react";
import { EmptyState } from "./AssetLibraryPage";
import { LibraryChrome } from "./LibraryChrome";
import { deleteUserSkill, importSkill } from "@/lib/agent/run-turn";
import { useLibraryStore } from "@/lib/library/library-store";
import { fadeUpStyle } from "@/lib/motion";
import { useSessionStore } from "@/lib/session/session-store";
import { publicSkillName } from "@/lib/skills/types";

export function SkillManagerPage() {
  const skills = useSessionStore((s) => s.skills);
  const defaultSkillIds = useLibraryStore((s) => s.defaultSkillIds);
  const setDefaultSkillIds = useLibraryStore((s) => s.setDefaultSkillIds);
  const [previewId, setPreviewId] = useState<string | null>(skills[0]?.id || null);
  const preview = skills.find((item) => item.id === previewId);

  return (
    <LibraryChrome
      title="Skill 管理"
      hint="自定义 Skill 会改变助手行为，请只导入你信任的文档。"
      actions={<button type="button" className="mj-cta h-9" onClick={() => void importSkill()}>导入 Skill</button>}
    >
      {skills.length ? (
        <div className="grid min-h-[420px] grid-cols-[280px_minmax(0,1fr)] gap-5">
          <div className="space-y-2">
            {skills.map((skill, index) => {
              const enabled = defaultSkillIds.includes(skill.id);
              return (
                <button
                  key={skill.id}
                  type="button"
                  className="mj-rail-item w-full"
                  data-active={previewId === skill.id}
                  style={fadeUpStyle(index * 30)}
                  onClick={() => setPreviewId(skill.id)}
                >
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-[14px]">{publicSkillName(skill)}</span>
                      {enabled ? <span className="size-1.5 rounded-full bg-[#24FFE9]" /> : null}
                    </span>
                    <span className="block text-[11px] text-white/40">{skill.source === "user" ? "自定义" : "内置"}{skill.attribution ? ` · ${skill.attribution}` : ""}</span>
                  </span>
                </button>
              );
            })}
          </div>
          {preview ? (
            <div className="mj-glass rounded-[24px] p-5" style={fadeUpStyle(80)}>
              <div className="text-[18px] font-medium">{publicSkillName(preview)}</div>
              <p className="mt-2 text-[13px] text-white/50">{preview.description}</p>
              <pre className="mt-4 max-h-[360px] overflow-y-auto whitespace-pre-wrap text-[13px] leading-6 text-white/70">{preview.body}</pre>
              <div className="mt-4 flex gap-2">
                <button
                  type="button"
                  className={defaultSkillIds.includes(preview.id) ? "mj-cta" : "mj-ghost"}
                  onClick={() => {
                    const has = defaultSkillIds.includes(preview.id);
                    void setDefaultSkillIds(has ? defaultSkillIds.filter((id) => id !== preview.id) : [...defaultSkillIds, preview.id]);
                  }}
                >
                  {defaultSkillIds.includes(preview.id) ? "新作品默认启用" : "设为默认启用"}
                </button>
                {preview.source === "user" ? (
                  <button type="button" className="mj-ghost text-[#FF5C67]" onClick={() => void deleteUserSkill(preview.id)}>删除</button>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <EmptyState text="还没有 Skill" />
      )}
    </LibraryChrome>
  );
}
