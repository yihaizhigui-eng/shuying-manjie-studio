import { AppError } from "../errors.ts";
import { asRecord, asString, parseDataUri, pickTokens } from "./media.ts";
import type { GatewayTransport, LlmRequest, LlmResult, LlmToolCall } from "./types.ts";

export function buildGeminiTextBody(request: LlmRequest) {
  const system = request.messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents = request.messages
    .filter((m) => m.role !== "system")
    .map((message) => {
      if (message.role === "tool") {
        return {
          role: "user",
          parts: [{ functionResponse: { name: message.name, response: { result: message.content } } }],
        };
      }
      const parts: Array<Record<string, unknown>> = [];
      if (message.content) parts.push({ text: message.content });
      for (const image of message.images || []) {
        const parsed = parseDataUri(image.dataUri || image.url || "");
        if (parsed) parts.push({ inline_data: { mime_type: parsed.mimeType, data: parsed.b64 } });
      }
      return {
        role: message.role === "assistant" ? "model" : "user",
        parts,
      };
    });
  const body: Record<string, unknown> = { contents };
  if (system) body.systemInstruction = { parts: [{ text: system }] };
  if (request.tools?.length) {
    body.tools = [{
      functionDeclarations: request.tools.map((tool) => ({
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      })),
    }];
  }
  return body;
}

export function parseGeminiText(json: Record<string, unknown>): LlmResult {
  const candidate = asRecord(Array.isArray(json.candidates) ? json.candidates[0] : null);
  const content = asRecord(candidate?.content);
  const parts = Array.isArray(content?.parts) ? content.parts : [];
  const texts: string[] = [];
  const toolCalls: LlmToolCall[] = [];
  for (const part of parts) {
    const rec = asRecord(part);
    if (!rec) continue;
    if (typeof rec.text === "string") texts.push(rec.text);
    const fn = asRecord(rec.functionCall) || asRecord(rec.function_call);
    if (fn) {
      toolCalls.push({
        id: asString(fn.id) || `tool-${toolCalls.length + 1}`,
        name: asString(fn.name),
        arguments: asRecord(fn.args) || asRecord(fn.arguments) || {},
      });
    }
  }
  return {
    kind: "llm",
    text: texts.join(""),
    toolCalls: toolCalls.length ? toolCalls : undefined,
    tokens: pickTokens(json),
  };
}

export function parseGeminiSse(buffer: string): string {
  let text = "";
  for (const event of buffer.split("\n\n")) {
    const data = event.split("\n").filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("");
    if (!data) continue;
    try {
      const json = JSON.parse(data) as Record<string, unknown>;
      text += parseGeminiText(json).text;
    } catch {
      /* ignore */
    }
  }
  return text;
}

export async function generateGeminiText(
  transport: GatewayTransport,
  apiKey: string,
  modelId: string,
  request: LlmRequest,
  onDelta?: (text: string) => void,
): Promise<LlmResult> {
  const body = buildGeminiTextBody(request);
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    "Content-Type": "application/json",
  };
  if (onDelta && transport.stream) {
    let acc = "";
    const response = await transport.stream(
      {
        method: "POST",
        path: `/v1beta/models/${encodeURIComponent(modelId)}:streamGenerateContent?alt=sse`,
        headers,
        body,
        stream: true,
      },
      (chunk) => {
        acc += chunk;
        onDelta(parseGeminiSse(acc));
      },
    );
    if (response.json && asRecord(response.json)) return parseGeminiText(asRecord(response.json)!);
    return { kind: "llm", text: parseGeminiSse(acc) };
  }
  const response = await transport.request({
    method: "POST",
    path: `/v1beta/models/${encodeURIComponent(modelId)}:generateContent`,
    headers,
    body,
  });
  const json = asRecord(response.json) || {};
  if (response.status >= 400) {
    throw new AppError("upstream_error", asString(asRecord(json.error)?.message) || "文本生成失败");
  }
  return parseGeminiText(json);
}
