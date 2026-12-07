import { createContext, useContext } from "react";
import { defaultLocale, splitLocalePath, type Locale } from "@/lib/locales";

/** The site's mount point, e.g. "/new" ("" at a domain root). */
export const BASE = (import.meta.env.ASTRO_BASE as string).replace(/\/$/, "");

export interface PageInfo {
  locale: Locale;
  /** Path as Next.js would report it: locale prefix included, base excluded. */
  path: string;
}

export const PageContext = createContext<PageInfo | null>(null);

/** Current page; falls back to the browser location outside an island root. */
export function usePageInfo(): PageInfo {
  const ctx = useContext(PageContext);
  if (ctx) return ctx;
  if (typeof window !== "undefined") {
    const path = stripBase(window.location.pathname);
    return { locale: splitLocalePath(path).locale, path };
  }
  return { locale: defaultLocale, path: "/" };
}

export function stripBase(pathname: string): string {
  if (BASE && pathname.startsWith(BASE)) {
    const rest = pathname.slice(BASE.length);
    return rest === "" ? "/" : rest;
  }
  return pathname;
}

/**
 * Turn an app-relative href ("/tools/x", "/en/tools/x") into a real URL:
 * keep the visitor's locale section and add the mount point. External and
 * relative hrefs pass through.
 */
export function resolveHref(href: string, locale: Locale): string {
  if (typeof href !== "string" || !href.startsWith("/") || href.startsWith("//")) return href;
  if (BASE && (href === BASE || href.startsWith(BASE + "/"))) return href;
  const [pathAndQuery, hash = ""] = href.split("#");
  const [path, query = ""] = pathAndQuery.split("?");
  const first = path.split("/")[1];
  const hasLocale = splitLocalePath(path).locale !== defaultLocale || first === defaultLocale;
  let p = path;
  if (!hasLocale && locale !== defaultLocale) p = p === "/" ? `/${locale}` : `/${locale}${p}`;
  // Directory-style output: every page lives at .../index.html.
  if (!p.endsWith("/") && !/\.[a-z0-9]+$/i.test(p)) p += "/";
  return `${BASE}${p}${query ? `?${query}` : ""}${hash ? `#${hash}` : ""}`;
}
