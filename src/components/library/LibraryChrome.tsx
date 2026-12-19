"use client";

import type { ReactNode } from "react";
import { fadeUpStyle } from "@/lib/motion";

export function LibraryChrome({
  title,
  hint,
  actions,
  children,
}: {
  title: string;
  hint: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative h-full min-h-0 overflow-y-auto px-10 py-10">
      <div className="flex items-end justify-between gap-4" style={fadeUpStyle(0)}>
        <div>
          <h1 className="text-[22px] font-medium">{title}</h1>
          <p className="mt-1 text-[13px] text-white/40">{hint}</p>
        </div>
        {actions}
      </div>
      <div className="mt-8">{children}</div>
    </div>
  );
}
