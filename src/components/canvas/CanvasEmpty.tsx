"use client";

import type { CanvasNodeType } from "@/lib/project/types";

export function CanvasEmpty({ onAdd }: { onAdd?: (type: CanvasNodeType) => void }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
      <div className="text-center" style={{ animation: "mj-fade-up 300ms cubic-bezier(0.22, 1, 0.36, 1) both" }}>
        <div className="text-[28px] font-medium text-white/90">从一帧开始</div>
        <p className="mt-2 text-[14px] text-white/50">左侧加节点，或把分镜铺过来。</p>
        <div className="pointer-events-auto mt-5 flex justify-center gap-2">
          {[
            { type: "still" as const, label: "画面" },
            { type: "shot" as const, label: "镜头" },
          ].map((item) => (
            <button
              key={item.type}
              type="button"
              className="rounded-full border border-white/12 bg-white/5 px-3 py-1.5 text-[12px] text-white/70 transition-[border-color,background,transform] duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:text-white"
              onClick={() => onAdd?.(item.type)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
