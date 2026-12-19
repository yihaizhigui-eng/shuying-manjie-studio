import type { GatewayRequest, GatewayResponse, GatewayTransport } from "../providers/types.ts";

function toResponse(payload: { status: number; headers?: Record<string, string>; json?: unknown; text?: string }): GatewayResponse {
  return {
    status: payload.status,
    headers: payload.headers || {},
    json: payload.json,
    text: payload.text,
  };
}

export function createGatewayTransport(getBase: () => string): GatewayTransport {
  return {
    async request(req: GatewayRequest): Promise<GatewayResponse> {
      if (typeof window !== "undefined" && window.shuyingDesktop) {
        const form = req.form
          ? {
              fields: req.form.fields,
              files: req.form.files.map((file) => ({
                fieldName: file.fieldName,
                fileName: file.fileName,
                mimeType: file.mimeType,
                bytes: Array.from(file.bytes),
              })),
            }
          : undefined;
        const response = await window.shuyingDesktop.gatewayRequest({
          method: req.method,
          url: serviceUrl(getBase(), req.path),
          headers: req.headers,
          body: req.body,
          form,
        });
        return toResponse(response);
      }
      return browserGateway(req, getBase());
    },
    async stream(req, onChunk) {
      if (typeof window !== "undefined" && window.shuyingDesktop?.gatewayStream) {
        const response = await window.shuyingDesktop.gatewayStream(
          { method: req.method, url: serviceUrl(getBase(), req.path), headers: req.headers, body: req.body },
          onChunk,
        );
        return toResponse(response);
      }
      const response = await fetch(serviceUrl(getBase(), req.path), { redirect: "error", credentials: "omit",
        method: req.method,
        headers: req.headers,
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
      });
      if (!response.body) return { status: response.status, headers: {}, text: await response.text() };
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let acc = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        acc += decoder.decode(value, { stream: true });
        onChunk(acc);
      }
      return { status: response.status, headers: {}, text: acc, json: tryJson(acc) };
    },
  };
}

async function browserGateway(req: GatewayRequest, base: string): Promise<GatewayResponse> {
  if (req.form) {
    const form = new FormData();
    for (const [key, value] of Object.entries(req.form.fields)) form.append(key, value);
    for (const file of req.form.files) {
      form.append(file.fieldName, new Blob([file.bytes as BlobPart], { type: file.mimeType }), file.fileName);
    }
    const headers = { ...req.headers };
    delete headers["Content-Type"];
    const response = await fetch(serviceUrl(base, req.path), { redirect: "error", credentials: "omit", method: req.method, headers, body: form });
    const json = await safeJson(response);
    return { status: response.status, headers: {}, json };
  }
  const response = await fetch(serviceUrl(base, req.path), { redirect: "error", credentials: "omit",
    method: req.method,
    headers: req.headers,
    body: req.body === undefined ? undefined : JSON.stringify(req.body),
  });
  const json = await safeJson(response);
  return { status: response.status, headers: {}, json };
}

async function safeJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try { return JSON.parse(text); } catch { return { message: text }; }
}

function tryJson(text: string) {
  try { return JSON.parse(text); } catch { return undefined; }
}

export function normalizeBase(value: string) {
  const url = new URL(value.trim());
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:"))
    throw new Error("请使用 HTTPS 或本机 HTTP 地址");
  if (url.username || url.password || url.hash || url.search)
    throw new Error("地址中不能包含凭据、参数或片段");
  return url.origin + url.pathname.replace(/\/+$/, "");
}

export function serviceUrl(base: string, path: string) {
  const root = normalizeBase(base);
  if (!/^\/(?![\/\\])/.test(path)) throw new Error("接口路径无效");
  const prefix = /\/v1$/i.test(root) && /^\/(?:v1(?:beta)?|api\/v3)\//i.test(path) ? root.slice(0, -3) : root;
  const url = new URL(prefix + path);
  if (url.origin !== new URL(root).origin) throw new Error("接口地址不一致");
  return url.toString();
}
