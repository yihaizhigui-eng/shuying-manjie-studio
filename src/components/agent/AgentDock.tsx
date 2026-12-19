"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ArrowUp, Clock3, FilePlus, History, Plus, Sparkles, SquareSlash, X } from "lucide-react";
import { GlassTooltip } from "@/components/ui/GlassTooltip";
import { Select } from "@/components/ui/Select";
import { deleteConversation, importSkill, sendAgent, startNewConversation, switchConversation, toggleSkill } from "@/lib/agent/run-turn";
import { fadeUpStyle } from "@/lib/motion";
import { currentConversation } from "@/lib/project/types";
import { useProjectStore } from "@/lib/project/project-store";
import { useSessionStore } from "@/lib/session/session-store";
import { useUiStore } from "@/lib/ui/ui-store";
import { publicSkillName } from "@/lib/skills/types";
import { displayModelName } from "@/lib/providers/types";

const SUGGESTS = [
  ["帮我写一句话核和一段梗概", "先把体量定下来", "从这个点子往人物走"],
  ["给主角写一张能拍的定妆卡", "把识别符号写清楚", "谁想要什么，缺陷是什么"],
  ["把这一场拆成可拍的分镜", "只写摄影机看得到的东西", "标秒数和运镜"],
];

export function AgentDock() {
  const agentOpen = useUiStore((s) => s.agentOpen);
  const setAgentOpen = useUiStore((s) => s.setAgentOpen);
  const historyOpen = useUiStore((s) => s.agentHistoryOpen);
  const setHistoryOpen = useUiStore((s) => s.setAgentHistoryOpen);
  const busy = useUiStore((s) => s.busy);
  const project = useProjectStore((s) => s.project);
  const skills = useSessionStore((s) => s.skills);
  const llmModelId = useSessionStore((s) => s.llmModelId);
  const models = useSessionStore((s) => s.models);
  const setDefaultModel = useSessionStore((s) => s.setDefaultModel);
  const [draft, setDraft] = useState("");
  const [skillsOpen, setSkillsOpen] = useState(false);
  const [slash, setSlash] = useState("");
  const [batch, setBatch] = useState(0);
  const [pendingMedia, setPendingMedia] = useState<Array<{ id: string; url: string }>>([]);
  const fileRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const conversation = project ? currentConversation(project) : null;
  const enabled = new Set(conversation?.enabledSkillIds || []);
  const messages = conversation?.messages || [];
  const nickname = "创作者";
  const suggests = SUGGESTS[batch % SUGGESTS.length];
  const llmOptions = useMemo(() => {
    const list = models
      .filter((model) => model.kind === "llm" && model.enabled)
      .map((model) => ({ value: model.id, label: displayModelName(model) }));
    if (llmModelId && !list.some((item) => item.value === llmModelId)) {
      list.unshift({ value: llmModelId, label: llmModelId });
    }
    return list;
  }, [models, llmModelId]);
  const slashSkills = useMemo(() => {
    if (!slash) return [];
    const q = slash.toLowerCase();
    return skills.filter((skill) => publicSkillName(skill).toLowerCase().includes(q) || skill.id.includes(q)).slice(0, 6);
  }, [skills, slash]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, busy]);

  async function onPickFiles(files: FileList | null) {
    if (!files?.length) return;
    const projectState = useProjectStore.getState();
    if (!projectState.project) return;
    const picked = Array.from(files).filter((file) => file.type.startsWith("image/")).slice(0, 4);
    const dataUris = await Promise.all(picked.map(readDataUri));
    const added: Array<{ id: string; url: string }> = picked.map((file, index) => ({
      id: crypto.randomUUID(),
      url: dataUris[index],
    }));
    await projectState.patchProject((next) => {
      picked.forEach((file, index) => {
        next.media.push({
          id: added[index].id,
          kind: "image",
          name: file.name,
          mimeType: file.type || "image/png",
          createdAt: new Date().toISOString(),
          source: "upload",
          dataUri: dataUris[index],
        });
      });
    });
    setPendingMedia((current) => [...current, ...added].slice(0, 4));
  }

  async function submit() {
    const text = draft.trim();
    const mediaIds = pendingMedia.map((item) => item.id);
    if (!text && !mediaIds.length) return;
    setDraft("");
    setPendingMedia([]);
    setSkillsOpen(false);
    await sendAgent(text, mediaIds);
  }

  return (
    <>
      <aside
        className={`relative flex h-full shrink-0 flex-col overflow-hidden bg-black/25 transition-[width,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${agentOpen ? "border-l border-white/5" : "border-l-0"}`}
        style={{ width: agentOpen ? 400 : 0, opacity: agentOpen ? 1 : 0 }}
        aria-hidden={!agentOpen}
      >
        <div className="flex h-full w-[400px] flex-col">
          <header className="flex items-center justify-between px-4 py-3">
            <div className="min-w-0">
              <div className="truncate text-[15px] text-white">{conversation?.title || "新对话"}</div>
              {conversation?.enabledSkillIds.length ? (
                <div className="mt-1 flex flex-wrap gap-1">
                  {conversation.enabledSkillIds.map((id) => {
                    const skill = skills.find((item) => item.id === id);
                    return <span key={id} className="mj-chip">{skill ? publicSkillName(skill) : id}</span>;
                  })}
                </div>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              <IconTip label="新建对话" onClick={() => void startNewConversation()}>
                <Plus size={15} />
              </IconTip>
              <IconTip label="历史对话" onClick={() => setHistoryOpen(!historyOpen)}>
                <Clock3 size={15} />
              </IconTip>
              <IconTip label="关闭" onClick={() => setAgentOpen(false)}>
                <X size={15} />
              </IconTip>
            </div>
          </header>
          <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">
            {!messages.length ? (
              <div className="pt-6" style={fadeUpStyle(40)}>
                <div className="text-center text-[22px] font-medium leading-8 text-white/90">
                  Hi {nickname}！
                  <div className="mt-1 text-[16px] font-normal text-white/70">想和我一起创作点什么？</div>
                </div>
                <div className="mt-6 space-y-2">
                  {suggests.map((item, index) => (
                    <button
                      key={item}
                      type="button"
                      className="w-full rounded-[14px] border border-white/8 bg-white/5 px-3 py-3 text-left text-[13px] leading-5 text-white/80 transition-[border-color,background,transform] duration-200 hover:-translate-y-0.5 hover:border-white/18 hover:bg-white/8"
                      style={fadeUpStyle(80 + index * 50)}
                      onClick={() => setDraft(item)}
                    >
                      {item}
                    </button>
                  ))}
                  <button type="button" className="ml-auto flex items-center gap-1 text-[12px] text-white/40 hover:text-white" onClick={() => setBatch((n) => n + 1)}>
                    换一批
                  </button>
                </div>
              </div>
            ) : (
              messages.map((msg, index) => (
                <div key={msg.id} className={msg.role === "user" ? "text-white" : "text-white/80"} style={fadeUpStyle(Math.min(index, 6) * 30)}>
                  <div className="text-[11px] text-white/40">{msg.role === "user" ? "你" : "漫界助理"}</div>
                  {msg.mediaIds?.length ? (
                    <div className="mt-1 flex gap-1">
                      {msg.mediaIds.map((id) => {
                        const media = project?.media.find((item) => item.id === id);
                        return media?.dataUri ? <img key={id} src={media.dataUri} alt="" className="h-12 w-12 rounded-[8px] object-cover" /> : null;
                      })}
                    </div>
                  ) : null}
                  <div className="mt-1 whitespace-pre-wrap text-[14px] leading-[25px]">{msg.content}</div>
                </div>
              ))
            )}
            {busy === "agent" ? <div className="h-2 w-2 rounded-full bg-[#24FFE9]" style={{ animation: "mj-pulse-ring 1.2s ease-in-out infinite" }} /> : null}
          </div>
          {historyOpen ? (
            <div className="absolute inset-x-0 top-[52px] bottom-[148px] z-10 overflow-y-auto border-y border-white/5 bg-[#0C0C0D]/95 px-3 py-3 backdrop-blur-xl" style={{ animation: "mj-slide-right 300ms cubic-bezier(0.22,1,0.36,1) both" }}>
              <div className="mb-2 flex items-center gap-2 text-[12px] text-white/40">
                <History size={12} />
                历史对话
              </div>
              {(project?.agent.conversations || []).map((item) => (
                <div key={item.id} className="mb-1 flex items-center gap-1">
                  <button
                    type="button"
                    className="mj-rail-item flex-1"
                    data-active={item.id === conversation?.id}
                    onClick={() => { void switchConversation(item.id); setHistoryOpen(false); }}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-[13px]">{item.title}</span>
                      <span className="block text-[11px] text-white/35">{item.messages.length} 条</span>
                    </span>
                  </button>
                  <button type="button" className="px-2 text-[11px] text-white/30 hover:text-[#FF5C67]" onClick={() => void deleteConversation(item.id)}>删</button>
                </div>
              ))}
            </div>
          ) : null}
          <form
            className="mj-glass relative m-3 rounded-[24px] p-2"
            onSubmit={(event) => {
              event.preventDefault();
              void submit();
            }}
          >
            {pendingMedia.length ? (
              <div className="mb-1 flex gap-1 px-2 pt-1">
                {pendingMedia.map((item) => (
                  <span key={item.id} className="relative">
                    <img src={item.url} alt="" className="h-10 w-10 rounded-[8px] object-cover" />
                    <button type="button" className="absolute -right-1 -top-1 grid size-4 place-items-center rounded-full bg-black/70 text-[10px]" onClick={() => setPendingMedia((current) => current.filter((entry) => entry.id !== item.id))}>
                      ×
                    </button>
                  </span>
                ))}
                <span className="self-center text-[11px] text-white/35">模型会看见这些图，额度按视觉计</span>
              </div>
            ) : null}
            <textarea
              value={draft}
              onChange={(e) => {
                const value = e.target.value;
                setDraft(value);
                const match = value.match(/(?:^|\s)\/([^\s]*)$/);
                setSlash(match ? match[1] : "");
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void submit();
                }
              }}
              placeholder="描述你的想法，输入 / 使用 Skill"
              className="h-16 w-full resize-none bg-transparent px-2 py-1 text-[14px] leading-[25px] text-white outline-none placeholder:text-white/40"
            />
            {slashSkills.length ? (
              <div className="absolute bottom-[72px] left-2 right-2 z-20 rounded-[14px] border border-white/10 bg-[#141415]/95 p-1 backdrop-blur-xl">
                {slashSkills.map((skill) => (
                  <button
                    key={skill.id}
                    type="button"
                    className="mj-rail-item"
                    onClick={() => {
                      void toggleSkill(skill.id);
                      setDraft((value) => value.replace(/(?:^|\s)\/[^\s]*$/, " ").trimStart());
                      setSlash("");
                    }}
                  >
                    {publicSkillName(skill)}
                  </button>
                ))}
              </div>
            ) : null}
            {skillsOpen ? (
              <div className="absolute bottom-[72px] left-2 z-20 w-[280px] rounded-[16px] border border-white/10 bg-[#141415]/95 p-3 backdrop-blur-xl" style={{ animation: "mj-slide-up 300ms cubic-bezier(0.22,1,0.36,1) both" }}>
                <p className="mb-2 text-[11px] text-white/40">最多启用 3 份。自定义 Skill 请只导入你信任的文档。</p>
                <div className="max-h-[220px] space-y-1 overflow-y-auto">
                  {skills.map((skill) => (
                    <button
                      key={skill.id}
                      type="button"
                      className="mj-rail-item"
                      data-active={enabled.has(skill.id)}
                      onClick={() => void toggleSkill(skill.id)}
                    >
                      <span>
                        <span className="block text-[13px]">{publicSkillName(skill)}</span>
                        <span className="block text-[11px] text-white/40">{skill.description}</span>
                      </span>
                    </button>
                  ))}
                </div>
                <button type="button" className="mj-ghost mt-2 h-8 w-full text-[12px]" onClick={() => void importSkill()}>导入 Skill</button>
              </div>
            ) : null}
            <div className="flex items-center gap-1 px-1">
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" onChange={(e) => void onPickFiles(e.target.files)} />
              <IconTip label="添加文件" onClick={() => fileRef.current?.click()}>
                <FilePlus size={15} />
              </IconTip>
              <IconTip label="选择 Skill" onClick={() => setSkillsOpen((v) => !v)}>
                <SquareSlash size={15} />
              </IconTip>
              <div className="min-w-0 flex-1" />
              <Select
                size="sm"
                className="w-[132px] max-w-[132px] shrink-0"
                value={llmModelId}
                options={llmOptions}
                placeholder="选择文本模型"
                onChange={(id) => void setDefaultModel("llm", id)}
              />
              <button type="submit" className="mj-send ml-1 shrink-0" disabled={busy === "agent"}>
                <ArrowUp size={14} />
              </button>
            </div>
          </form>
        </div>
      </aside>
      {!agentOpen ? (
        <div className="absolute right-5 bottom-5 z-20" style={{ animation: "mj-fab-in 300ms cubic-bezier(0.22,1,0.36,1) both" }}>
          <GlassTooltip label="漫界助理" hint="展开对话" side="left">
            <button
              type="button"
              aria-label="漫界助理"
              onClick={() => setAgentOpen(true)}
              className="grid size-10 place-items-center rounded-full border border-white/5 bg-[rgba(38,38,39,0.65)] shadow-[0_4px_12px_rgba(0,0,0,0.10)] backdrop-blur-[20px] transition-[transform,border-color,box-shadow] duration-200 hover:border-white/20 hover:shadow-[0_8px_24px_rgba(0,0,0,0.28)] active:scale-[0.94]"
            >
              <Sparkles size={16} />
            </button>
          </GlassTooltip>
        </div>
      ) : null}
    </>
  );
}

function IconTip({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <GlassTooltip label={label} side="left">
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className="grid size-8 place-items-center rounded-full text-white/60 transition-[background,color,transform] duration-200 hover:bg-white/8 hover:text-white active:scale-95"
      >
        {children}
      </button>
    </GlassTooltip>
  );
}

function readDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}
