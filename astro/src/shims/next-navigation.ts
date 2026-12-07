import { useMemo, useSyncExternalStore } from "react";
import { resolveHref, usePageInfo } from "./page-context";

export function usePathname(): string {
  return usePageInfo().path;
}

function go(href: string, locale: Parameters<typeof resolveHref>[1], replace = false) {
  const url = resolveHref(href, locale);
  if (href.startsWith("?")) {
    const next = `${window.location.pathname}${href}`;
    if (replace) window.history.replaceState(null, "", next);
    else window.history.pushState(null, "", next);
    window.dispatchEvent(new PopStateEvent("popstate"));
    return;
  }
  if (replace) window.location.replace(url);
  else window.location.assign(url);
}

export function useRouter() {
  const { locale } = usePageInfo();
  return useMemo(
    () => ({
      push: (href: string) => go(href, locale),
      replace: (href: string) => go(href, locale, true),
      back: () => window.history.back(),
      forward: () => window.history.forward(),
      refresh: () => window.location.reload(),
      prefetch: () => {},
    }),
    [locale],
  );
}

const subscribe = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};

/** Query string of the current URL. Empty during the static render. */
export function useSearchParams(): URLSearchParams {
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => "",
  );
  return useMemo(() => new URLSearchParams(search), [search]);
}

export function useParams(): Record<string, string> {
  return {};
}

export function useSelectedLayoutSegment(): string | null {
  return null;
}

export function redirect(href: string): never {
  if (typeof window !== "undefined") window.location.replace(resolveHref(href, "hy"));
  throw new Error(`redirect(${href}) is not supported in the Astro build`);
}

export function notFound(): never {
  throw new Error("notFound() is not supported in the Astro build");
}
