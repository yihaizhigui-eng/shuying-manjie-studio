"use client";

import { useMemo, useState } from "react";
import { generateShot } from "@/lib/generation/jobs";
import { lastMediaOfKind, mediaOfKind } from "@/lib/project/types";
import { useProjectStore } from "@/lib/project/project-store";
import { useUiStore } from "@/lib/ui/ui-store";
import { ModelSelect } from "./ModelSelect";

export function ShotStage() {
  const [prompt, setPrompt] = useState("");
  const project = useProjectStore((s) => s.project);
  const busy = useUiStore((s) => s.busy);
  const lastImage = lastMediaOfKind(project, "image");
  const videos = useMemo(() => mediaOfKind(project, "video"), [project]);
  return (
    <div className="mt-5 space-y-3">
      <ModelSelect kind="video" />
      <textarea className="mj-textarea" placeholder="提示词，或一张图，或两者。" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      <p className="text-[13px] text-white/60">{lastImage ? "将用最近一张图作为首帧。" : "没有关键帧，将走文生视频。"}</p>
      <button type="button" className={`mj-cta ${busy === "video" ? "mj-ring" : ""}`} disabled={busy === "video"} onClick={() => void generateShot({ prompt, firstFrameMediaId: lastImage?.id, duration: 5 })}>
        生成这一镜
      </button>
      {videos.map((item) => (
        <video key={item.id} src={item.dataUri || item.path} controls className="w-full rounded-[10px] border border-white/8" />
      ))}
    </div>
  );
}
