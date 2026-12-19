import type { Metadata } from "next";
import "./globals.css";
import "reactflow/dist/style.css";

export const metadata: Metadata = {
  title: "述影漫界",
  description: "用编剧方法把故事写成可拍摄的剧本与分镜",
  icons: {
    icon: "/brand/logo-mark.svg",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN" className="dark h-full">
      <body className="mj-app h-full">{children}</body>
    </html>
  );
}
