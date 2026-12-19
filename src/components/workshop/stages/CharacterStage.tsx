"use client";

import { sendAgent } from "@/lib/agent/run-turn";
import { generateStill } from "@/lib/generation/jobs";
import { useProjectStore } from "@/lib/project/project-store";

export function CharacterStage() {
  const project = useProjectStore((s) => s.project);
  const writeStageBody = useProjectStore((s) => s.writeStageBody);
  const patchProject = useProjectStore((s) => s.patchProject);
  if (!project) return null;
  const cards = project.pipeline.characters.characters || [];
  return (
    <div className="mt-5 space-y-4">
      <textarea
        className="mj-textarea"
        placeholder="角色名，或一句话。也可以让助理从空白编。"
        value={project.pipeline.characters.body}
        onChange={(e) => void writeStageBody("characters", e.target.value)}
      />
      <div className="flex gap-2">
        <button type="button" className="mj-cta" onClick={() => void sendAgent(project.pipeline.characters.body || "请写角色卡。")}>请助理写角色</button>
        <button
          type="button"
          className="mj-ghost"
          onClick={() => void patchProject((next) => {
            next.pipeline.characters.characters = [
              ...(next.pipeline.characters.characters || []),
              { id: crypto.randomUUID(), name: "未命名", signature: "" },
            ];
          })}
        >
          添加角色卡
        </button>
      </div>
      {cards.map((card) => (
        <div key={card.id} className="mj-glass rounded-[24px] p-4">
          <input className="mj-input" value={card.name} onChange={(e) => void patchProject((next) => {
            const found = next.pipeline.characters.characters?.find((item) => item.id === card.id);
            if (found) found.name = e.target.value;
          })} />
          <input className="mj-input mt-2" placeholder="识别符号：发型、衣服颜色、体态" value={card.signature} onChange={(e) => void patchProject((next) => {
            const found = next.pipeline.characters.characters?.find((item) => item.id === card.id);
            if (found) found.signature = e.target.value;
          })} />
          <button
            type="button"
            className="mj-cta mt-3"
            onClick={() => void generateStill({
              prompt: `${card.name}，${card.signature || card.look || "定妆"}`,
              refs: card.lookMediaId ? [card.lookMediaId] : [],
              characterId: card.id,
            })}
          >
            生成定妆
          </button>
        </div>
      ))}
    </div>
  );
}
