"use client";

import { sendAgent } from "@/lib/agent/run-turn";
import { layoutToCanvas } from "@/lib/generation/jobs";
import { useProjectStore } from "@/lib/project/project-store";

export function BoardStage() {
  const project = useProjectStore((s) => s.project);
  const writeStageBody = useProjectStore((s) => s.writeStageBody);
  const patchProject = useProjectStore((s) => s.patchProject);
  if (!project) return null;
  const boards = project.pipeline.boards.boards || [];
  return (
    <div className="mt-5 space-y-4">
      <textarea
        className="mj-textarea"
        placeholder="一段画面或一场戏。可以只写这一格。"
        value={project.pipeline.boards.body}
        onChange={(e) => void writeStageBody("boards", e.target.value)}
      />
      <div className="flex gap-2">
        <button type="button" className="mj-cta" onClick={() => void sendAgent(project.pipeline.boards.body || "请写分镜格。")}>请助理写分镜</button>
        <button type="button" className="mj-ghost" onClick={() => void layoutToCanvas(false)}>铺到画布</button>
      </div>
      {boards.map((board, index) => (
        <div key={board.id} className="rounded-[14px] border border-white/8 bg-white/5 p-4 transition-[border-color] duration-200 hover:border-white/16">
          <div className="text-[13px] text-white/60">L{String(index + 1).padStart(2, "0")} · {board.seconds || 4}s</div>
          <p className="mt-2 text-[14px] leading-6 text-white/80">{board.description}</p>
          {board.dialogue ? <p className="mt-1 text-[13px] text-white/60">对白：{board.dialogue}</p> : null}
        </div>
      ))}
      <button
        type="button"
        className="mj-ghost"
        onClick={() => void patchProject((next) => {
          next.pipeline.boards.boards = [
            ...(next.pipeline.boards.boards || []),
            { id: crypto.randomUUID(), index: boards.length + 1, description: next.pipeline.boards.body, seconds: 4, camera: "", dialogue: "" },
          ];
        })}
      >
        把正文收成一格
      </button>
    </div>
  );
}
