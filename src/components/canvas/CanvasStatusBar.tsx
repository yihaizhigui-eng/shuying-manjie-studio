"use client";

import type { ReactNode } from "react";
import { Grid3x3, Hand, Map, Network } from "lucide-react";
import { useReactFlow, useViewport } from "reactflow";
import { GlassTooltip } from "@/components/ui/GlassTooltip";
import { useLibraryStore } from "@/lib/library/library-store";
import { useUiStore } from "@/lib/ui/ui-store";

export function CanvasStatusBar({ onAutoLayout }: { onAutoLayout: () => void }) {
  const { zoomIn, zoomOut, fitView, setViewport } = useReactFlow();
  const { zoom, x, y } = useViewport();
  const handMode = useUiStore((s) => s.handMode);
  const setHandMode = useUiStore((s) => s.setHandMode);
  const minimapOpen = useUiStore((s) => s.minimapOpen);
  const setMinimapOpen = useUiStore((s) => s.setMinimapOpen);
  const snapToGrid = useUiStore((s) => s.snapToGrid);
  const setSnapToGrid = useUiStore((s) => s.setSnapToGrid);
  const setCanvasPrefs = useLibraryStore((s) => s.setCanvasPrefs);

  return (
    <div className="pointer-events-auto absolute bottom-6 left-5 z-20 flex items-center gap-2">
      <div className="mj-status-bar">
        <Tip label="自动布局" hint="按连线分层排开">
          <button type="button" onClick={onAutoLayout} aria-label="自动布局">
            <Network size={14} />
          </button>
        </Tip>
        <Tip label="小地图" hint="默认开启">
          <button
            type="button"
            data-active={minimapOpen}
            aria-label="小地图"
            onClick={() => {
              setMinimapOpen(!minimapOpen);
              void setCanvasPrefs({ minimap: !minimapOpen });
            }}
          >
            <Map size={14} />
          </button>
        </Tip>
        <Tip label="抓手模式" hint="拖动画布">
          <button type="button" data-active={handMode} aria-label="抓手模式" onClick={() => setHandMode(!handMode)}>
            <Hand size={14} />
          </button>
        </Tip>
        <Tip label="网格吸附" hint="默认关闭">
          <button
            type="button"
            data-active={snapToGrid}
            aria-label="网格吸附"
            onClick={() => {
              setSnapToGrid(!snapToGrid);
              void setCanvasPrefs({ snap: !snapToGrid });
            }}
          >
            <Grid3x3 size={14} />
          </button>
        </Tip>
        <span className="mx-1 h-4 w-px bg-white/10" />
        <button type="button" onClick={() => void zoomOut()}>−</button>
        <button type="button" className="mj-display w-12 text-center" onClick={() => void setViewport({ x, y, zoom: 1 })}>
          {Math.round(zoom * 100)}%
        </button>
        <button type="button" onClick={() => void zoomIn()}>+</button>
        <button type="button" className="px-1 text-white/50 hover:text-white" onClick={() => void fitView({ padding: 0.2, duration: 280 })}>
          适应
        </button>
      </div>
    </div>
  );
}

function Tip({ label, hint, children }: { label: string; hint: string; children: ReactNode }) {
  return (
    <GlassTooltip label={label} hint={hint}>
      {children}
    </GlassTooltip>
  );
}
