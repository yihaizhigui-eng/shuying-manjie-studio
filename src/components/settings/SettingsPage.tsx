"use client";

import { useState, type FormEvent } from "react";
import { KIND_FORMATS, type ApiFormat } from "@/lib/providers/types";
import { blankSettings, kinds, useSessionStore } from "@/lib/session/session-store";
import { useUiStore } from "@/lib/ui/ui-store";

const titles = { llm: "文本", image: "图像", video: "视频" };
const protocols: Record<ApiFormat, string> = {
  openaiChat: "OpenAI Chat Completions", openaiResponses: "OpenAI Responses",
  googleGemini: "Gemini", openaiImage: "OpenAI Images", googleGeminiImage: "Gemini Image",
  xaiImage: "xAI Image", byteDanceVideo: "火山方舟视频", xaiVideo: "xAI Video",
};
const inputStyle = "mt-2 block w-full rounded-xl border border-white/15 bg-[#17171b] px-4 py-3 text-sm text-white focus:border-violet-400 focus:outline-none";

export function SettingsPage() {
  const settings = useSessionStore((s) => s.settings);
  const key = useSessionStore((s) => s.apiKey);
  const save = useSessionStore((s) => s.saveProvider);
  const [draft, setDraft] = useState(settings);
  const [secret, setSecret] = useState(key);
  const [notice, setNotice] = useState("");
  const setRoute = useUiStore((s) => s.setRoute);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      if (!draft.baseUrl.trim()) throw new Error("请填写服务地址。要取消当前服务，请点清除配置。");
      await save(draft, secret);
      setNotice("已保存到本机。密钥只在当前窗口有效。");
    } catch (error) { setNotice(error instanceof Error ? error.message : "保存失败"); }
  }
  async function clear() {
    await save(blankSettings, "");
    setDraft(blankSettings);
    setSecret("");
    setNotice("已清空服务配置。工程和素材仍保留在本机。");
  }
  return <div className="h-full overflow-auto px-8 py-10">
    <form onSubmit={submit} autoComplete="off" className="mx-auto max-w-3xl space-y-6 text-sm text-white/80">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-medium text-white">模型服务</h1>
        <button type="button" onClick={() => setRoute("home")} className="mj-ghost">返回首页</button>
      </div>
      <p className="leading-6 text-white/60">工程可以离线编辑。运行生成时，提示词和选中的素材将发送到你指定的服务。请先确认服务可信。</p>
      <label className="block">服务地址
        <input className={inputStyle} type="url" name="baseUrl" placeholder="https://example.com/v1"
          value={draft.baseUrl} onChange={(e) => {
            setDraft({ ...draft, baseUrl: e.target.value }); setSecret(""); setNotice("");
          }} />
      </label>
      <label className="block">API 密钥
        <input name="apiKey" type="password" autoComplete="new-password" className={inputStyle}
          placeholder="仅当前窗口使用，免密服务可留空" value={secret} onChange={(e) => setSecret(e.target.value)} />
      </label>
      <p className="text-white/55">按需填写模型标识，多个模型用逗号隔开。浏览器直连需要服务端允许跨域，也可用桌面版。</p>
      {kinds.map((kind) => {
        const row = draft.models[kind];
        const update = (changes: Partial<typeof row>) => setDraft({ ...draft,
          models: { ...draft.models, [kind]: { ...row, ...changes } } });
        return <div key={kind} className="grid grid-cols-1 gap-4 sm:grid-cols-[235px_1fr]">
          <label>{titles[kind]}协议
            <select className={inputStyle} name={kind + "Format"} value={row.format}
              onChange={(e) => update({ format: e.target.value as ApiFormat })}>
              {KIND_FORMATS[kind].map((format) => <option key={format} value={format}>{protocols[format]}</option>)}
            </select>
          </label>
          <label>{titles[kind]}模型
            <input className={inputStyle} name={kind + "Models"} value={row.ids} placeholder="请输入服务商提供的模型标识"
              onChange={(e) => update({ ids: e.target.value })} />
          </label>
        </div>;
      })}
      <div className="flex flex-wrap items-center gap-5">
        <button type="submit" className="rounded-full bg-white px-6 py-3 font-medium text-black">保存设置</button>
        <button type="button" className="mj-ghost" onClick={clear}>清除配置</button>
        <span role="status" className="text-violet-200">{notice}</span>
      </div>
    </form>
  </div>;
}
