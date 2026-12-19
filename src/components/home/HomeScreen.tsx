"use client";

import { useState } from "react";
import { HeroVideo } from "@/components/ui/HeroVideo";
import { ModeCard } from "@/components/ui/ModeCard";
import { ModePickDialog } from "@/components/ui/ModePickDialog";
import { BlankWorkCard, WorkCard } from "@/components/ui/WorkCard";
import { fadeUpStyle } from "@/lib/motion";
import { useProjectStore } from "@/lib/project/project-store";
import type { WorkMode } from "@/lib/project/types";
import { useUiStore } from "@/lib/ui/ui-store";

export function HomeScreen() {
  const enterDraft = useProjectStore((s) => s.enterDraft);
  const openWork = useProjectStore((s) => s.openWork);
  const works = useProjectStore((s) => s.works);
  const deleteWork = useProjectStore((s) => s.deleteWork);
  const renameWork = useProjectStore((s) => s.renameWork);
  const askConfirm = useUiStore((s) => s.askConfirm);
  const clearConfirm = useUiStore((s) => s.clearConfirm);
  const [picking, setPicking] = useState(false);

  function start(mode: WorkMode) {
    setPicking(false);
    enterDraft(mode);
  }

  return (
    <div className="relative flex h-full min-h-0 flex-col overflow-hidden">
      <HeroVideo overlay="home" />
      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div className="flex shrink-0 justify-end px-8 pt-4">
          <div className="flex items-center gap-3" style={fadeUpStyle(0)}>
            <button type="button" className="mj-ghost h-9" onClick={() => useUiStore.getState().setRoute("settings")}>
              配置模型服务
            </button>
          </div>
        </div>
        <div className="mx-auto flex min-h-0 w-full max-w-[860px] flex-1 flex-col items-center justify-center px-8 py-4">
          <h1 className="mb-6 text-center text-[32px] font-medium leading-[40px] text-white/80" style={fadeUpStyle(40)}>
            这一次，用哪种方式讲？
          </h1>
          <div className="grid h-[min(240px,36vh)] w-full grid-cols-1 gap-4 md:grid-cols-2">
            <ModeCard
              title="线性工坊"
              description="左侧一排工具，中间工作台。写故事、出图、出视频都可以单独用。"
              visual="workshop"
              delayMs={80}
              onClick={() => start("workshop")}
            />
            <ModeCard
              title="无限画布"
              description="在画布上铺节点、连线当参考，选中即可生成。"
              visual="canvas"
              delayMs={140}
              onClick={() => start("canvas")}
            />
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[960px] shrink-0 px-8 pb-6">
          <h2 className="text-[16px] font-normal text-white/80" style={fadeUpStyle(180)}>最近作品</h2>
          <div className="mt-3 grid grid-cols-4 gap-4">
            <BlankWorkCard onClick={() => setPicking(true)} />
            {works.slice(0, 3).map((work) => (
              <WorkCard
                key={work.id}
                work={work}
                onOpen={() => void openWork(work.id)}
                onRename={(title) => void renameWork(work.id, title)}
                onDelete={() => askConfirm({
                  title: "删除作品？",
                  body: "删除后无法找回，请先确认已备份需要的内容。",
                  confirmLabel: "删除",
                  onConfirm: () => {
                    clearConfirm();
                    void deleteWork(work.id);
                  },
                })}
              />
            ))}
          </div>
        </div>
      </div>
      <ModePickDialog open={picking} onClose={() => setPicking(false)} onPick={start} />
    </div>
  );
}
