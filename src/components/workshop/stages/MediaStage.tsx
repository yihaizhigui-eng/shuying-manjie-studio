"use client";

import { useProjectStore } from "@/lib/project/project-store";

export function MediaStage() {
  const project = useProjectStore((s) => s.project);
  const importMedia = useProjectStore((s) => s.importMedia);
  const items = project?.media ?? [];
  return (
    <div className="mt-5">
      <button type="button" className="mj-cta" onClick={() => void importMedia()}>导入素材</button>
      <div className="mt-4 grid grid-cols-3 gap-3">
        {items.map((item) => (
          <div key={item.id} className="overflow-hidden rounded-[10px] border border-white/8 bg-white/5 transition-[border-color,transform] duration-300 hover:border-white/18 hover:-translate-y-1">
            {item.kind === "image" && item.dataUri ? (
              <img src={item.dataUri} alt={item.name} className="aspect-video w-full object-cover" />
            ) : (
              <div className="aspect-video bg-black/40" />
            )}
            <div className="truncate px-2 py-1 text-[12px] text-white/70">{item.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
