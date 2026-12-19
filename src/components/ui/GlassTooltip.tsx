"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export function GlassTooltip({
  label,
  hint,
  side = "right",
  children,
  className,
}: {
  label: string;
  hint?: string;
  side?: "right" | "left";
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("mj-tip", className)} data-side={side}>
      {children}
      <span className="mj-tip-card" role="tooltip">
        <span className="mj-tip-label">{label}</span>
        {hint ? <span className="mj-tip-hint">{hint}</span> : null}
      </span>
    </span>
  );
}
