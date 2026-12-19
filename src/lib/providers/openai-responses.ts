import { AppError } from "../errors.ts";
import { asRecord, asString, mediaToUrlOrData, pickTokens } from "./media.ts";
import type { GatewayTransport, LlmRequest, LlmResult, LlmToolCall } from "./types.ts";

export function buildOpenAiResponsesBody(modelId: string, request: LlmRequest) {
  const input = request.messages.map((message) => {
    if (message.role === "tool") {
      return {
        type: "function_call_output",
        call_id: message.toolCallId,
        output: message.content,
      };
    }
    if (message.role === "assistant" && !message.content) return null;
    const content: Array<Record<string, unknown>> = [];
    if (message.content) content.push({ type: message.role === "assistant" ? "output_text" : "input_text", text: message.content });
    for (const image of message.images || []) {
      content.push({ type: "input_image", image_url: mediaToUrlOrData(image) });
    }
    return {
      role: message.role === "system" ? "developer" : message.role,
      content: content.length ? content : message.content,
    };
  }).filter(Boolean);

  const body: Record<string, unknown> = {
    model: modelId,
    input,
    stream: Boolean(request.stream),
  };
  if (request.tools?.length) {
    body.tools = request.tools.map((tool) => ({
      type: "function",
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    }));
  }
  return body;
}

export function parseOpenAiResponses(json: Record<string, unknown>): LlmResult {
  const payload = asRecord(json.response) || json;
  const output = Array.isArray(payload.output) ? payload.output : [];
  const texts: string[] = [];
  const toolCalls: LlmToolCall[] = [];
  for (const item of output) {
    const rec = asRecord(item);
    if (!rec) continue;
    if (rec.type === "function_call") {
      let args: Record<string, unknown> = {};
      if (typeof rec.arguments === "string") {
        try { args = JSON.parse(rec.arguments) as Record<string, unknown>; } catch { args = {}; }
      } else {
        args = asRecord(rec.arguments) || {};
      }
      toolCalls.push({
        id: asString(rec.call_id || rec.id) || `tool-${toolCalls.length + 1}`,
        name: asString(rec.name),
        arguments: args,
      });
    }
    const contents = Array.isArray(rec.content) ? rec.content : [];
    for (const part of contents) {
      const p = asRecord(part);
      if (p && (p.type === "output_text" || p.type === "text")) texts.push(asString(p.text));
    }
  }
  const fallback = asString(payload.output_text);
  return {
    kind: "llm",
    text: texts.join("") || fallback,
    toolCalls: toolCalls.length ? toolCalls : undefined,
    tokens: pickTokens(json),
  };
}

export function parseOpenAiResponsesSse(buffer: string): { text: string; json?: Record<string, unknown> } {
  let text = "";
  let completed: Record<string, unknown> | undefined;
  const events = buffer.split("\n\n");
  for (const event of events) {
    const dataLines = event.split("\n").filter((line) => line.startsWith("data:"));
    if (!dataLines.length) continue;
    const data = dataLines.map((line) => line.slice(5).trim()).join("");
    if (!data || data === "[DONE]") continue;
    try {
      const json = JSON.parse(data) as Record<string, unknown>;
      const type = asString(json.type);
      if (type === "response.output_text.delta") text += asString(json.delta);
      if (type === "response.completed") completed = json;
    } catch {
      /* ignore malformed sse */
    }
  }
  return { text, json: completed };
}

export async function generateOpenAiResponses(
  transport: GatewayTransport,
  apiKey: string,
  modelId: string,
  request: LlmRequest,
  onDelta?: (text: string) => void,
): Promise<LlmResult> {
  const body = buildOpenAiResponsesBody(modelId, { ...request, stream: Boolean(onDelta) });
  if (onDelta && transport.stream) {
    let acc = "";
    const response = await transport.stream(
      {
        method: "POST",
        path: "/v1/responses",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body,
        stream: true,
      },
      (chunk) => {
        acc += chunk;
        const parsed = parseOpenAiResponsesSse(acc);
        if (parsed.text) onDelta(parsed.text);
      },
    );
    const parsed = parseOpenAiResponsesSse(acc);
    if (parsed.json) return parseOpenAiResponses(parsed.json);
    if (response.json && asRecord(response.json)) return parseOpenAiResponses(asRecord(response.json)!);
    return { kind: "llm", text: parsed.text };
  }
  const response = await transport.request({
    method: "POST",
    path: "/v1/responses",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body,
  });
  const json = asRecord(response.json) || {};
  if (response.status >= 400) {
    throw new AppError("upstream_error", asString(asRecord(json.error)?.message) || "文本生成失败");
  }
  return parseOpenAiResponses(json);
}
