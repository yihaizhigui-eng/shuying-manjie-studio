"use client";

import { BookOpen, Clapperboard, Folder, Home, UserRound } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { IconButton } from "@/components/ui/IconButton";
import { useUiStore, type AppRoute } from "@/lib/ui/ui-store";
import { AvatarMenu } from "./AvatarMenu";

const ITEMS: Array<{ id: AppRoute; label: string; hint: string; icon: typeof Home }> = [
  { id: "home", label: "首页", hint: "选一种方式开始", icon: Home },
  { id: "works", label: "作品", hint: "打开已有工程", icon: Clapperboard },
  { id: "assets", label: "资产库", hint: "跨作品复用的图和视频", icon: Folder },
  { id: "subjects", label: "主体库", hint: "可 @ 的出镜对象", icon: UserRound },
  { id: "skills", label: "创作技能", hint: "导入、预览与默认启用", icon: BookOpen },
];

export function NavRail() {
  const route = useUiStore((s) => s.route);
  const setRoute = useUiStore((s) => s.setRoute);
  return (
    <aside className="relative z-20 flex h-full w-[76px] shrink-0 flex-col items-center py-5 pl-5 pr-0">
      <button type="button" className="mb-7 transition-transform duration-200 hover:scale-[1.04] active:scale-95" onClick={() => setRoute("home")} aria-label="述影漫界">
        <LogoMark size={40} />
      </button>
      <nav className="flex flex-1 flex-col items-center gap-3">
        {ITEMS.map((item, index) => {
          const Icon = item.icon;
          return (
            <span
              key={item.id}
              style={{ animation: `mj-fade-up 300ms cubic-bezier(0.22, 1, 0.36, 1) both`, animationDelay: `${index * 40}ms` }}
            >
              <IconButton
                label={item.label}
                hint={item.hint}
                active={route === item.id}
                onClick={() => setRoute(item.id)}
              >
                <Icon size={18} strokeWidth={1.6} />
              </IconButton>
            </span>
          );
        })}
      </nav>
      <AvatarMenu />
    </aside>
  );
}
