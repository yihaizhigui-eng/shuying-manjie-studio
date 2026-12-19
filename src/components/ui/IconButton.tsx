"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/cn";
import { GlassTooltip } from "./GlassTooltip";

export function IconButton({
  label,
  hint,
  active,
  className,
  children,
  ...props
}: {
  label: string;
  hint?: string;
  active?: boolean;
  children: ReactNode;
} & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <GlassTooltip label={label} hint={hint}>
      <button
        type="button"
        aria-label={label}
        data-active={active ? "true" : "false"}
        className={cn("mj-nav-btn", className)}
        {...props}
      >
        {children}
      </button>
    </GlassTooltip>
  );
}
