"use client";

import { Settings } from "lucide-react";
import { IconButton } from "@/components/ui/IconButton";
import { useUiStore } from "@/lib/ui/ui-store";

export function AvatarMenu() {
  const setRoute = useUiStore((s) => s.setRoute);
  const route = useUiStore((s) => s.route);
  return <IconButton label="设置" hint="服务商、模型与本机资料" active={route === "settings"}
    onClick={() => setRoute("settings")}><Settings size={18} /></IconButton>;
}
