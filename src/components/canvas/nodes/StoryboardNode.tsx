"use client";

import { type NodeProps } from "reactflow";
import { CanvasPosterNode, type CanvasNodeData } from "./canvas-node-shared";

export function StoryboardNode(props: NodeProps<CanvasNodeData>) {
  return (
    <CanvasPosterNode
      {...props}
      title={props.data.label || "分镜"}
      badge={props.data.duration ? `${props.data.duration}s` : "分镜"}
      empty={props.data.prompt || "一格画面"}
    />
  );
}
