"use client";

import { useMemo, useState } from "react";
import { EmptyState } from "./AssetLibraryPage";
import { LibraryChrome } from "./LibraryChrome";
import { assetDisplayUrl, useLibraryStore } from "@/lib/library/library-store";
import type { SubjectRecord } from "@/lib/library/types";
import { fadeUpStyle } from "@/lib/motion";
import { useProjectStore } from "@/lib/project/project-store";

export function SubjectLibraryPage() {
  const subjects = useLibraryStore((s) => s.subjects);
  const assets = useLibraryStore((s) => s.assets);
  const upsertSubject = useLibraryStore((s) => s.upsertSubject);
  const removeSubject = useLibraryStore((s) => s.removeSubject);
  const ingestProjectMedia = useLibraryStore((s) => s.ingestProjectMedia);
  const project = useProjectStore((s) => s.project);
  const [editing, setEditing] = useState<SubjectRecord | null>(null);
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => subjects.filter((item) => !query || item.name.includes(query) || item.lookPrompt.includes(query)),
    [subjects, query],
  );

  function blank(): SubjectRecord {
    const now = new Date().toISOString();
    return { id: crypto.randomUUID(), name: "", aliases: [], lookPrompt: "", assetIds: [], createdAt: now, updatedAt: now };
  }

  return (
    <LibraryChrome
      title="主体库"
      hint="把要反复出镜的人、物、场景做成主体，生成时 @ 它。"
      actions={
        <div className="flex gap-2">
          {project?.pipeline.characters.characters?.length ? (
            <button
              type="button"
              className="mj-ghost h-9"
              onClick={() => {
                const cards = project.pipeline.characters.characters || [];
                void (async () => {
                  for (const card of cards) {
                    const assetIds: string[] = [];
                    if (card.lookMediaId) {
                      const media = project.media.find((item) => item.id === card.lookMediaId);
                      if (media) {
                        const asset = await ingestProjectMedia(project, media);
                        if (asset) assetIds.push(asset.id);
                      }
                    }
                    await upsertSubject({
                      id: `char-${card.id}`,
                      name: card.name || "未命名",
                      aliases: [],
                      lookPrompt: [card.signature, card.look].filter(Boolean).join("，"),
                      assetIds,
                      createdAt: new Date().toISOString(),
                      updatedAt: new Date().toISOString(),
                    });
                  }
                })();
              }}
            >
              从本作品角色收入
            </button>
          ) : null}
          <button type="button" className="mj-cta h-9" onClick={() => setEditing(blank())}>新建主体</button>
        </div>
      }
    >
      <input className="mj-input mb-5 max-w-xs" placeholder="搜索主体" value={query} onChange={(e) => setQuery(e.target.value)} />
      {filtered.length ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((subject, index) => {
            const cover = assets.find((item) => subject.assetIds.includes(item.id));
            const url = cover ? assetDisplayUrl(cover) : undefined;
            return (
              <button key={subject.id} type="button" className="mj-lib-card" style={fadeUpStyle(index * 40)} onClick={() => setEditing(subject)}>
                <div className="mj-work-media">
                  {url ? <img src={url} alt="" /> : <div className="mj-work-media-blank">@</div>}
                </div>
                <div className="mj-work-foot text-left">
                  <div className="mj-work-foot-title">{subject.name || "未命名主体"}</div>
                  <div className="mj-work-foot-meta truncate">{subject.lookPrompt || "还没有外形描述"}</div>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <EmptyState text="把要反复出镜的人、物、场景做成主体，生成时 @ 它" />
      )}
      {editing ? (
        <div className="mj-dialog-scrim fixed inset-0 z-40 grid place-items-center bg-black/50 backdrop-blur-sm" onClick={() => setEditing(null)}>
          <div className="mj-dialog-panel mj-glass w-[480px] max-w-[calc(100%-48px)] rounded-[24px] p-5" onClick={(event) => event.stopPropagation()}>
            <div className="text-[18px] font-medium">主体</div>
            <input className="mj-input mt-4" placeholder="名称" value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            <input
              className="mj-input mt-3"
              placeholder="别名，逗号分隔"
              value={editing.aliases.join("，")}
              onChange={(e) => setEditing({ ...editing, aliases: e.target.value.split(/[,，]/).map((item) => item.trim()).filter(Boolean) })}
            />
            <textarea className="mj-textarea mt-3 min-h-[100px]" placeholder="外形描述，出图时会拼进提示词" value={editing.lookPrompt} onChange={(e) => setEditing({ ...editing, lookPrompt: e.target.value })} />
            <div className="mt-3 grid grid-cols-4 gap-2">
              {assets.filter((item) => item.kind === "image").slice(0, 12).map((asset) => {
                const active = editing.assetIds.includes(asset.id);
                const url = assetDisplayUrl(asset);
                return (
                  <button
                    key={asset.id}
                    type="button"
                    className={`overflow-hidden rounded-[10px] border ${active ? "border-white/50" : "border-white/10"}`}
                    onClick={() => setEditing({
                      ...editing,
                      assetIds: active ? editing.assetIds.filter((id) => id !== asset.id) : [...editing.assetIds, asset.id],
                    })}
                  >
                    {url ? <img src={url} alt="" className="aspect-square w-full object-cover" /> : null}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className="mj-cta"
                onClick={() => {
                  void upsertSubject({ ...editing, name: editing.name.trim() || "未命名主体", updatedAt: new Date().toISOString() });
                  setEditing(null);
                }}
              >
                保存
              </button>
              <button type="button" className="mj-ghost" onClick={() => setEditing(null)}>取消</button>
              {subjects.some((item) => item.id === editing.id) ? (
                <button type="button" className="ml-auto text-[13px] text-[#FF5C67]" onClick={() => { void removeSubject(editing.id); setEditing(null); }}>
                  删除
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </LibraryChrome>
  );
}
