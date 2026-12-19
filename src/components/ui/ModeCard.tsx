"use client";

import { fadeUpStyle } from "@/lib/motion";

export function ModeCard({
  title,
  description,
  visual,
  delayMs = 0,
  onClick,
}: {
  title: string;
  description: string;
  visual: "workshop" | "canvas";
  delayMs?: number;
  onClick: () => void;
}) {
  return (
    <button type="button" className="mj-mode-card group min-h-[180px]" style={fadeUpStyle(delayMs)} onClick={onClick}>
      <span className="mj-mode-sheen" />
      {visual === "workshop" ? <WorkshopMark /> : <CanvasMark />}
      <span className="relative mt-auto">
        <span className="block text-[22px] font-medium text-white">{title}</span>
        <span className="mt-2 block text-[14px] leading-[22px] text-white/60">{description}</span>
      </span>
    </button>
  );
}

function WorkshopMark() {
  return (
    <span className="relative mb-6 flex h-[88px] w-full items-stretch gap-2">
      <span className="flex w-9 flex-col justify-between rounded-[10px] border border-white/10 bg-white/5 p-1.5">
        {[0, 1, 2, 3].map((index) => (
          <span
            key={index}
            className="h-2.5 rounded-sm"
            style={{
              background: index === 1 ? "rgba(36,255,233,0.55)" : "rgba(255,255,255,0.12)",
              transition: "background 300ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          />
        ))}
      </span>
      <span className="relative min-w-0 flex-1 rounded-[12px] border border-white/12 bg-black/30 p-2">
        <span className="block h-2 w-16 rounded-sm bg-white/20" />
        <span className="mt-2 block h-10 rounded-[8px] border border-white/8 bg-white/[0.04]" />
        <span className="absolute right-2 bottom-2 h-4 w-10 rounded-full bg-white/80" />
      </span>
    </span>
  );
}

function CanvasMark() {
  return (
    <span className="relative mb-6 h-[88px] w-full overflow-hidden rounded-[12px] border border-white/8 bg-[radial-gradient(circle,rgba(255,255,255,0.08)_1px,transparent_1.2px)] [background-size:14px_14px]">
      <span className="absolute left-3 top-4 h-10 w-[72px] rounded-[8px] border border-white/16 bg-white/8 transition-transform duration-300 group-hover:-translate-y-0.5" />
      <span className="absolute left-[92px] top-2 h-11 w-[78px] rounded-[8px] border border-white/22 bg-white/12" />
      <span className="absolute left-[58px] top-[46px] h-8 w-[64px] rounded-[8px] border border-white/12 bg-white/[0.05]" />
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 220 88" fill="none" aria-hidden>
        <path d="M75 24C96 22 92 20 92 20" stroke="rgba(255,255,255,0.28)" />
        <path d="M58 58C84 48 92 42 92 42" stroke="rgba(255,255,255,0.18)" />
      </svg>
    </span>
  );
}
