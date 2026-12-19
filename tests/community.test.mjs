import { it, expect } from "vitest";
import { serviceUrl, normalizeBase } from "../src/lib/transport/gateway.ts";
import { catalog, normalizeSettings, blankSettings } from "../src/lib/session/session-store.ts";
import { generateChat } from "../src/lib/providers/openai-chat.ts";

it("只使用用户选定的地址，兼容 /v1 和自定义前缀", () => {
  expect(serviceUrl("https://example.org/comic/v1/", "/v1/images/edits")).toBe("https://example.org/comic/v1/images/edits");
  expect(serviceUrl("http://localhost:9000/v1", "/v1beta/models/test")).toBe("http://localhost:9000/v1beta/models/test");
  for (const url of ["", "http://example.org", "https://example.org/?token=x", "file:///example"]) {
    expect(() => normalizeBase(url)).toThrow();
  }
});

it("仅存储模型与地址，密钥留在本次会话", () => {
  const draft = structuredClone(blankSettings);
  expect(catalog(draft)).toHaveLength(0);
  draft.baseUrl = "http://127.0.0.1:7000/";
  draft.models.llm.ids = "alpha，beta,alpha";
  const saved = normalizeSettings({ ...draft, apiKey: "test-only" });
  expect(saved).not.toHaveProperty("apiKey");
  expect(catalog(saved).map((m) => m.modelId)).toEqual(["alpha", "beta"]);
});

it("Chat Completions 可使用本机免密服务和工具调用", async () => {
  const fake = { request: async (input) => {
    expect(input.headers.Authorization).toBeUndefined();
    expect(input.path).toBe("/v1/chat/completions");
    expect(input.body.model).toBe("test");
    return { status: 200, json: { choices: [{ message: { content: "已收到",
      tool_calls: [{ id: "a", function: { name: "add", arguments: '{"n":2}' } }] } }] } };
  } };
  const result = await generateChat(fake, "", "test", { messages: [{ role: "user", content: "你好" }] });
  expect(result.text).toBe("已收到");
  expect(result.toolCalls[0].arguments).toEqual({ n: 2 });
});
