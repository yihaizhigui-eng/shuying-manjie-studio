"use client";

import { type NodeProps } from "reactflow";
import { CanvasPosterNode, type CanvasNodeData } from "./canvas-node-shared";

export function ShotNode(props: NodeProps<CanvasNodeData>) {
  return (
    <CanvasPosterNode
      {...props}
      title={props.data.label || "镜头"}
      badge={props.data.duration ? `${props.data.duration}s` : "镜头"}
      mediaKind="video"
      empty="尚未出视频"
    />
  );
}
