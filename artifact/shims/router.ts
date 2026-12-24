/** Hash router for the static preview: "#/coach?q=x" is the page "/coach". */
import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
function emit() {
  for (const l of listeners) l();
}
if (typeof window !== "undefined") window.addEventListener("hashchange", emit);

export function currentHref() {
  const h = typeof window === "undefined" ? "" : window.location.hash.replace(/^#/, "");
  return h.startsWith("/") ? h : "/";
}
export function currentPath() {
  return currentHref().split("?")[0].split("#")[0] || "/";
}
export function toHash(href: string) {
  if (/^[a-z]+:/i.test(href) || href.startsWith("//")) return href;
  if (href.startsWith("#")) return href;
  return `#${href.startsWith("/") ? href : `/${href}`}`;
}
export function navigate(href: string, replace = false) {
  const target = toHash(href);
  if (!target.startsWith("#")) {
    window.location.href = target;
    return;
  }
  if (replace) window.location.replace(target);
  else window.location.hash = target;
  window.scrollTo(0, 0);
  emit();
}
export function usePath() {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    currentPath,
    () => "/",
  );
}
