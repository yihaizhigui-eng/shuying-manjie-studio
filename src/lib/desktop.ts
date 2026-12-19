export function openExternal(url: string) {
  if (typeof window === "undefined") return;
  if (window.shuyingDesktop) {
    void window.shuyingDesktop.openExternal(url);
    return;
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

