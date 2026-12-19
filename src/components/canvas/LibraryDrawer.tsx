"use client";

import { assetDisplayUrl, useLibraryStore } from "@/lib/library/library-store";
import { useProjectStore } from "@/lib/project/project-store";
import { useUiStore } from "@/lib/ui/ui-store";

export function LibraryDrawer({ onDropSubject }: { onDropSubject: (subjectId: string) => void }) {
  const drawer = useUiStore((s) => s.libraryDrawer);
  const setDrawer = useUiStore((s) => s.setLibraryDrawer);
  const setRoute = useUiStore((s) => s.setRoute);
  const assets = useLibraryStore((s) => s.assets);
  const subjects = useLibraryStore((s) => s.subjects);
  const addCanvasNode = useProjectStore((s) => s.addCanvasNode);
  const project = useProjectStore((s) => s.project);
  if (!drawer) return null;
  const title = drawer === "assets" ? "资产库" : "主体库";
  return (
    <div className="pointer-events-auto absolute bottom-24 left-[84px] top-5 z-30 w-[300px] overflow-hidden rounded-[20px] border border-white/10 bg-black/55 backdrop-blur-[24px]" style={{ animation: "mj-slide-right 300ms cubic-bezier(0.22,1,0.36,1) both" }}>
      <div className="flex items-center justify-between px-4 py-3">
        <div className="text-[14px]">{title}</div>
        <div className="flex gap-2 text-[12px] text-white/50">
          <button type="button" className="hover:text-white" onClick={() => { setDrawer(null); setRoute(drawer === "assets" ? "assets" : "subjects"); }}>去管理</button>
          <button type="button" className="hover:text-white" onClick={() => setDrawer(null)}>关闭</button>
        </div>
      </div>
      <div className="h-[calc(100%-48px)] overflow-y-auto px-3 pb-3">
        {drawer === "assets" ? (
          <div className="grid grid-cols-2 gap-2">
            {assets.map((asset) => {
              const url = assetDisplayUrl(asset);
              return (
                <button
                  key={asset.id}
                  type="button"
                  className="mj-lib-card"
                  onClick={() => {
                    if (!project) return;
                    void addCanvasNode({
                      id: crypto.randomUUID(),
                      type: "material",
                      position: { x: 240, y: 180 },
                      data: {
                        label: asset.name,
                        mediaId: `lib-${asset.id}`,
                        status: "succeeded",
                      },
                    });
                    void useProjectStore.getState().patchProject((next) => {
                      if (next.media.some((item) => item.id === `lib-${asset.id}`)) return;
                      next.media.push({
                        id: `lib-${asset.id}`,
                        kind: asset.kind,
                        name: asset.fileName || asset.name,
                        mimeType: asset.mimeType,
                        createdAt: new Date().toISOString(),
                        source: "upload",
                        dataUri: asset.dataUri,
                        path: asset.path || url,
                      });
                    });
                  }}
                >
                  <div className="aspect-video overflow-hidden bg-white/5">
                    {asset.kind === "video" && url ? <video src={url} muted className="h-full w-full object-cover" /> : url ? <img src={url} alt="" className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="truncate px-2 py-1.5 text-[11px] text-white/70">{asset.name}</div>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2">
            {subjects.map((subject) => (
              <button
                key={subject.id}
                type="button"
                className="mj-rail-item w-full"
                onClick={() => onDropSubject(subject.id)}
              >
                <span>
                  <span className="block text-[13px]">@{subject.name}</span>
                  <span className="block text-[11px] text-white/40">{subject.lookPrompt || "还没有外形描述"}</span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
