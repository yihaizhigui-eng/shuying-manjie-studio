"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function NodePoster({
  title,
  badge,
  selected,
  running,
  moving,
  mediaUrl,
  mediaKind,
  empty,
  history,
  onPickHistory,
}: {
  title: string;
  badge?: string;
  selected?: boolean;
  running?: boolean;
  moving?: boolean;
  mediaUrl?: string;
  mediaKind?: "image" | "video";
  empty?: string;
  history?: Array<{ id: string; url?: string }>;
  onPickHistory?: (id: string) => void;
}) {
  return (
    <div
      className={cn("mj-node w-[280px]", moving && "mj-node-solid")}
      data-selected={selected}
      data-running={running}
    >
      <div className="flex items-center justify-between px-3 py-2 text-[12px] text-white/60">
        <span className="truncate">{title}</span>
        {badge && badge !== title ? <span className="rounded-[6px] bg-black/40 px-1.5 text-[10px] text-white/80">{badge}</span> : null}
      </div>
      <div className="relative aspect-video overflow-hidden bg-black/30">
        {mediaKind === "image" && mediaUrl ? (
          <img src={mediaUrl} alt="" className="h-full w-full object-cover" />
        ) : mediaKind === "video" && mediaUrl ? (
          <video src={mediaUrl} className="h-full w-full object-cover" muted loop playsInline />
        ) : (
          <div className="grid h-full place-items-center px-4 text-center text-[13px] leading-5 text-white/50">
            {empty || "空节点"}
          </div>
        )}
      </div>
      {history && history.length > 0 ? (
        <div className="flex gap-1 px-2 py-2">
          {history.slice(-6).map((item) => (
            <button
              key={item.id}
              type="button"
              className="h-9 w-12 overflow-hidden rounded border border-white/10"
              onClick={() => onPickHistory?.(item.id)}
            >
              {item.url ? <img src={item.url} alt="" className="h-full w-full object-cover" /> : null}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function NodeShell({ children }: { children: ReactNode }) {
  return <div className="relative">{children}</div>;
}
