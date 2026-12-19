import { parseSkillMarkdown } from "./parse.ts";
import type { SkillRecord } from "./types.ts";

const FALLBACK_SKILLS: SkillRecord[] = [
  parseSkillMarkdown(`---
id: shanyin-screenwriting-master
name: 山音超级编剧大师
description: 全格式影视编剧，逐步确认，视觉写作。
kind: screenwriting
priority: 100
triggers:
  - 剧本
  - 编剧
  - 短片
  - 故事
---

# 山音超级编剧大师

> Designed by @山音

先问体量，一步一停，等待通过 / 修改 / 自检。禁止一次写完全部步骤。只写摄影机拍得到的东西。
`, { id: "shanyin-screenwriting-master", builtin: true, source: "shanyin" }),
];

export async function loadAllSkills(): Promise<SkillRecord[]> {
  if (typeof window !== "undefined" && window.shuyingDesktop) {
    const list = await window.shuyingDesktop.skillsList();
    const records: SkillRecord[] = [];
    for (const item of list) {
      const raw = await window.shuyingDesktop.skillsRead(item.id);
      if (!raw) continue;
      records.push(parseSkillMarkdown(raw, {
        id: item.id,
        fileName: item.fileName,
        builtin: item.source !== "user",
        source: item.source as SkillRecord["source"],
      }));
    }
    return records.length ? records : FALLBACK_SKILLS;
  }
  return FALLBACK_SKILLS;
}
