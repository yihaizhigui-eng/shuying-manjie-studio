"use client";

import { type NodeProps } from "reactflow";
import { CanvasPosterNode, type CanvasNodeData } from "./canvas-node-shared";

export function StillNode(props: NodeProps<CanvasNodeData>) {
  return <CanvasPosterNode {...props} title={props.data.label || "画面"} badge="画面" mediaKind="image" empty="尚未出图" />;
}
