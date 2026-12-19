"use client";

import { type NodeProps } from "reactflow";
import { CanvasPosterNode, type CanvasNodeData } from "./canvas-node-shared";

export function MaterialNode(props: NodeProps<CanvasNodeData>) {
  return <CanvasPosterNode {...props} title={props.data.label || "素材"} badge="素材" empty="导入一张图或一段视频" />;
}
