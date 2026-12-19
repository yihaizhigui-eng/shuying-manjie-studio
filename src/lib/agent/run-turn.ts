"use client";

import { buildAgentSystemPrompt, executeAgentTool, toolDefinitionsForLlm } from "./tools.ts";
import { messageFromUnknown } from "../errors.ts";
import { generateLlm } from "../providers/index.ts";
import type { LlmMessage, MediaRef } from "../providers/types.ts";
import { generateNode, layoutToCanvas } from "../generation/jobs.ts";
import { conversationTitle, createConversation, currentConversation, migrateProject, type Project } from "../project/types.ts";
import { useProjectStore } from "../project/project-store.ts";
import { matchSkills } from "../skills/parse.ts";
import { useLibraryStore } from "../library/library-store.ts";
import { gatewayTransport, pickModel, useSessionStore } from "../session/session-store.ts";
import { useUiStore } from "../ui/ui-store.ts";

function mediaRefOf(project: Project, id?: string): MediaRef | undefined {
  if (!id) return undefined;
  const item = project.media.find((media) => media.id === id);
  if (!item) return undefined;
  return { mimeType: item.mimeType, dataUri: item.dataUri, url: item.path, fileName: item.name };
}

function pushAssistant(project: Project, content: string) {
  const conversation = currentConversation(project);
  conversation.messages.push({
    id: crypto.randomUUID(),
    role: "assistant",
    content,
    createdAt: new Date().toISOString(),
  });
  conversation.updatedAt = new Date().toISOString();
  conversation.title = conversationTitle(conversation.messages);
}

export async function sendAgent(text: string, mediaIds: string[] = []) {
  const trimmed = text.trim();
  if (!trimmed && !mediaIds.length) return;
  if (!useProjectStore.getState().project) {
    await useProjectStore.getState().createWork({ seed: trimmed, mode: "workshop" });
  }
  await useProjectStore.getState().patchProject((project) => {
    const conversation = currentConversation(project);
    conversation.messages.push({
      id: crypto.randomUUID(),
      role: "user",
      content: trimmed || "请看这些图。",
      createdAt: new Date().toISOString(),
      mediaIds: mediaIds.length ? mediaIds : undefined,
    });
    conversation.updatedAt = new Date().toISOString();
    conversation.title = conversationTitle(conversation.messages);
  });
  const skills = useSessionStore.getState().skills;
  const suggested = matchSkills(skills, trimmed, 3).map((item) => item.id);
  if (suggested.length) {
    await useProjectStore.getState().patchProject((project) => {
      const conversation = currentConversation(project);
      conversation.enabledSkillIds = [...new Set([...conversation.enabledSkillIds, ...suggested])].slice(0, 3);
    });
  }
  useUiStore.getState().setBusy("agent");
  try {
    await runAgentTurn();
  } catch (error) {
    await useProjectStore.getState().patchProject((project) => {
      pushAssistant(project, messageFromUnknown(error, "助理这一轮没有写完"));
    });
  } finally {
    useUiStore.getState().setBusy("");
  }
}

async function runAgentTurn() {
  const project = useProjectStore.getState().project;
  if (!project) return;
  migrateProject(project);
  const conversation = currentConversation(project);
  const { apiKey, skills, models } = useSessionStore.getState();
  const enabled = skills.filter((skill) => conversation.enabledSkillIds.includes(skill.id));
  const model = pickModel("llm");
  if (!model) {
    await useProjectStore.getState().patchProject((next) => {
      pushAssistant(next, "请先打开左下角的设置，填入服务地址和文本模型。未配置服务时，你仍可以手动编辑分镜。");
    });
    return;
  }

  const system = buildAgentSystemPrompt({ enabledSkills: enabled, project, hasKey: Boolean(apiKey) });
  const recent = conversation.messages.slice(-12);
  const history: LlmMessage[] = recent.map((msg, index) => {
    const lastUser = msg.role === "user" && index === recent.length - 1;
    return {
      role: msg.role === "system" ? "system" : msg.role,
      content: msg.content,
      images: lastUser ? (msg.mediaIds || []).map((id) => mediaRefOf(project, id)).filter(Boolean) as MediaRef[] : undefined,
    };
  });
  let assistantText = "";
  const result = await generateLlm(
    gatewayTransport,
    apiKey,
    model,
    {
      messages: [{ role: "system", content: system }, ...history],
      tools: toolDefinitionsForLlm(),
      stream: true,
    },
    (text) => {
      assistantText = text;
    },
  );
  assistantText = result.text || assistantText;

  if (result.toolCalls?.length) {
    let working = structuredClone(useProjectStore.getState().project!);
    const notes: string[] = [];
    for (const call of result.toolCalls) {
      const executed = await executeAgentTool(call.name, call.arguments, {
        project: working,
        models,
        skills,
        requestGeneration: async (nodeId) => {
          await generateNode(nodeId);
          return `已请求生成 ${nodeId}`;
        },
      });
      if (executed.project) working = executed.project;
      notes.push(executed.message);
      if (executed.needsConfirm) {
        useUiStore.getState().askConfirm({
          title: executed.needsConfirm.kind === "generate" ? "还没有生成" : "确认",
          body: executed.needsConfirm.message,
          confirmLabel: "开始出图",
          onConfirm: () => {
            useUiStore.getState().clearConfirm();
            void layoutToCanvas(true);
          },
        });
      }
    }
    working.updatedAt = new Date().toISOString();
    working.graphEpoch += 1;
    pushAssistant(working, [assistantText, ...notes].filter(Boolean).join("\n\n"));
    await useProjectStore.getState().patchProject((draft) => {
      draft.pipeline = working.pipeline;
      draft.graph = working.graph;
      draft.graphEpoch = working.graphEpoch;
      draft.agent = working.agent;
      draft.media = working.media;
      draft.lastMode = working.lastMode;
    });
  } else {
    await useProjectStore.getState().patchProject((next) => {
      pushAssistant(next, assistantText || "这一步先停在这里。你可以说通过、修改或自检。");
    });
  }
}

export async function toggleSkill(id: string) {
  await useProjectStore.getState().patchProject((project) => {
    const conversation = currentConversation(project);
    const has = conversation.enabledSkillIds.includes(id);
    conversation.enabledSkillIds = has
      ? conversation.enabledSkillIds.filter((item) => item !== id)
      : [...conversation.enabledSkillIds, id].slice(0, 3);
  });
}

export async function startNewConversation() {
  await useProjectStore.getState().patchProject((project) => {
    const current = currentConversation(project);
    if (!current.messages.length) return;
    const next = createConversation(useLibraryStore.getState().defaultSkillIds);
    project.agent.conversations.unshift(next);
    project.agent.currentId = next.id;
  });
}

export async function switchConversation(id: string) {
  await useProjectStore.getState().patchProject((project) => {
    if (project.agent.conversations.some((item) => item.id === id)) {
      project.agent.currentId = id;
    }
  });
}

export async function deleteConversation(id: string) {
  await useProjectStore.getState().patchProject((project) => {
    if (project.agent.conversations.length <= 1) {
      const next = createConversation(useLibraryStore.getState().defaultSkillIds);
      project.agent.conversations = [next];
      project.agent.currentId = next.id;
      return;
    }
    project.agent.conversations = project.agent.conversations.filter((item) => item.id !== id);
    if (project.agent.currentId === id) {
      project.agent.currentId = project.agent.conversations[0].id;
    }
  });
}

export async function importSkill() {
  if (typeof window === "undefined" || !window.shuyingDesktop) {
    useUiStore.getState().toast("导入 Skill 需要桌面版");
    return;
  }
  const result = await window.shuyingDesktop.skillsImport();
  if (!result.ok) {
    useUiStore.getState().toast(result.error || "导入失败");
    return;
  }
  const { loadAllSkills } = await import("../skills/load.ts");
  useSessionStore.setState({ skills: await loadAllSkills() });
  useUiStore.getState().toast("自定义 Skill 会改变助手行为，请只导入你信任的文档。");
}

export async function deleteUserSkill(id: string) {
  if (typeof window === "undefined" || !window.shuyingDesktop) {
    useUiStore.getState().toast("删除 Skill 需要桌面版");
    return;
  }
  const ok = await window.shuyingDesktop.skillsDeleteUser(id);
  if (!ok) {
    useUiStore.getState().toast("只能删除自定义 Skill");
    return;
  }
  const { loadAllSkills } = await import("../skills/load.ts");
  useSessionStore.setState({ skills: await loadAllSkills() });
}
