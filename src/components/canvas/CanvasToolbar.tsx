"use client";

import { FileText, Film, Image as ImageIcon, Layers, Pencil, Upload } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { layoutToCanvas } from "@/lib/generation/jobs";
import { useProjectStore } from "@/lib/project/project-store";
import type { CanvasNodeType } from "@/lib/project/types";

const NODES: Array<{ type: CanvasNodeType; label: string; hint: string; icon: typeof FileText }> = [
  { type: "prompt", label: "提示词", hint: "放一句可生成的描述", icon: FileText },
  { type: "material", label: "素材", hint: "导入参考图或视频", icon: Layers },
  { type: "storyboard", label: "分镜", hint: "一格画面与运镜", icon: Pencil },
  { type: "still", label: "画面", hint: "生成一张图", icon: ImageIcon },
  { type: "shot", label: "镜头", hint: "生成一段视频", icon: Film },
];

export function CanvasToolbar({ onAdd }: { onAdd: (type: CanvasNodeType) => void }) {
  const importMedia = useProjectStore((s) => s.importMedia);
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="pointer-events-auto absolute left-6 top-6 flex flex-col gap-2">
        {NODES.map((item) => {
          const Icon = item.icon;
          return (
            <IconButton
              key={item.type}
              label={item.label}
              hint={item.hint}
              className="border border-white/10 bg-black/30"
              onClick={() => onAdd(item.type)}
            >
              <Icon size={16} strokeWidth={1.6} />
            </IconButton>
          );
        })}
        <IconButton label="导入" hint="从这台电脑选素材" className="border border-white/10 bg-black/30" onClick={() => void importMedia()}>
          <Upload size={16} strokeWidth={1.6} />
        </IconButton>
        <button
          type="button"
          className="mt-2 rounded-md px-1 py-1 text-[11px] text-white/60 transition-colors duration-200 hover:text-white"
          onClick={() => void layoutToCanvas(false)}
        >
          铺分镜
        </button>
      </div>
    </div>
  );
}
