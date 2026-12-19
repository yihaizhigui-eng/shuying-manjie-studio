import assert from "node:assert/strict";
import { test } from "vitest";

import { AppError, errorEnvelope, messageFromUnknown } from "../src/lib/errors.ts";

test("error envelope is camelCase and stable", () => {
  const envelope = errorEnvelope("unauthorized", "请先登录");
  assert.deepEqual(envelope, {
    error: { code: "unauthorized", message: "请先登录", retryable: false },
  });
  const err = new AppError("upstream_error", "网关失败");
  assert.equal(err.status, 502);
  assert.equal(err.retryable, true);
});

test("desktop ipc fetch failure does not leak electron invoke text", () => {
  const ipc = new Error("Error invoking remote method 'shuying-gateway': TypeError: fetch failed");
  assert.match(messageFromUnknown(ipc), /模型服务/);
  assert.equal(messageFromUnknown(ipc).includes("invoking remote method"), false);
});
