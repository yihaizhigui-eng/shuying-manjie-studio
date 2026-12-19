import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "vitest";
import { fileURLToPath } from "node:url";

import { matchSkills, parseSkillMarkdown } from "../src/lib/skills/parse.ts";
import { publicSkillName } from "../src/lib/skills/types.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

test("parses yaml frontmatter and fallback without it", () => {
  const withMeta = parseSkillMarkdown(`---
id: director-manju
name: 漫剧分镜
kind: directing
priority: 80
triggers:
  - 漫剧
---

# 正文
`, { id: "x", builtin: true, source: "system" });
  assert.equal(withMeta.id, "director-manju");
  assert.equal(withMeta.kind, "directing");
  assert.deepEqual(withMeta.triggers, ["漫剧"]);

  const plain = parseSkillMarkdown("# 我的导演\n\n只写可见的东西。", { id: "mine", source: "user", fileName: "mine.md" });
  assert.equal(plain.kind, "custom");
  assert.equal(plain.name, "我的导演");
});

test("public labels never use celebrity names", () => {
  assert.equal(publicSkillName({ id: "director-shinkai-hikari", name: "光色抒情" }), "光色抒情");
  assert.equal(publicSkillName({ id: "director-miyazaki", name: "奇幻手作" }), "奇幻手作");
  assert.equal(publicSkillName({ id: "director-wong-kar-wai", name: "情绪残片" }), "情绪残片");
  assert.equal(publicSkillName({ id: "director-wes-anderson", name: "对称寓言" }), "对称寓言");
});

test("shanyin skill keeps attribution text", () => {
  const raw = readFileSync(join(root, "skills/shanyin/SKILL.md"), "utf8");
  assert.match(raw, /Designed by @山音/);
  const skill = parseSkillMarkdown(raw, { id: "shanyin-screenwriting-master", builtin: true, source: "shanyin" });
  assert.equal(skill.attribution, "Designed by @山音");
  const matched = matchSkills([skill], "帮我写个短片剧本", 3);
  assert.equal(matched[0].id, "shanyin-screenwriting-master");
});
