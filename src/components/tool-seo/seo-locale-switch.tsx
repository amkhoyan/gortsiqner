"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";

import type { SeoData } from "@/lib/tool-seo-data";
import { ToolSeoView } from "@/components/tool-seo/tool-seo-view";
import { assetPath } from "@/lib/build-target";

/** Where the static build writes per-locale SEO blocks (scripts/build-seo-data.ts). */
const SEO_DATA_BASE = assetPath("/seo-data");

type State =
  | { locale: string; status: "loading" }
  | { locale: string; status: "ready"; data: SeoData | null }
  | { locale: string; status: "missing" };

/**
 * The SEO block is rendered on the server in one language. When the visitor's
 * language differs (always the case for non-Armenian visitors on the static
 * site, where every page is built in Armenian), fetch that language's block
 * and show it instead. The server-rendered block stays in the HTML for
 * crawlers and is what shows when no per-locale file exists (server builds).
 */
export function SeoLocaleSwitch({
  slug,
  renderedLocale,
  children,
}: {
  slug: string;
  renderedLocale: string;
  children: ReactNode;
}) {
  const locale = useLocale();
  const [state, setState] = useState<State | null>(null);

  useEffect(() => {
    if (locale === renderedLocale) return;
    let cancelled = false;
    setState({ locale, status: "loading" });
    fetch(`${SEO_DATA_BASE}/${locale}/${slug}.json`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((json: { data: SeoData | null }) => {
        if (!cancelled) setState({ locale, status: "ready", data: json.data });
      })
      .catch(() => {
        if (!cancelled) setState({ locale, status: "missing" });
      });
    return () => {
      cancelled = true;
    };
  }, [locale, renderedLocale, slug]);

  if (locale === renderedLocale) return <>{children}</>;
  // Until this locale's block is known, show nothing rather than the wrong language.
  if (!state || state.locale !== locale || state.status === "loading") return null;
  if (state.status === "missing") return <>{children}</>;
  // `null` data: no honest prose in this language, so no block.
  return state.data ? <ToolSeoView data={state.data} /> : null;
}
