import { autoLayoutGraph, layoutStoryboardWorkflow } from "../project/layout.ts";
import { STAGE_IDS, STAGE_META, type CanvasNodeType, type Project, type StageId } from "../project/types.ts";
import { displayModelName, type CatalogModel } from "../providers/types.ts";
import type { SkillRecord } from "../skills/types.ts";
import { publicSkillName } from "../skills/types.ts";

export const AGENT_TOOL_NAMES = [
  "read_pipeline",
  "write_pipeline",
  "get_canvas_state",
  "add_node",
  "update_node",
  "connect_nodes",
  "arrange_nodes",
  "run_generation",
  "list_media",
  "attach_media",
  "list_models",
  "list_skills",
  "read_skill",
  "layout_boards_to_canvas",
] as const;

export type AgentToolName = (typeof AGENT_TOOL_NAMES)[number];

export type AgentToolDefinition = {
  name: AgentToolName;
  description: string;
  parameters: Record<string, unknown>;
  highRisk?: boolean;
};

export type AgentToolContext = {
  project: Project;
  models: CatalogModel[];
  skills: SkillRecord[];
  readSkill?: (id: string) => SkillRecord | undefined;
  requestGeneration?: (nodeId: string) => Promise<string>;
  confirmHighRisk?: (name: AgentToolName, input: Record<string, unknown>) => Promise<boolean>;
};

export type AgentToolResult = {
  ok: boolean;
  message: string;
  data?: unknown;
  project?: Project;
  needsConfirm?: { kind: "generate" | "layout"; message: string };
};

export const AGENT_TOOL_DEFS: AgentToolDefinition[] = [
  {
    name: "read_pipeline",
    description: "读取当前工程的阶段文稿。可指定 stageId，不指定则返回全部阶段摘要。",
    parameters: {
      type: "object",
      properties: { stageId: { type: "string", description: "可选：premise/characters/world/outline/screenplay/boards/media/stills/shots" } },
    },
  },
  {
    name: "write_pipeline",
    description: "把某一阶段的文稿写入工程真相。不要一次写完全部阶段。",
    parameters: {
      type: "object",
      properties: {
        stageId: { type: "string" },
        body: { type: "string" },
        status: { type: "string", enum: ["draft", "passed"] },
        characters_json: { type: "string", description: "可选，人物卡 JSON 数组" },
        boards_json: { type: "string", description: "可选，分镜格 JSON 数组" },
      },
      required: ["stageId", "body"],
    },
  },
  {
    name: "get_canvas_state",
    description: "读取画布节点、连线与当前状态。改画布前必须先调用。",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "add_node",
    description: "在画布上新增节点。type 只能是 prompt/material/storyboard/still/shot。",
    parameters: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["prompt", "material", "storyboard", "still", "shot"] },
        x: { type: "number" },
        y: { type: "number" },
        label: { type: "string" },
        prompt: { type: "string" },
        shotId: { type: "string" },
      },
      required: ["type"],
    },
  },
  {
    name: "update_node",
    description: "更新已有节点的提示词、素材引用或标签。",
    parameters: {
      type: "object",
      properties: {
        nodeId: { type: "string" },
        prompt: { type: "string" },
        label: { type: "string" },
        firstFrameMediaId: { type: "string" },
        mediaId: { type: "string" },
      },
      required: ["nodeId"],
    },
  },
  {
    name: "connect_nodes",
    description: "连接两个节点，source 的输出作为 target 的参考或提示。",
    parameters: {
      type: "object",
      properties: { sourceId: { type: "string" }, targetId: { type: "string" } },
      required: ["sourceId", "targetId"],
    },
  },
  {
    name: "arrange_nodes",
    description: "按时间从左到右、画面在视频上方整理布局。",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "run_generation",
    description: "对画面或镜头节点提交生成。批量提交前必须得到用户确认。先图后视频。",
    parameters: {
      type: "object",
      properties: {
        nodeId: { type: "string" },
        confirm: { type: "boolean", description: "批量或高消耗时必须为 true" },
      },
      required: ["nodeId"],
    },
    highRisk: true,
  },
  {
    name: "list_media",
    description: "列出工程素材库。",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "attach_media",
    description: "把素材挂到节点上，可作首帧或参考。",
    parameters: {
      type: "object",
      properties: {
        nodeId: { type: "string" },
        mediaId: { type: "string" },
        as: { type: "string", enum: ["output", "firstFrame", "reference"] },
      },
      required: ["nodeId", "mediaId"],
    },
  },
  {
    name: "list_models",
    description: "列出本机设置中启用的模型。写文稿用 llm，出图用 image，出视频用 video。",
    parameters: {
      type: "object",
      properties: { kind: { type: "string", enum: ["llm", "image", "video"] } },
    },
  },
  {
    name: "list_skills",
    description: "列出已安装 Skills。",
    parameters: { type: "object", properties: {} },
  },
  {
    name: "read_skill",
    description: "读取某份 Skill 的完整指令正文。",
    parameters: {
      type: "object",
      properties: { skillId: { type: "string" } },
      required: ["skillId"],
    },
  },
  {
    name: "layout_boards_to_canvas",
    description: "把已有分镜铺成画布节点：定妆、每一镜的画面节点和视频节点。默认只摆节点，不提交生成。",
    parameters: {
      type: "object",
      properties: { generate: { type: "boolean", description: "必须为 false 或省略；真正生成需用户再次确认" } },
    },
  },
];

export function toolDefinitionsForLlm() {
  return AGENT_TOOL_DEFS.map((def) => ({
    name: def.name,
    description: def.description,
    parameters: def.parameters,
  }));
}

export async function executeAgentTool(
  name: string,
  input: Record<string, unknown>,
  ctx: AgentToolContext,
): Promise<AgentToolResult> {
  const project = structuredClone(ctx.project);
  switch (name) {
    case "read_pipeline": {
      const stageId = asStage(input.stageId);
      if (stageId) {
        return { ok: true, message: `已读取「${STAGE_META[stageId].name}」`, data: project.pipeline[stageId], project };
      }
      const summary = STAGE_IDS.map((id) => ({
        id,
        name: STAGE_META[id].name,
        status: project.pipeline[id].status,
        chars: project.pipeline[id].body.length,
      }));
      return { ok: true, message: "已读取全部阶段摘要", data: summary, project };
    }
    case "write_pipeline": {
      const stageId = asStage(input.stageId);
      if (!stageId) return { ok: false, message: "缺少有效的 stageId", project };
      const body = String(input.body ?? "");
      project.pipeline[stageId] = {
        ...project.pipeline[stageId],
        body,
        status: input.status === "passed" ? "passed" : body.trim() ? "draft" : "empty",
      };
      if (typeof input.characters_json === "string" && input.characters_json.trim()) {
        try { project.pipeline.characters.characters = JSON.parse(input.characters_json); } catch { /* keep */ }
      }
      if (typeof input.boards_json === "string" && input.boards_json.trim()) {
        try { project.pipeline.boards.boards = JSON.parse(input.boards_json); } catch { /* keep */ }
      }
      project.updatedAt = new Date().toISOString();
      return { ok: true, message: `已写入「${STAGE_META[stageId].name}」`, project };
    }
    case "get_canvas_state":
      return {
        ok: true,
        message: `画布有 ${project.graph.nodes.length} 个节点`,
        data: {
          nodes: project.graph.nodes.map((node) => ({
            id: node.id,
            type: node.type,
            label: node.data.label,
            shotId: node.data.shotId,
            status: node.data.status,
            prompt: node.data.prompt,
            outputMediaId: node.data.outputMediaId,
          })),
          edges: project.graph.edges,
        },
        project,
      };
    case "add_node": {
      const type = String(input.type || "") as CanvasNodeType;
      if (!["prompt", "material", "storyboard", "still", "shot"].includes(type)) {
        return { ok: false, message: "不支持的节点类型", project };
      }
      const id = crypto.randomUUID();
      project.graph.nodes.push({
        id,
        type,
        position: { x: num(input.x, 120 + project.graph.nodes.length * 40), y: num(input.y, 160) },
        data: {
          label: String(input.label || STAGE_META[type === "still" ? "stills" : type === "shot" ? "shots" : "boards"].name),
          prompt: String(input.prompt || ""),
          shotId: typeof input.shotId === "string" ? input.shotId : undefined,
          aspectRatio: project.aspectRatio,
          status: "idle",
        },
      });
      project.updatedAt = new Date().toISOString();
      return { ok: true, message: `已添加节点 ${id}`, data: { id }, project };
    }
    case "update_node": {
      const node = project.graph.nodes.find((item) => item.id === String(input.nodeId || ""));
      if (!node) return { ok: false, message: "节点不存在", project };
      if (typeof input.prompt === "string") node.data.prompt = input.prompt;
      if (typeof input.label === "string") node.data.label = input.label;
      if (typeof input.firstFrameMediaId === "string") node.data.firstFrameMediaId = input.firstFrameMediaId;
      if (typeof input.mediaId === "string") node.data.mediaId = input.mediaId;
      project.updatedAt = new Date().toISOString();
      return { ok: true, message: "节点已更新", project };
    }
    case "connect_nodes": {
      const sourceId = String(input.sourceId || "");
      const targetId = String(input.targetId || "");
      if (!project.graph.nodes.some((n) => n.id === sourceId) || !project.graph.nodes.some((n) => n.id === targetId)) {
        return { ok: false, message: "节点不存在", project };
      }
      const id = `${sourceId}->${targetId}`;
      if (!project.graph.edges.some((edge) => edge.id === id)) {
        project.graph.edges.push({ id, source: sourceId, target: targetId });
      }
      return { ok: true, message: "已连线", project };
    }
    case "arrange_nodes": {
      project.graph.nodes = autoLayoutGraph(project.graph.nodes, project.graph.edges);
      project.graphEpoch += 1;
      return { ok: true, message: "已自动布局", project };
    }
    case "layout_boards_to_canvas": {
      const boards = project.pipeline.boards.boards || [];
      if (!boards.length && !project.pipeline.boards.body.trim()) {
        return { ok: false, message: "还没有分镜。请先完成分镜，或说明这是单镜试拍。", project };
      }
      if (!boards.length) {
        project.pipeline.boards.boards = [{
          id: crypto.randomUUID(),
          index: 1,
          description: project.pipeline.boards.body,
          seconds: project.scale === "concept" ? 4 : 6,
          camera: "",
          dialogue: "",
        }];
      }
      project.graph = layoutStoryboardWorkflow(project);
      project.updatedAt = new Date().toISOString();
      const stills = project.graph.nodes.filter((n) => n.type === "still").length;
      const shots = project.graph.nodes.filter((n) => n.type === "shot").length;
      return {
        ok: true,
        message: `已铺到画布：${stills} 个画面节点、${shots} 个镜头节点。默认不生成，是否开始出图？`,
        needsConfirm: { kind: "generate", message: "节点已摆好。先出图、再出视频。确认后才提交生成。" },
        project,
      };
    }
    case "run_generation": {
      const nodeId = String(input.nodeId || "");
      const node = project.graph.nodes.find((item) => item.id === nodeId);
      if (!node || (node.type !== "still" && node.type !== "shot")) {
        return { ok: false, message: "只能对画面或镜头节点生成", project };
      }
      if (ctx.requestGeneration) {
        const msg = await ctx.requestGeneration(nodeId);
        return { ok: true, message: msg, project };
      }
      return { ok: true, message: `已请求生成 ${node.data.label}`, project };
    }
    case "list_media":
      return {
        ok: true,
        message: `素材 ${project.media.length} 条`,
        data: project.media.map((item) => ({ id: item.id, name: item.name, kind: item.kind, source: item.source })),
        project,
      };
    case "attach_media": {
      const node = project.graph.nodes.find((item) => item.id === String(input.nodeId || ""));
      const media = project.media.find((item) => item.id === String(input.mediaId || ""));
      if (!node || !media) return { ok: false, message: "节点或素材不存在", project };
      const as = String(input.as || "reference");
      if (as === "firstFrame") node.data.firstFrameMediaId = media.id;
      else if (as === "output") node.data.outputMediaId = media.id;
      else node.data.referenceMediaIds = [...new Set([...(node.data.referenceMediaIds || []), media.id])];
      return { ok: true, message: "已挂上素材", project };
    }
    case "list_models": {
      const kind = String(input.kind || "");
      const items = ctx.models.filter((model) => model.enabled && (!kind || model.kind === kind));
      return {
        ok: true,
        message: `可用模型 ${items.length} 个`,
        data: items.map((model) => ({ id: model.id, kind: model.kind, name: displayModelName(model), modelId: model.modelId })),
        project,
      };
    }
    case "list_skills":
      return {
        ok: true,
        message: `Skills ${ctx.skills.length} 份`,
        data: ctx.skills.map((skill) => ({
          id: skill.id,
          name: publicSkillName(skill),
          kind: skill.kind,
          attribution: skill.attribution,
        })),
        project,
      };
    case "read_skill": {
      const skill = ctx.skills.find((item) => item.id === String(input.skillId || "")) || ctx.readSkill?.(String(input.skillId || ""));
      if (!skill) return { ok: false, message: "找不到这份 Skill", project };
      return { ok: true, message: `已读取 ${publicSkillName(skill)}`, data: { id: skill.id, body: skill.body, attribution: skill.attribution }, project };
    }
    default:
      return { ok: false, message: `未知工具 ${name}`, project };
  }
}

function asStage(value: unknown): StageId | null {
  const id = String(value || "");
  return STAGE_IDS.includes(id as StageId) ? (id as StageId) : null;
}

function num(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function buildAgentSystemPrompt(args: {
  enabledSkills: SkillRecord[];
  project: Project;
  hasKey: boolean;
}): string {
  const skillBlock = args.enabledSkills.map((skill) => {
    const credit = skill.attribution ? `\n署名：${skill.attribution}。不要改写成述影自研。` : "";
    return `### ${publicSkillName(skill)} (${skill.id})\n${skill.description}${credit}\n\n${skill.body}`;
  }).join("\n\n");
  return [
    "你是述影漫界的漫界助理，桌面创作软件里的导演助理。",
    "用户只理解故事步骤和模型显示名，不要提及 API 格式、Responses、Gemini 协议、字节、xAI 这些内部词，除非用户在管理页问。",
    "阶段文稿是真相，聊天只是过程。写完一步就用 write_pipeline 写入对应阶段，然后停下等用户通过/修改/自检。",
    "禁止一次把编剧八步全部刷完。禁止心理描写和无法拍摄的句子。",
    "铺画布只用 layout_boards_to_canvas；默认只摆节点。批量生成必须再问一次。先图后视频。",
    "没有 API Key 时只写文稿、搭节点，并说明还不能生成。",
    args.hasKey ? "当前已配置网关 Key。" : "当前没有 API Key，不能真正出图或出视频。",
    `当前工程：「${args.project.title}」，体量 ${args.project.scale}，画幅 ${args.project.aspectRatio}。`,
    skillBlock ? `## 已启用 Skills\n${skillBlock}` : "当前未启用 Skill。",
  ].join("\n\n");
}
