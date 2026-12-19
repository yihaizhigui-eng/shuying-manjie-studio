"use client";

import { useMemo, useState } from "react";
import { generateStill } from "@/lib/generation/jobs";
import { mediaOfKind } from "@/lib/project/types";
import { useProjectStore } from "@/lib/project/project-store";
import { useUiStore } from "@/lib/ui/ui-store";
import { ModelSelect } from "./ModelSelect";

export function StillStage() {
  const [prompt, setPrompt] = useState("");
  const busy = useUiStore((s) => s.busy);
  const media = useProjectStore((s) => s.project?.media);
  const images = useMemo(() => mediaOfKind(media, "image"), [media]);
  const selectedRefs = useMemo(() => images.slice(-3).map((item) => item.id), [images]);
  return (
    <div className="mt-5 space-y-3">
      <ModelSelect kind="image" />
      <textarea className="mj-textarea" placeholder="提示词。也可以只带一张参考图。" value={prompt} onChange={(e) => setPrompt(e.target.value)} />
      <button type="button" className={`mj-cta ${busy === "image" ? "mj-ring" : ""}`} disabled={busy === "image"} onClick={() => void generateStill({ prompt, refs: selectedRefs })}>
        生成画面
      </button>
      <div className="grid grid-cols-2 gap-3">
        {images.map((item) => (
          <div key={item.id} className="overflow-hidden rounded-[10px] border border-white/8 transition-[border-color,transform] duration-300 hover:border-white/18 hover:-translate-y-1">
            {item.dataUri ? <img src={item.dataUri} alt="" className="aspect-video w-full object-cover" /> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
