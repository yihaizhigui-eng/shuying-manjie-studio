"use client";

import { BookOpen, Clapperboard, FolderOpen, Image as ImageIcon, LayoutGrid, UserRound } from "lucide-react";
import {
  TOOL_GROUP_LABEL,
  WORKSHOP_TOOLS,
  defaultStageForTool,
  toolForStage,
  toolHasPassed,
  type WorkshopToolId,
} from "@/lib/project/workshop-tools";
import { STAGE_META, type StageId, type StageStatus } from "@/lib/project/types";

const ICONS: Record<WorkshopToolId, typeof BookOpen> = {
  story: BookOpen,
  characters: UserRound,
  boards: LayoutGrid,
  media: FolderOpen,
  stills: ImageIcon,
  shots: Clapperboard,
};

export function StageRail({
  current,
  pipeline,
  onPick,
}: {
  current: StageId;
  pipeline: Record<StageId, { status: StageStatus }>;
  onPick: (id: StageId) => Promise<void>;
}) {
  const activeTool = toolForStage(current);
  const groups = [
    { id: "narrative" as const, items: WORKSHOP_TOOLS.filter((tool) => tool.group === "narrative") },
    { id: "make" as const, items: WORKSHOP_TOOLS.filter((tool) => tool.group === "make") },
  ];
  return (
    <aside className="flex h-full w-[var(--mj-tool)] shrink-0 flex-col border-r border-white/5 bg-black/20 px-3 py-5 backdrop-blur-[18px]">
      {groups.map((group, groupIndex) => (
        <div key={group.id} className={groupIndex === 0 ? "" : "mt-5 border-t border-white/5 pt-5"}>
          <div className="px-2 pb-2 text-[12px] text-white/40">{TOOL_GROUP_LABEL[group.id]}</div>
          <div className="flex flex-col gap-1">
            {group.items.map((tool) => {
              const Icon = ICONS[tool.id];
              const active = activeTool.id === tool.id;
              const passed = toolHasPassed(tool, pipeline);
              return (
                <button
                  key={tool.id}
                  type="button"
                  data-active={active}
                  className="mj-rail-item"
                  onClick={() => void onPick(defaultStageForTool(tool.id, current))}
                >
                  <Icon size={16} strokeWidth={1.6} className="mt-0.5 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="text-[14px]">{tool.name}</span>
                      {passed ? <span className="size-1 rounded-full bg-white/70" /> : null}
                    </span>
                    <span
                      className="block overflow-hidden text-[11px] leading-[16px] text-white/40 transition-[max-height,opacity] duration-300"
                      style={{ maxHeight: active ? 48 : 0, opacity: active ? 1 : 0 }}
                    >
                      {tool.hint}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <p className="mt-auto px-2 pt-4 text-[11px] leading-[16px] text-white/30">
        {STAGE_META[current].name}可以单独用，不必先做完上一步。
      </p>
    </aside>
  );
}
