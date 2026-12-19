"use client";

import { ArrowUp, AtSign, ImagePlus, Library } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Select } from "@/components/ui/Select";
import { SpecPanel, type SpecValue } from "@/components/ui/SpecPanel";
import { generateNode } from "@/lib/generation/jobs";
import { aspectsFor, claritiesFor } from "@/lib/generation/spec";
import { assetDisplayUrl, useLibraryStore } from "@/lib/library/library-store";
import { displayModelName, enabledModels, type ImageClarity, type VideoResolution } from "@/lib/providers/types";
import { useProjectStore } from "@/lib/project/project-store";
import type { CanvasNodeData } from "@/lib/project/types";
import { useSessionStore } from "@/lib/session/session-store";
import { useUiStore } from "@/lib/ui/ui-store";

export function NodeGenerateCabin() {
  const selectedNodeId = useUiStore((s) => s.selectedNodeId);
  const project = useProjectStore((s) => s.project);
  const patchProject = useProjectStore((s) => s.patchProject);
  const importMedia = useProjectStore((s) => s.importMedia);
  const models = useSessionStore((s) => s.models);
  const imageModelId = useSessionStore((s) => s.imageModelId);
  const videoModelId = useSessionStore((s) => s.videoModelId);
  const busy = useUiStore((s) => s.busy);
  const subjects = useLibraryStore((s) => s.subjects);
  const assets = useLibraryStore((s) => s.assets);
  const node = project?.graph.nodes.find((item) => item.id === selectedNodeId);
  const [prompt, setPrompt] = useState("");
  const [mentionOpen, setMentionOpen] = useState(false);
  const [assetOpen, setAssetOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setPrompt(node?.data.prompt || "");
  }, [node?.id, node?.data.prompt]);

  const kind = node?.type === "shot" ? "video" : node?.type === "still" ? "image" : null;
  const currentModelId = node?.data.modelId || (kind === "video" ? videoModelId : imageModelId) || "";
  const currentModel = models.find((item) => item.id === currentModelId);
  const options = !kind ? [] : (() => {
    const list = enabledModels(models, kind).map((model) => ({ value: model.id, label: displayModelName(model) }));
    if (currentModelId && !list.some((item) => item.value === currentModelId)) {
      list.unshift({ value: currentModelId, label: currentModelId });
    }
    return list;
  })();

  if (!node || !project) return null;
  const selected = node;
  const generative = selected.type === "still" || selected.type === "shot";
  const spec: SpecValue = {
    follow: !selected.data.aspectRatio,
    aspect: selected.data.aspectRatio || project.aspectRatio,
    clarity: kind === "image" ? ((selected.data.resolution as ImageClarity) || "1k") : undefined,
    resolution: kind === "video" ? ((selected.data.resolution as VideoResolution) || "720p") : undefined,
    duration: selected.data.duration || 5,
    count: selected.data.count || 1,
  };

  function patchNode(recipe: (data: CanvasNodeData) => void) {
    void patchProject((next) => {
      const found = next.graph.nodes.find((item) => item.id === selected.id);
      if (found) recipe(found.data);
    });
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-24 z-20 flex justify-center px-6">
      <div ref={root} className="mj-glass pointer-events-auto w-full max-w-[760px] rounded-[24px] p-3" style={{ animation: "mj-fade-up 300ms cubic-bezier(0.22, 1, 0.36, 1) both" }}>
        <div className="flex items-center justify-between gap-3 px-2 text-[12px] text-white/60">
          <span>{selected.data.label || selected.type}</span>
          {kind ? (
            <Select
              size="sm"
              className="max-w-[200px]"
              value={currentModelId}
              options={options}
              placeholder="选择模型"
              onChange={(id) => patchNode((data) => { data.modelId = id; })}
            />
          ) : null}
        </div>
        {generative ? (
          <div className="mt-2 flex gap-2 px-2">
            <Mini icon={<ImagePlus size={14} />} label="上传" onClick={() => void importMedia()} />
            <Mini icon={<Library size={14} />} label="选择" onClick={() => setAssetOpen((v) => !v)} />
            {(selected.data.referenceMediaIds || []).map((id) => {
              const media = project.media.find((item) => item.id === id);
              return media?.dataUri ? <img key={id} src={media.dataUri} alt="" className="h-9 w-9 rounded-[8px] object-cover" /> : null;
            })}
          </div>
        ) : null}
        {(selected.data.subjectIds || []).length ? (
          <div className="mt-2 flex flex-wrap gap-1 px-2">
            {selected.data.subjectIds!.map((id) => {
              const subject = subjects.find((item) => item.id === id);
              return (
                <button
                  key={id}
                  type="button"
                  className="mj-chip"
                  onClick={() => patchNode((data) => { data.subjectIds = (data.subjectIds || []).filter((item) => item !== id); })}
                >
                  @{subject?.name || id}
                </button>
              );
            })}
          </div>
        ) : null}
        <div className="relative mt-2">
          <textarea
            className="h-[72px] w-full resize-none bg-transparent px-2 text-[14px] leading-[25px] text-white/80 outline-none placeholder:text-white/40"
            value={prompt}
            placeholder={generative ? "描述画面，或 @ 添加主体" : "提示词"}
            onChange={(e) => setPrompt(e.target.value)}
            onBlur={() => patchNode((data) => { data.prompt = prompt; })}
          />
        </div>
        {generative ? (
          <div className="mt-1 flex items-center gap-1 px-1">
            <SpecPanel
              kind={kind!}
              format={currentModel?.apiFormat}
              value={spec}
              aspects={aspectsFor(currentModel?.apiFormat, kind!)}
              clarities={kind === "image" ? claritiesFor(currentModel?.apiFormat) : undefined}
              resolutions={kind === "video" ? ["720p", "1080p"] : undefined}
              onChange={(next) => patchNode((data) => {
                data.aspectRatio = next.follow ? undefined : next.aspect;
                data.resolution = kind === "image" ? next.clarity : next.resolution;
                data.duration = next.duration;
                data.count = next.count;
              })}
            />
            <button type="button" className="grid size-8 place-items-center rounded-full text-white/60 hover:text-white" onClick={() => setMentionOpen((v) => !v)} aria-label="添加主体">
              <AtSign size={14} />
            </button>
            <div className="flex-1" />
            <button
              type="button"
              disabled={busy === "image" || busy === "video"}
              className="mj-send"
              onClick={() => {
                void patchProject((next) => {
                  const found = next.graph.nodes.find((item) => item.id === selected.id);
                  if (found) found.data.prompt = prompt;
                }).then(() => generateNode(selected.id));
              }}
            >
              <ArrowUp size={14} />
            </button>
          </div>
        ) : null}
        {mentionOpen ? (
          <div className="mj-menu mt-2 max-h-48 overflow-y-auto">
            {subjects.length ? subjects.map((subject) => (
              <button
                key={subject.id}
                type="button"
                onClick={() => {
                  patchNode((data) => {
                    data.subjectIds = [...new Set([...(data.subjectIds || []), subject.id])];
                    if (!data.prompt?.includes(`@${subject.name}`)) data.prompt = `${data.prompt || ""} @${subject.name}`.trim();
                  });
                  setPrompt((value) => value.includes(`@${subject.name}`) ? value : `${value} @${subject.name}`.trim());
                  setMentionOpen(false);
                }}
              >
                @{subject.name}
                <span className="ml-auto text-[11px] text-white/35">{subject.lookPrompt.slice(0, 18)}</span>
              </button>
            )) : <div className="px-2 py-2 text-[12px] text-white/40">还没有主体。去主体库建一个，或从本作品角色收入。</div>}
          </div>
        ) : null}
        {assetOpen ? (
          <div className="mj-menu mt-2 grid max-h-48 grid-cols-4 gap-2 overflow-y-auto">
            {assets.filter((item) => item.kind === "image").map((asset) => {
              const url = assetDisplayUrl(asset);
              return (
                <button
                  key={asset.id}
                  type="button"
                  className="overflow-hidden rounded-[8px]"
                  onClick={() => {
                    const mediaId = `lib-${asset.id}`;
                    void patchProject((next) => {
                      if (!next.media.some((item) => item.id === mediaId)) {
                        next.media.push({
                          id: mediaId,
                          kind: "image",
                          name: asset.fileName || asset.name,
                          mimeType: asset.mimeType,
                          createdAt: new Date().toISOString(),
                          source: "upload",
                          dataUri: asset.dataUri,
                          path: asset.path || url,
                        });
                      }
                      const found = next.graph.nodes.find((item) => item.id === selected.id);
                      if (!found) return;
                      if (found.type === "shot" && !found.data.firstFrameMediaId) found.data.firstFrameMediaId = mediaId;
                      else found.data.referenceMediaIds = [...new Set([...(found.data.referenceMediaIds || []), mediaId])];
                    });
                    setAssetOpen(false);
                  }}
                >
                  {url ? <img src={url} alt="" className="aspect-square w-full object-cover" /> : null}
                </button>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Mini({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button type="button" className="flex h-9 flex-col items-center justify-center rounded-[10px] border border-white/10 bg-white/5 px-2 text-[10px] text-white/60 hover:text-white" onClick={onClick}>
      {icon}
      {label}
    </button>
  );
}
