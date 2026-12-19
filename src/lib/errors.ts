export type ErrorCode =
  | "unauthorized"
  | "forbidden"
  | "invalid_request"
  | "not_found"
  | "conflict"
  | "disabled"
  | "rate_limited"
  | "upstream_error"
  | "internal";

export type ErrorEnvelope = {
  error: {
    code: ErrorCode;
    message: string;
    retryable: boolean;
  };
};

const RETRYABLE: Partial<Record<ErrorCode, boolean>> = {
  rate_limited: true,
  upstream_error: true,
  internal: true,
};

export function errorEnvelope(
  code: ErrorCode,
  message: string,
  retryable = RETRYABLE[code] ?? false,
): ErrorEnvelope {
  return { error: { code, message, retryable } };
}

export class AppError extends Error {
  readonly code: ErrorCode;
  readonly retryable: boolean;
  readonly status: number;

  constructor(code: ErrorCode, message: string, status = statusFor(code), retryable = RETRYABLE[code] ?? false) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.retryable = retryable;
    this.status = status;
  }

  toEnvelope(): ErrorEnvelope {
    return errorEnvelope(this.code, this.message, this.retryable);
  }
}

export function statusFor(code: ErrorCode): number {
  switch (code) {
    case "unauthorized":
      return 401;
    case "forbidden":
    case "disabled":
      return 403;
    case "invalid_request":
      return 400;
    case "not_found":
      return 404;
    case "conflict":
      return 409;
    case "rate_limited":
      return 429;
    case "upstream_error":
      return 502;
    default:
      return 500;
  }
}

export function isErrorEnvelope(value: unknown): value is ErrorEnvelope {
  if (!value || typeof value !== "object") return false;
  const error = (value as { error?: unknown }).error;
  if (!error || typeof error !== "object") return false;
  const rec = error as Record<string, unknown>;
  return typeof rec.code === "string" && typeof rec.message === "string";
}

export function messageFromUnknown(error: unknown, fallback = "请求失败"): string {
  if (error instanceof AppError) return error.message;
  if (isErrorEnvelope(error)) return error.error.message;
  if (error instanceof TypeError && /fetch/i.test(error.message)) {
    return "请检查模型服务地址、网络和跨域配置。";
  }
  if (error instanceof Error && error.message) {
    if (/shuying-gateway/i.test(error.message)) {
      return "连不上模型服务，请检查网络后重试。";
    }
    if (error.message === "Failed to fetch" || /fetch failed/i.test(error.message)) {
      return "请检查模型服务地址、网络和跨域配置。";
    }
    return error.message;
  }
  return fallback;
}
