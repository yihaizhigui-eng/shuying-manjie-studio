"use client";

import { ParticleField } from "./ParticleField";
import { cn } from "@/lib/cn";

export function HeroVideo({
  overlay = "home",
  className,
}: {
  overlay?: "login" | "home" | "gate";
  className?: string;
}) {
  return (
    <div className={cn("absolute inset-0 overflow-hidden bg-[#0C0C0D]", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_18%,#332E47,transparent_70%)]" />
      <ParticleField className={overlay === "gate" ? "opacity-50" : "opacity-70"} />
      {overlay === "login" ? (
        <>
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-black/80" />
          <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0C0C0D] to-transparent" />
        </>
      ) : null}
      {overlay === "home" ? (
        <>
          <div className="absolute inset-0 bg-black/35" />
          <div className="absolute inset-x-0 bottom-0 h-[70%] bg-gradient-to-b from-transparent to-[#0C0C0D]" />
        </>
      ) : null}
      {overlay === "gate" ? <div className="absolute inset-0 bg-black/50 backdrop-blur-[8px]" /> : null}
    </div>
  );
}
