"use client";

import { Handle, Position, type NodeProps } from "reactflow";
import { NodePoster } from "./NodePoster";
import { useProjectStore } from "@/lib/project/project-store";
import { useUiStore } from "@/lib/ui/ui-store";
import type { CanvasNode } from "@/lib/project/types";

export type CanvasNodeData = CanvasNode["data"] & { kind: CanvasNode["type"] };

export function mediaUrlOf(mediaId?: string) {
  const project = useProjectStore.getState().project;
  if (!mediaId || !project) return undefined;
  const media = project.media.find((item) => item.id === mediaId);
  return media?.dataUri || media?.path;
}

export function CanvasPosterNode({
  id,
  data,
  selected,
  title,
  badge,
  mediaKind,
  empty,
}: NodeProps<CanvasNodeData> & {
  title: string;
  badge?: string;
  mediaKind?: "image" | "video";
  empty?: string;
}) {
  const moving = useUiStore((s) => Boolean(s.busy === "drag"));
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);
  const media = project?.media.find((item) => item.id === data.outputMediaId || item.id === data.mediaId);
  const history = (data.historyMediaIds || []).map((mediaId) => ({
    id: mediaId,
    url: project?.media.find((item) => item.id === mediaId)?.dataUri,
  }));
  return (
    <div>
      <Handle type="target" position={Position.Left} className="mj-handle" />
      <NodePoster
        title={title}
        badge={badge}
        selected={selected}
        running={data.status === "running"}
        moving={moving}
        mediaUrl={media?.dataUri || media?.path}
        mediaKind={media?.kind === "video" ? "video" : media ? "image" : mediaKind}
        empty={empty || (data.prompt || "").slice(0, 80)}
        history={history}
        onPickHistory={(mediaId) => {
          void patchProject((next) => {
            const node = next.graph.nodes.find((item) => item.id === id);
            if (node) node.data.outputMediaId = mediaId;
          });
        }}
      />
      <Handle type="source" position={Position.Right} className="mj-handle" />
    </div>
  );
}
