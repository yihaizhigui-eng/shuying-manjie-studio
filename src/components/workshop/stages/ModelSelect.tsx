"use client";

import { useMemo } from "react";
import { Select } from "@/components/ui/Select";
import { displayModelName, enabledModels } from "@/lib/providers/types";
import { useSessionStore } from "@/lib/session/session-store";

export function ModelSelect({ kind }: { kind: "image" | "video" }) {
  const models = useSessionStore((s) => s.models);
  const current = useSessionStore((s) => (kind === "image" ? s.imageModelId : s.videoModelId));
  const setDefaultModel = useSessionStore((s) => s.setDefaultModel);
  const options = useMemo(() => {
    const list = enabledModels(models, kind).map((model) => ({
      value: model.id,
      label: displayModelName(model),
    }));
    if (current && !list.some((item) => item.value === current)) {
      list.unshift({ value: current, label: current });
    }
    return list;
  }, [models, kind, current]);
  return (
    <Select
      className="max-w-[240px]"
      value={current}
      options={options}
      placeholder={kind === "image" ? "选择图像模型" : "选择视频模型"}
      onChange={(id) => void setDefaultModel(kind, id)}
    />
  );
}
