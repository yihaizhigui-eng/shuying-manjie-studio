"use client";

import dynamic from "next/dynamic";

const AppRoot = dynamic(() => import("@/components/shell/AppRoot"), { ssr: false });

export default function HomePage() {
  return <AppRoot />;
}
