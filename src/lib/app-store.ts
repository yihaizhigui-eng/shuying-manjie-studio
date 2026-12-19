"use client";

/** Compatibility facade. New UI should import focused stores. */

export { useSessionStore } from "./session/session-store.ts";
export { useProjectStore } from "./project/project-store.ts";
export { useUiStore, type AppRoute, type WorkView } from "./ui/ui-store.ts";
export { generateStill, generateShot, generateNode, layoutToCanvas } from "./generation/jobs.ts";
export { sendAgent, toggleSkill, importSkill } from "./agent/run-turn.ts";
