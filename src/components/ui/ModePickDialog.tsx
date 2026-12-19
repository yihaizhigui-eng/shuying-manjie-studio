"use client";

import type { WorkMode } from "@/lib/project/types";

export function ModePickDialog({
  open,
  title = "用哪种方式开始？",
  onClose,
  onPick,
}: {
  open: boolean;
  title?: string;
  onClose: () => void;
  onPick: (mode: WorkMode) => void;
}) {
  if (!open) return null;
  return (
    <div className="mj-dialog-scrim fixed inset-0 z-40 grid place-items-center bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div className="mj-dialog-panel mj-glass w-[400px] max-w-[calc(100%-48px)] rounded-[24px] p-5" onClick={(event) => event.stopPropagation()}>
        <div className="text-[18px] font-medium">{title}</div>
        <p className="mt-2 text-[13px] leading-[22px] text-white/60">两种方式共用一份作品，进去以后还能切换。</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            type="button"
            className="rounded-[14px] border border-white/10 bg-white/5 px-3 py-4 text-left transition-[border-color,background,transform] duration-200 hover:border-white/25 hover:bg-white/10 active:scale-[0.97]"
            onClick={() => onPick("workshop")}
          >
            <div className="text-[15px] font-medium">线性工坊</div>
            <div className="mt-1 text-[12px] leading-[18px] text-white/50">左一排工具，中间工作台</div>
          </button>
          <button
            type="button"
            className="rounded-[14px] border border-white/10 bg-white/5 px-3 py-4 text-left transition-[border-color,background,transform] duration-200 hover:border-white/25 hover:bg-white/10 active:scale-[0.97]"
            onClick={() => onPick("canvas")}
          >
            <div className="text-[15px] font-medium">无限画布</div>
            <div className="mt-1 text-[12px] leading-[18px] text-white/50">节点自由连接</div>
          </button>
        </div>
        <button type="button" className="mj-ghost mt-4 h-9 w-full" onClick={onClose}>取消</button>
      </div>
    </div>
  );
}
