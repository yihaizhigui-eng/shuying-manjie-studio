import type { SkillKind, SkillRecord } from "./types.ts";

const KIND_SET = new Set<SkillKind>(["screenwriting", "directing", "pipeline", "custom"]);

export function parseSkillMarkdown(raw: string, fallback: { id: string; fileName?: string; builtin?: boolean; source: SkillRecord["source"] }): SkillRecord {
  const text = raw.replace(/^\uFEFF/, "");
  const fence = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(text);
  const body = fence ? fence[2] : text;
  const meta = fence ? parseYamlish(fence[1]) : {};
  const title = firstHeading(body) || String(meta.name || "").trim() || fallback.fileName || fallback.id;
  const id = slug(String(meta.id || fallback.id || title));
  const kind = KIND_SET.has(meta.kind as SkillKind) ? (meta.kind as SkillKind) : "custom";
  let triggers = Array.isArray(meta.triggers)
    ? meta.triggers.map((item) => String(item).trim()).filter(Boolean)
    : typeof meta.triggers === "string"
      ? meta.triggers.split(/[,，]/).map((item) => item.trim()).filter(Boolean)
      : [];
  if (fallback.source === "shanyin" && triggers.length === 0) {
    triggers = ["剧本", "编剧", "短片", "故事"];
  }
  return {
    id,
    name: String(meta.name || title).trim(),
    description: String(meta.description || "").trim() || pickDescription(body),
    kind: fallback.source === "shanyin" ? "screenwriting" : kind,
    priority: Number(meta.priority) || (fallback.source === "shanyin" ? 100 : 0),
    triggers,
    body: body.trim(),
    builtin: Boolean(fallback.builtin),
    source: fallback.source,
    fileName: fallback.fileName,
    attribution: fallback.builtin && (id.includes("shanyin") || fallback.source === "shanyin") ? "Designed by @山音" : undefined,
  };
}

function parseYamlish(block: string): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  let listKey: string | null = null;
  for (const rawLine of block.split(/\r?\n/)) {
    const line = rawLine.replace(/\t/g, "  ");
    const list = /^\s*-\s+(.*)$/.exec(line);
    if (list && listKey) {
      const arr = Array.isArray(result[listKey]) ? [...(result[listKey] as unknown[])] : [];
      arr.push(unquote(list[1]));
      result[listKey] = arr;
      continue;
    }
    const pair = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line.trimEnd());
    if (!pair) continue;
    const key = pair[1];
    const value = pair[2];
    if (!value) {
      listKey = key;
      result[key] = [];
      continue;
    }
    listKey = null;
    result[key] = unquote(value);
  }
  return result;
}

function unquote(value: string) {
  const trimmed = value.trim();
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1);
  }
  if (/^\d+$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}

function firstHeading(body: string) {
  const match = /^#\s+(.+)$/m.exec(body);
  return match?.[1].trim() || "";
}

function pickDescription(body: string) {
  const line = body.split(/\r?\n/).map((item) => item.trim()).find((item) => item && !item.startsWith("#") && !item.startsWith(">"));
  return (line || "").slice(0, 80);
}

function slug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "custom-skill";
}

export function matchSkills(skills: SkillRecord[], text: string, limit = 3): SkillRecord[] {
  const input = text.trim();
  if (!input) return [];
  return [...skills]
    .filter((skill) => skill.triggers.some((trigger) => trigger && input.includes(trigger)))
    .sort((a, b) => (b.priority || 0) - (a.priority || 0))
    .slice(0, limit);
}
