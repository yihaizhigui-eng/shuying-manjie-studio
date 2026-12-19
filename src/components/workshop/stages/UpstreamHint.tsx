"use client";

import { useMemo } from "react";
import { STAGE_META, UPSTREAM_OF, type StageId } from "@/lib/project/types";
import { useProjectStore } from "@/lib/project/project-store";

export function UpstreamHint({ stageId }: { stageId: StageId }) {
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);
  const upstream = useMemo(() => {
    if (!project) return [];
    return UPSTREAM_OF[stageId].filter((id) => {
      const draft = project.pipeline[id];
      if (draft.body.trim()) return true;
      if (id === "characters" && draft.characters?.length) return true;
      if (id === "boards" && draft.boards?.length) return true;
      return false;
    });
  }, [project, stageId]);
  if (!project) return null;
  if (upstream.length) {
    return (
      <label className="flex items-center gap-2 text-[13px] text-white/70">
        <input
          type="checkbox"
          checked={project.pipeline[stageId].includeUpstream}
          onChange={(event) => {
            const checked = event.target.checked;
            void patchProject((next) => {
              next.pipeline[stageId].includeUpstream = checked;
            });
          }}
        />
        写作时让助理看到前面已有的：{upstream.map((id) => STAGE_META[id].name).join(" / ")}
      </label>
    );
  }
  return <p className="text-[13px] text-white/60">将只用这一段提示词出图。</p>;
}
