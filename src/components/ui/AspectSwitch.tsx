"use client";

import { GlassTooltip } from "./GlassTooltip";
import type { WorkAspectRatio } from "@/lib/providers/types";

export function AspectSwitch({
  value,
  onChange,
}: {
  value: WorkAspectRatio;
  onChange: (value: WorkAspectRatio) => void;
}) {
  return (
    <GlassTooltip label="画幅" hint="本作品出图、出视频的默认银幕。单个节点可以改。" side="left">
      <div className="mj-aspect mj-no-drag">
        <button type="button" data-active={value === "16:9"} onClick={() => onChange("16:9")}>
          <span className="mj-aspect-glyph" data-kind="wide" />
          横屏 · 16:9
        </button>
        <button type="button" data-active={value === "9:16"} onClick={() => onChange("9:16")}>
          <span className="mj-aspect-glyph" data-kind="tall" />
          竖屏 · 9:16
        </button>
      </div>
    </GlassTooltip>
  );
}
