import { forwardRef, type AnchorHTMLAttributes, type MouseEvent } from "react";
import { navigate, toHash } from "./router";

type Props = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & { href: string | { pathname?: string }; prefetch?: boolean; replace?: boolean; scroll?: boolean };

const Link = forwardRef<HTMLAnchorElement, Props>(function Link({ href, prefetch: _p, replace, scroll: _s, onClick, ...rest }, ref) {
  const h = typeof href === "string" ? href : href.pathname ?? "/";
  const internal = toHash(h).startsWith("#");
  return (
    <a
      ref={ref}
      href={toHash(h)}
      onClick={(e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        if (e.defaultPrevented || !internal || rest.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        navigate(h, replace);
      }}
      {...rest}
    />
  );
});
export default Link;
