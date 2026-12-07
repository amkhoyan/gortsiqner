import { forwardRef, type AnchorHTMLAttributes, type ReactNode } from "react";
import { resolveHref, usePageInfo } from "./page-context";

type Href = string | { pathname?: string; query?: Record<string, string>; hash?: string };

export interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> {
  href: Href;
  children?: ReactNode;
  prefetch?: boolean | null;
  replace?: boolean;
  scroll?: boolean;
  shallow?: boolean;
  locale?: string | false;
  legacyBehavior?: boolean;
  passHref?: boolean;
}

function toString(href: Href): string {
  if (typeof href === "string") return href;
  const q = href.query ? `?${new URLSearchParams(href.query)}` : "";
  return `${href.pathname ?? ""}${q}${href.hash ? `#${href.hash}` : ""}`;
}

/** next/link stand-in: a plain <a>. Full page loads are fine for a static site. */
const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { href, prefetch: _p, replace: _r, scroll: _s, shallow: _sh, locale: _l, legacyBehavior: _lb, passHref: _ph, ...rest },
  ref,
) {
  const { locale } = usePageInfo();
  return <a ref={ref} href={resolveHref(toString(href), locale)} {...rest} />;
});

export default Link;
