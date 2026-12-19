"use client";

import { isWritingStage, STAGE_META, WRITING_STAGE_IDS, type StageId } from "@/lib/project/types";
import { toolForStage } from "@/lib/project/workshop-tools";
import { useProjectStore } from "@/lib/project/project-store";
import { BoardStage } from "./stages/BoardStage";
import { CharacterStage } from "./stages/CharacterStage";
import { MediaStage } from "./stages/MediaStage";
import { ShotStage } from "./stages/ShotStage";
import { StillStage } from "./stages/StillStage";
import { UpstreamHint } from "./stages/UpstreamHint";
import { WritingStage } from "./stages/WritingStage";

export function StageWorkspace({ stageId }: { stageId: StageId }) {
  const project = useProjectStore((s) => s.project);
  const markStage = useProjectStore((s) => s.markStage);
  const setStage = useProjectStore((s) => s.setStage);
  if (!project) return null;
  const meta = STAGE_META[stageId];
  const tool = toolForStage(stageId);
  const stage = project.pipeline[stageId];
  const writing = isWritingStage(stageId);
  return (
    <div className="min-h-0 min-w-0 flex-1 overflow-y-auto px-8 py-8">
      <div className="mx-auto max-w-[760px]">
        {writing ? (
          <>
            <div className="text-[12px] text-white/40">{tool.name}</div>
            <div className="mt-3 flex flex-wrap gap-x-4">
              {WRITING_STAGE_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className="mj-text-tab text-[14px]"
                  data-active={stageId === id}
                  onClick={() => void setStage(id)}
                >
                  {STAGE_META[id].name}
                </button>
              ))}
            </div>
            <div className="mt-4 text-[22px] font-medium text-white/90">{meta.name}</div>
          </>
        ) : (
          <div className="text-[22px] font-medium text-white/90">{tool.name}</div>
        )}
        <p className="mt-2 text-[13px] text-white/40">{meta.hint}。这一格可以单独用。</p>
        <div className="mt-4">
          <UpstreamHint stageId={stageId} />
        </div>
        {stageId === "media" ? <MediaStage /> : null}
        {stageId === "stills" ? <StillStage /> : null}
        {stageId === "shots" ? <ShotStage /> : null}
        {stageId === "characters" ? <CharacterStage /> : null}
        {stageId === "boards" ? <BoardStage /> : null}
        {writing ? <WritingStage stageId={stageId} /> : null}
        {stage.status !== "empty" && meta.group === "story" ? (
          <div className="mt-4 flex gap-2">
            <button type="button" className="mj-cta" onClick={() => void markStage(stageId, "passed")}>通过</button>
            <button type="button" className="mj-ghost" onClick={() => void markStage(stageId, "draft")}>修改</button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
