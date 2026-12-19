"use client";

import { ArrowUp } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Select } from "@/components/ui/Select";
import { generateNode } from "@/lib/generation/jobs";
import { displayModelName, enabledModels } from "@/lib/providers/types";
import { useProjectStore } from "@/lib/project/project-store";
import { useSessionStore } from "@/lib/session/session-store";
import { useUiStore } from "@/lib/ui/ui-store";

export function NodeInspectorCabin() {
  const selectedNodeId = useUiStore((s) => s.selectedNodeId);
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);
  const models = useSessionStore((s) => s.models);
  const imageModelId = useSessionStore((s) => s.imageModelId);
  const videoModelId = useSessionStore((s) => s.videoModelId);
  const busy = useUiStore((s) => s.busy);
  const node = project?.graph.nodes.find((item) => item.id === selectedNodeId);
  const [prompt, setPrompt] = useState("");

  useEffect(() => {
    setPrompt(node?.data.prompt || "");
  }, [node?.id, node?.data.prompt]);

  const kind = node?.type === "shot" ? "video" : node?.type === "still" ? "image" : null;
  const options = useMemo(() => {
    if (!kind) return [];
    const list = enabledModels(models, kind).map((model) => ({
      value: model.id,
      label: displayModelName(model),
    }));
    const current = node?.data.modelId || (kind === "video" ? videoModelId : imageModelId);
    if (current && !list.some((item) => item.value === current)) {
      list.unshift({ value: current, label: current });
    }
    return list;
  }, [kind, models, node?.data.modelId, imageModelId, videoModelId]);

  if (!node || !project) return null;
  const currentModel = node.data.modelId || (kind === "video" ? videoModelId : imageModelId);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-24 z-20 flex justify-center px-6">
      <div className="mj-glass pointer-events-auto w-full max-w-[760px] rounded-[24px] p-3" style={{ animation: "mj-fade-up 300ms cubic-bezier(0.22, 1, 0.36, 1) both" }}>
        <div className="flex items-center justify-between gap-3 px-2 text-[12px] text-white/60">
          <span>{node.data.label || node.type}</span>
          {kind ? (
            <Select
              size="sm"
              className="max-w-[200px]"
              value={currentModel}
              options={options}
              placeholder="选择模型"
              onChange={(id) => void patchProject((next) => {
                const found = next.graph.nodes.find((item) => item.id === node.id);
                if (found) found.data.modelId = id;
              })}
            />
          ) : null}
        </div>
        <div className="relative mt-2">
          <textarea
            className="h-[72px] w-full resize-none bg-transparent px-2 text-[14px] leading-[25px] text-white/80 outline-none placeholder:text-white/40"
            value={prompt}
            placeholder="提示词"
            onChange={(e) => setPrompt(e.target.value)}
            onBlur={() => void patchProject((next) => {
              const found = next.graph.nodes.find((item) => item.id === node.id);
              if (found) found.data.prompt = prompt;
            })}
          />
          {(node.type === "still" || node.type === "shot") ? (
            <button
              type="button"
              disabled={busy === "image" || busy === "video"}
              className="absolute right-2 bottom-1 grid size-8 place-items-center rounded-full bg-white text-[#141415] transition-transform duration-[120ms] active:scale-[0.96] disabled:opacity-50"
              onClick={() => {
                void patchProject((next) => {
                  const found = next.graph.nodes.find((item) => item.id === node.id);
                  if (found) found.data.prompt = prompt;
                }).then(() => generateNode(node.id));
              }}
            >
              <ArrowUp size={14} />
            </button>
          ) : null}
        </div>
        {node.type === "shot" ? (
          <div className="mt-1 flex gap-3 px-2 text-[12px] text-white/50">
            <label>
              时长
              <input
                className="mj-input ml-2 h-8 w-16"
                type="number"
                min={2}
                max={15}
                value={node.data.duration || 5}
                onChange={(e) => void patchProject((next) => {
                  const found = next.graph.nodes.find((item) => item.id === node.id);
                  if (found) found.data.duration = Number(e.target.value) || 5;
                })}
              />
            </label>
          </div>
        ) : null}
      </div>
    </div>
  );
}
