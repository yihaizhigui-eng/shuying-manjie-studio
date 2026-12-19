import type { CSSProperties } from "react";

export const duration = {
  press: 120,
  fast: 200,
  base: 300,
} as const;

export const ease = "cubic-bezier(0.22, 1, 0.36, 1)";

export function fadeUpStyle(delayMs = 0): CSSProperties {
  return {
    animation: `mj-fade-up ${duration.base}ms ${ease} both`,
    animationDelay: `${delayMs}ms`,
  };
}

export function fadeStyle(delayMs = 0): CSSProperties {
  return {
    animation: `mj-fade ${duration.fast}ms ${ease} both`,
    animationDelay: `${delayMs}ms`,
  };
}
