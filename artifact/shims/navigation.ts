import { useMemo } from "react";
import { currentHref, navigate, usePath } from "./router";

export function useRouter() {
  return useMemo(
    () => ({
      push: (href: string) => navigate(href),
      replace: (href: string) => navigate(href, true),
      back: () => window.history.back(),
      forward: () => window.history.forward(),
      refresh: () => {},
      prefetch: () => {},
    }),
    [],
  );
}
export function usePathname() {
  return usePath();
}
export function useSearchParams() {
  usePath();
  const href = currentHref();
  const i = href.indexOf("?");
  return new URLSearchParams(i >= 0 ? href.slice(i + 1) : "");
}
export function redirect(href: string): never {
  navigate(href, true);
  throw new Error("redirect");
}
