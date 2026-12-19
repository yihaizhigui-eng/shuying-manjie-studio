"use client";

import { Handle, Position, type NodeProps } from "reactflow";
import type { CanvasNodeData } from "./canvas-node-shared";

export function PromptNode({ data, selected }: NodeProps<CanvasNodeData>) {
  return (
    <div className="mj-node w-[280px]" data-selected={selected}>
      <Handle type="target" position={Position.Left} className="mj-handle" />
      <div className="px-3 py-2 text-[12px] text-white/60">提示词</div>
      <p className="px-3 pb-4 text-[14px] leading-[25px] text-white/80">
        {(data.prompt || "").slice(0, 140) || "写下这一句"}
      </p>
      <Handle type="source" position={Position.Right} className="mj-handle" />
    </div>
  );
}
