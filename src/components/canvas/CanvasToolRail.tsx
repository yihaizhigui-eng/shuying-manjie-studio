"use client";

import { FileText, Film, Folder, Image as ImageIcon, Layers, LayoutGrid, Pencil, Upload, UserRound } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { layoutToCanvas } from "@/lib/generation/jobs";
import { useProjectStore } from "@/lib/project/project-store";
import type { CanvasNodeType } from "@/lib/project/types";
import { useUiStore } from "@/lib/ui/ui-store";

const NODES: Array<{ type: CanvasNodeType; label: string; hint: string; icon: typeof FileText }> = [
  { type: "prompt", label: "提示词", hint: "放一句可生成的描述", icon: FileText },
  { type: "material", label: "素材", hint: "导入参考图或视频", icon: Layers },
  { type: "storyboard", label: "分镜", hint: "一格画面与运镜", icon: Pencil },
  { type: "still", label: "画面", hint: "生成一张图", icon: ImageIcon },
  { type: "shot", label: "镜头", hint: "生成一段视频", icon: Film },
];

export function CanvasToolRail({ onAdd }: { onAdd: (type: CanvasNodeType) => void }) {
  const importMedia = useProjectStore((s) => s.importMedia);
  const setLibraryDrawer = useUiStore((s) => s.setLibraryDrawer);
  const drawer = useUiStore((s) => s.libraryDrawer);
  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      <div className="pointer-events-auto absolute left-5 top-5">
        <div className="mj-tool-rail">
          {NODES.map((item) => {
            const Icon = item.icon;
            return (
              <IconButton key={item.type} label={item.label} hint={item.hint} onClick={() => onAdd(item.type)}>
                <Icon size={16} strokeWidth={1.6} />
              </IconButton>
            );
          })}
          <IconButton label="导入" hint="从这台电脑选素材" onClick={() => void importMedia()}>
            <Upload size={16} strokeWidth={1.6} />
          </IconButton>
          <IconButton label="铺分镜" hint="把工坊分镜摆到画布" onClick={() => void layoutToCanvas(false)}>
            <LayoutGrid size={16} strokeWidth={1.6} />
          </IconButton>
        </div>
        <div className="mj-tool-rail mt-3">
          <IconButton label="资产库" hint="拖素材进画布" active={drawer === "assets"} onClick={() => setLibraryDrawer(drawer === "assets" ? null : "assets")}>
            <Folder size={16} strokeWidth={1.6} />
          </IconButton>
          <IconButton label="主体库" hint="把主体 @ 进提示词" active={drawer === "subjects"} onClick={() => setLibraryDrawer(drawer === "subjects" ? null : "subjects")}>
            <UserRound size={16} strokeWidth={1.6} />
          </IconButton>
        </div>
      </div>
    </div>
  );
}
