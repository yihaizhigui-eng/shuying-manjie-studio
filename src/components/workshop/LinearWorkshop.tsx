"use client";

import { ParticleCanvas } from "@/components/ui/ParticleCanvas";
import { useProjectStore } from "@/lib/project/project-store";
import { StageRail } from "./StageRail";
import { StageWorkspace } from "./StageWorkspace";

export function LinearWorkshop() {
  const project = useProjectStore((s) => s.project);
  const setStage = useProjectStore((s) => s.setStage);
  const enterDraft = useProjectStore((s) => s.enterDraft);
  if (!project) {
    return (
      <div className="grid h-full place-items-center text-white/60">
        <button className="mj-cta" type="button" onClick={() => enterDraft("workshop")}>
          开始线性工坊
        </button>
      </div>
    );
  }
  return (
    <div className="relative flex h-full min-h-0">
      <ParticleCanvas className="opacity-70" />
      <div className="relative z-10 flex h-full min-h-0 w-full">
        <StageRail current={project.lastStageId} pipeline={project.pipeline} onPick={setStage} />
        <StageWorkspace stageId={project.lastStageId} />
      </div>
    </div>
  );
}
