"use client";

export function ConfirmDialog({
  title,
  body,
  confirmLabel,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <div className="mj-dialog-scrim fixed inset-0 z-50 grid place-items-center bg-black/50 backdrop-blur-sm">
      <div className="mj-dialog-panel w-[360px] rounded-2xl border border-white/10 bg-[#1b1b1d] p-5 shadow-[0_2px_20px_rgba(0,0,0,0.10)]">
        <div className="text-[18px] font-medium text-white">{title}</div>
        <p className="mt-2 text-[14px] leading-[25px] text-white/80">{body}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="mj-ghost" onClick={onCancel}>取消</button>
          <button type="button" className="mj-cta" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
