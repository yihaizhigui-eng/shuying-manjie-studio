"use client";

import { useReactFlow, useViewport } from "reactflow";

export function CanvasZoomBar() {
  const { zoomIn, zoomOut, fitView, setViewport } = useReactFlow();
  const { zoom, x, y } = useViewport();
  return (
    <div className="pointer-events-auto absolute bottom-8 left-1/2 z-20 flex h-10 -translate-x-1/2 items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 text-[12px] text-white/80 backdrop-blur-[20px]">
      <button type="button" className="transition-colors duration-200 hover:text-white" onClick={() => void zoomOut()}>−</button>
      <button type="button" className="mj-display w-12 text-center transition-colors duration-200 hover:text-white" onClick={() => void setViewport({ x, y, zoom: 1 })}>
        {Math.round(zoom * 100)}%
      </button>
      <button type="button" className="transition-colors duration-200 hover:text-white" onClick={() => void zoomIn()}>+</button>
      <button type="button" className="ml-1 text-white/50 transition-colors duration-200 hover:text-white" onClick={() => void fitView({ padding: 0.2, duration: 200 })}>适应</button>
    </div>
  );
}
