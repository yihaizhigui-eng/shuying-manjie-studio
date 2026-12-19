"use client";

import { sendAgent } from "@/lib/agent/run-turn";
import { useProjectStore } from "@/lib/project/project-store";
import { STAGE_META, type WritingStageId } from "@/lib/project/types";

export function WritingStage({ stageId }: { stageId: WritingStageId }) {
  const body = useProjectStore((s) => s.project?.pipeline[stageId]?.body ?? "");
  const writeStageBody = useProjectStore((s) => s.writeStageBody);
  return (
    <div className="mt-5">
      <textarea
        className="mj-textarea min-h-[220px]"
        placeholder={stageId === "premise" ? "一句话灵感，或让助理帮你想。" : "这一格可以单独用，不需要先做完上一步。"}
        value={body}
        onChange={(e) => void writeStageBody(stageId, e.target.value)}
      />
      <div className="mt-3 flex gap-2">
        <button type="button" className="mj-cta" onClick={() => void sendAgent(body || `请写「${STAGE_META[stageId].name}」这一步。`)}>
          请助理写这一步
        </button>
      </div>
    </div>
  );
}
