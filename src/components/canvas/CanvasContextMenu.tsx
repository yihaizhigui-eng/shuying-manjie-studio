"use client";

import { generateNode } from "@/lib/generation/jobs";
import { useProjectStore } from "@/lib/project/project-store";
import type { CanvasNodeType } from "@/lib/project/types";
import { useUiStore } from "@/lib/ui/ui-store";

export function CanvasContextMenu({
  x,
  y,
  nodeId,
  createTypes,
  onAdd,
  onClose,
}: {
  x: number;
  y: number;
  nodeId?: string;
  createTypes?: CanvasNodeType[];
  onAdd?: (type: CanvasNodeType) => void;
  onClose: () => void;
}) {
  const patchProject = useProjectStore((s) => s.patchProject);
  const pushCanvasUndo = useProjectStore((s) => s.pushCanvasUndo);
  const selectedNodeId = useUiStore((s) => s.selectedNodeId);
  const target = nodeId || selectedNodeId;
  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        className="fixed z-50 min-w-[160px] overflow-hidden rounded-xl border border-white/12 bg-[#1b1b1d]/90 py-1 text-[13px] shadow-[0_18px_48px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        style={{ left: x, top: y, animation: "mj-fade-up 200ms cubic-bezier(0.22, 1, 0.36, 1) both" }}
      >
        {createTypes?.length ? createTypes.map((type) => (
          <button
            key={type}
            type="button"
            className="block w-full px-4 py-2 text-left hover:bg-white/10"
            onClick={() => {
              onAdd?.(type);
              onClose();
            }}
          >
            在此添加{labelOf(type)}
          </button>
        )) : null}
        {target && !createTypes?.length ? (
          <>
            <button type="button" className="block w-full px-4 py-2 text-left hover:bg-white/10" onClick={() => { void generateNode(target); onClose(); }}>生成</button>
            <button
              type="button"
              className="block w-full px-4 py-2 text-left hover:bg-white/10"
              onClick={() => {
                pushCanvasUndo();
                void patchProject((next) => {
                  const node = next.graph.nodes.find((item) => item.id === target);
                  if (!node) return;
                  next.graph.nodes.push({
                    ...structuredClone(node),
                    id: crypto.randomUUID(),
                    position: { x: node.position.x + 40, y: node.position.y + 40 },
                  });
                  next.graphEpoch += 1;
                });
                onClose();
              }}
            >
              复制
            </button>
            <button
              type="button"
              className="block w-full px-4 py-2 text-left text-[#FF5C67] hover:bg-white/10"
              onClick={() => {
                pushCanvasUndo();
                void patchProject((next) => {
                  next.graph.nodes = next.graph.nodes.filter((item) => item.id !== target);
                  next.graph.edges = next.graph.edges.filter((edge) => edge.source !== target && edge.target !== target);
                  next.graphEpoch += 1;
                });
                onClose();
              }}
            >
              删除
            </button>
          </>
        ) : null}
      </div>
    </>
  );
}

function labelOf(type: CanvasNodeType) {
  if (type === "prompt") return "提示词";
  if (type === "material") return "素材";
  if (type === "storyboard") return "分镜";
  if (type === "still") return "画面";
  return "镜头";
}
