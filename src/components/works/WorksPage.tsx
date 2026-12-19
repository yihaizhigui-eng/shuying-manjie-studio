"use client";

import { useMemo, useState } from "react";
import { ModePickDialog } from "@/components/ui/ModePickDialog";
import { BlankWorkCard, WorkCard } from "@/components/ui/WorkCard";
import { useProjectStore } from "@/lib/project/project-store";
import type { WorkMode } from "@/lib/project/types";
import { useUiStore } from "@/lib/ui/ui-store";

export function WorksPage() {
  const works = useProjectStore((s) => s.works);
  const openWork = useProjectStore((s) => s.openWork);
  const enterDraft = useProjectStore((s) => s.enterDraft);
  const renameWork = useProjectStore((s) => s.renameWork);
  const deleteWork = useProjectStore((s) => s.deleteWork);
  const askConfirm = useUiStore((s) => s.askConfirm);
  const clearConfirm = useUiStore((s) => s.clearConfirm);
  const [query, setQuery] = useState("");
  const [picking, setPicking] = useState(false);
  const filtered = useMemo(
    () => works.filter((work) => !query || work.title.includes(query)),
    [works, query],
  );

  function start(mode: WorkMode) {
    setPicking(false);
    enterDraft(mode);
  }

  return (
    <div className="h-full overflow-y-auto px-10 py-10">
      <div className="flex items-end justify-between gap-4">
        <h1 className="text-[22px] font-medium">我的作品</h1>
        <input className="mj-input max-w-xs" placeholder="搜索标题" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        <BlankWorkCard onClick={() => setPicking(true)} />
        {filtered.map((work) => (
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
      <ModePickDialog open={picking} onClose={() => setPicking(false)} onPick={start} />
    </div>
  );
}
