export type SkillKind = "screenwriting" | "directing" | "pipeline" | "custom";

export type SkillRecord = {
  id: string;
  name: string;
  description: string;
  kind: SkillKind;
  priority: number;
  triggers: string[];
  body: string;
  builtin: boolean;
  source: "system" | "shanyin" | "user";
  fileName?: string;
  attribution?: string;
};

export const PUBLIC_DIRECTOR_LABELS: Record<string, string> = {
  "director-manju": "漫剧分镜",
  "director-shortform-vertical": "竖屏短片",
  "director-shinkai-hikari": "光色抒情",
  "director-miyazaki": "奇幻手作",
  "director-wong-kar-wai": "情绪残片",
  "director-wes-anderson": "对称寓言",
  "pipeline-story-to-canvas": "分镜转画布",
  "shanyin-screenwriting-master": "山音超级编剧大师",
};

export function publicSkillName(skill: SkillRecord): string {
  return PUBLIC_DIRECTOR_LABELS[skill.id] || skill.name;
}
