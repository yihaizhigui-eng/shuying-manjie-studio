"use client";

import { useMemo, useState } from "react";
import { LibraryChrome } from "./LibraryChrome";
import { assetDisplayUrl, useLibraryStore } from "@/lib/library/library-store";
import { useProjectStore } from "@/lib/project/project-store";
import { fadeUpStyle } from "@/lib/motion";

const FILTERS = [
  { id: "all", label: "全部" },
  { id: "image", label: "图片" },
  { id: "video", label: "视频" },
] as const;

export function AssetLibraryPage() {
  const assets = useLibraryStore((s) => s.assets);
  const importAssets = useLibraryStore((s) => s.importAssets);
  const renameAsset = useLibraryStore((s) => s.renameAsset);
  const removeAsset = useLibraryStore((s) => s.removeAsset);
  const ingestProjectMedia = useLibraryStore((s) => s.ingestProjectMedia);
  const project = useProjectStore((s) => s.project);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");
  const filtered = useMemo(
    () => assets.filter((asset) => {
      if (filter !== "all" && asset.kind !== filter) return false;
      if (query && !asset.name.includes(query)) return false;
      return true;
    }),
    [assets, filter, query],
  );

  return (
    <LibraryChrome
      title="资产库"
      hint="把生成的画面和镜头收进来，下一回还能用。只存在这台电脑。"
      actions={
        <div className="flex gap-2">
          {project?.media.length ? (
            <button
              type="button"
              className="mj-ghost h-9"
              onClick={() => {
                void Promise.all(project.media.map((item) => ingestProjectMedia(project, item)));
              }}
            >
              收入本作品
            </button>
          ) : null}
          <button type="button" className="mj-cta h-9" onClick={() => void importAssets()}>导入</button>
        </div>
      }
    >
      <div className="mb-5 flex items-center gap-3">
        <input className="mj-input max-w-xs" placeholder="搜索名称" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="mj-aspect">
          {FILTERS.map((item) => (
            <button key={item.id} type="button" data-active={filter === item.id} onClick={() => setFilter(item.id)}>
              {item.label}
            </button>
          ))}
        </div>
      </div>
      {filtered.length ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((asset, index) => {
            const url = assetDisplayUrl(asset);
            return (
              <article key={asset.id} className="mj-lib-card" style={fadeUpStyle(index * 40)}>
                <div className="mj-work-media">
                  {asset.kind === "video" && url ? (
                    <video src={url} muted className="h-full w-full object-cover" />
                  ) : url ? (
                    <img src={url} alt="" />
                  ) : (
                    <div className="mj-work-media-blank" />
                  )}
                  <span className="mj-work-badge">{asset.kind === "video" ? "视频" : "图片"}</span>
                </div>
                <div className="mj-work-foot">
                  <input
                    className="mj-work-foot-title w-full bg-transparent outline-none"
                    defaultValue={asset.name}
                    onBlur={(event) => void renameAsset(asset.id, event.target.value)}
                  />
                  <button type="button" className="text-[11px] text-[#FF5C67]" onClick={() => void removeAsset(asset.id)}>
                    删除
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState text="把生成的画面和镜头收进来，下一回还能用" />
      )}
    </LibraryChrome>
  );
}

export function EmptyState({ text }: { text: string }) {
  return (
    <div className="grid min-h-[280px] place-items-center rounded-[24px] border border-dashed border-white/10 bg-white/[0.02] text-[14px] text-white/40" style={fadeUpStyle(80)}>
      {text}
    </div>
  );
}
