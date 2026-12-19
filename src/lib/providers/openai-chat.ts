import { AppError } from "../errors.ts";
import { asRecord, asString, mediaToUrlOrData, pickTokens } from "./media.ts";
import type { GatewayTransport, LlmRequest, LlmResult, LlmToolCall } from "./types.ts";

export async function generateChat(transport: GatewayTransport, apiKey: string, model: string,
  request: LlmRequest): Promise<LlmResult> {
  const messages = request.messages.map((item) => ({
    role: item.role, tool_call_id: item.toolCallId,
    content: !item.images?.length ? item.content : [
      { type: "text", text: item.content },
      ...item.images.map((image) => ({ type: "image_url", image_url: { url: mediaToUrlOrData(image) } })),
    ],
  }));
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
  const response = await transport.request({ method: "POST", path: "/v1/chat/completions", headers,
    body: { messages, model, stream: false,
      tools: request.tools?.length ? request.tools.map((fn) => ({ type: "function", function: fn })) : undefined },
  });
  const data = asRecord(response.json);
  if (response.status >= 400 || !data || !Array.isArray(data.choices))
    throw new AppError("upstream_error", `文本请求失败（${response.status}），请核对模型和服务协议`);
  const message = asRecord(asRecord(data.choices[0])?.message);
  const calls: LlmToolCall[] = [];
  for (const item of Array.isArray(message?.tool_calls) ? message.tool_calls : []) {
    const fn = asRecord(item.function);
    if (!fn || !asString(fn.name)) continue;
    try {
      const args = typeof fn.arguments === "string" ? JSON.parse(fn.arguments) : fn.arguments;
      if (asRecord(args)) calls.push({ id: asString(item.id), name: asString(fn.name), arguments: args });
    } catch { /* 忽略格式错误的工具请求 */ }
  }
  const text = asString(message?.content);
  if (!text && !calls.length) throw new AppError("upstream_error", "模型没有返回可用内容");
  return { kind: "llm", text, toolCalls: calls, tokens: pickTokens(data) };
}
