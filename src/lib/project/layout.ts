import type { BoardShot, CanvasEdge, CanvasNode, CharacterCard, Project } from "./types.ts";

export const LAYOUT_COL = 360;
export const LAYOUT_ROW = 280;
const COL = LAYOUT_COL;
const ROW = LAYOUT_ROW;

export function layoutStoryboardWorkflow(project: Project): { nodes: CanvasNode[]; edges: CanvasEdge[] } {
  const boards = project.pipeline.boards.boards || [];
  const characters = project.pipeline.characters.characters || [];
  const nodes: CanvasNode[] = [];
  const edges: CanvasEdge[] = [];

  const existingByShot = new Map<string, { still?: CanvasNode; shot?: CanvasNode; prompt?: CanvasNode }>();
  for (const node of project.graph.nodes) {
    if (!node.data.shotId) continue;
    const pack = existingByShot.get(node.data.shotId) || {};
    if (node.type === "still") pack.still = node;
    if (node.type === "shot") pack.shot = node;
    if (node.type === "prompt") pack.prompt = node;
    existingByShot.set(node.data.shotId, pack);
  }

  characters.forEach((character, index) => {
    const id = lookNodeId(character);
    const prev = project.graph.nodes.find((node) => node.id === id);
    nodes.push({
      id,
      type: "still",
      position: prev?.position || { x: index * COL, y: 0 },
      data: {
        label: `定妆 · ${character.name}`,
        stageId: "characters",
        characterId: character.id,
        prompt: characterLookPrompt(character),
        outputMediaId: character.lookMediaId,
        mediaId: character.lookMediaId,
        aspectRatio: "3:4",
        status: character.lookMediaId ? "succeeded" : "idle",
      },
    });
  });

  boards.forEach((board, index) => {
    const pack = existingByShot.get(board.id) || {};
    const promptId = pack.prompt?.id || `prompt-${board.id}`;
    const stillId = pack.still?.id || board.stillNodeId || `still-${board.id}`;
    const shotId = pack.shot?.id || board.videoNodeId || `shot-${board.id}`;
    const x = index * COL;
    const promptText = shotPromptFromBoard(board, characters, project.aspectRatio);

    nodes.push({
      id: promptId,
      type: "prompt",
      position: pack.prompt?.position || { x, y: ROW },
      data: {
        label: `提示 · L${String(index + 1).padStart(2, "0")}`,
        stageId: "boards",
        shotId: board.id,
        prompt: promptText,
      },
    });
    nodes.push({
      id: stillId,
      type: "still",
      position: pack.still?.position || { x, y: ROW * 2 },
      data: {
        label: `画面 · L${String(index + 1).padStart(2, "0")}`,
        stageId: "stills",
        shotId: board.id,
        prompt: promptText,
        firstFrameMediaId: board.stillMediaId,
        outputMediaId: board.stillMediaId,
        aspectRatio: project.aspectRatio,
        status: board.stillMediaId ? "succeeded" : "idle",
        referenceMediaIds: characterMediaIds(board, characters),
      },
    });
    nodes.push({
      id: shotId,
      type: "shot",
      position: pack.shot?.position || { x, y: ROW * 3 },
      data: {
        label: `镜头 · L${String(index + 1).padStart(2, "0")}`,
        stageId: "shots",
        shotId: board.id,
        prompt: promptText,
        duration: board.seconds || defaultSeconds(project),
        firstFrameMediaId: board.stillMediaId,
        aspectRatio: project.aspectRatio,
        status: "idle",
      },
    });

    edges.push({ id: `${promptId}->${stillId}`, source: promptId, target: stillId });
    edges.push({ id: `${stillId}->${shotId}`, source: stillId, target: shotId });
    if (index > 0) {
      const prevBoard = boards[index - 1];
      const prevShot = existingByShot.get(prevBoard.id)?.shot?.id || `shot-${prevBoard.id}`;
      edges.push({ id: `${prevShot}->${shotId}`, source: prevShot, target: shotId });
    }
    for (const character of charactersAppearing(board, characters)) {
      const lookId = lookNodeId(character);
      edges.push({ id: `${lookId}->${stillId}`, source: lookId, target: stillId });
    }
  });

  const keep = project.graph.nodes.filter((node) => !node.data.shotId && !node.data.characterId);
  return { nodes: [...keep, ...nodes], edges };
}

export function shotPromptFromBoard(board: BoardShot, characters: CharacterCard[], aspect: string): string {
  const signatures = characters
    .filter((card) => board.description.includes(card.name) || board.dialogue.includes(card.name))
    .map((card) => `${card.name}（${card.signature || card.look || "识别符号未写"}）`)
    .join("；");
  return [
    `画幅 ${aspect}`,
    board.camera || "景别与运镜未写",
    board.description,
    signatures,
    board.dialogue ? `对白：${board.dialogue}` : "",
    `时长 ${board.seconds || 4} 秒`,
  ].filter(Boolean).join("；");
}

export function characterLookPrompt(character: CharacterCard): string {
  return [
    "角色定妆，干净半身，识别符号清楚，不要群像。",
    character.name,
    character.signature,
    character.look,
  ].filter(Boolean).join("，");
}

function lookNodeId(character: CharacterCard) {
  return `look-${character.id}`;
}

function defaultSeconds(project: Project) {
  return project.scale === "concept" ? 4 : 6;
}

function charactersAppearing(board: BoardShot, characters: CharacterCard[]) {
  return characters.filter((card) => board.description.includes(card.name) || board.dialogue.includes(card.name));
}

function characterMediaIds(board: BoardShot, characters: CharacterCard[]) {
  return charactersAppearing(board, characters)
    .map((card) => card.lookMediaId)
    .filter((id): id is string => Boolean(id));
}

export function needsGenerationConfirm(project: Project): boolean {
  return project.graph.nodes.some((node) => node.type === "still" || node.type === "shot");
}

export function autoLayoutGraph(nodes: CanvasNode[], edges: CanvasEdge[]): CanvasNode[] {
  if (!nodes.length) return nodes;
  const ids = new Set(nodes.map((node) => node.id));
  const outgoing = new Map<string, string[]>();
  const indegree = new Map<string, number>();
  for (const node of nodes) {
    outgoing.set(node.id, []);
    indegree.set(node.id, 0);
  }
  for (const edge of edges) {
    if (!ids.has(edge.source) || !ids.has(edge.target) || edge.source === edge.target) continue;
    outgoing.get(edge.source)!.push(edge.target);
    indegree.set(edge.target, (indegree.get(edge.target) || 0) + 1);
  }
  const rank = new Map<string, number>();
  const queue = nodes.filter((node) => (indegree.get(node.id) || 0) === 0).map((node) => node.id);
  for (const id of queue) rank.set(id, 0);
  const seen = new Set<string>();
  while (queue.length) {
    const id = queue.shift()!;
    if (seen.has(id)) continue;
    seen.add(id);
    const current = rank.get(id) || 0;
    for (const target of outgoing.get(id) || []) {
      rank.set(target, Math.max(rank.get(target) || 0, current + 1));
      indegree.set(target, (indegree.get(target) || 1) - 1);
      if ((indegree.get(target) || 0) <= 0) queue.push(target);
    }
  }
  for (const node of nodes) {
    if (!rank.has(node.id)) rank.set(node.id, 0);
  }
  const columns = new Map<number, CanvasNode[]>();
  for (const node of nodes) {
    const level = rank.get(node.id) || 0;
    const column = columns.get(level) || [];
    column.push(node);
    columns.set(level, column);
  }
  const maxRank = Math.max(...columns.keys(), 0);
  const next: CanvasNode[] = [];
  for (let level = 0; level <= maxRank; level += 1) {
    const column = columns.get(level) || [];
    column.forEach((node, index) => {
      next.push({
        ...node,
        position: { x: 80 + level * COL, y: 80 + index * ROW },
      });
    });
  }
  return next;
}
