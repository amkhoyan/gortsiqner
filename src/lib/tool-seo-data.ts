import { createTranslator } from "next-intl";

import type { Locale } from "@/lib/locales";
import { loadMessages } from "@/lib/messages";
import { resolveSeoBlock, type CatalogueTranslator } from "@/lib/tool-seo";

/**
 * The tool SEO block (zone 5) as plain JSON: every string already in the
 * target language, nothing that can't be serialised. The server renders it
 * directly; the static build also writes one file per (locale, slug) to
 * `public/seo-data/` so the block can switch language in the browser, where
 * there is no server to re-render it (see `SeoLocaleSwitch`).
 */
export interface SeoData {
  labels: {
    section: string;
    about: string;
    howTo: string;
    faq: string;
    whyClientSide: string;
    limitations: string;
    related: string;
  };
  intro: string[];
  whyClientSide?: string;
  steps?: string[];
  limitations?: string[];
  faq: { q: string; a: string }[];
  /** `toolHref` is the unprefixed /tools/x path, used to look up the icon. */
  related: { href: string; toolHref: string; name: string }[];
}

export async function buildSeoData(
  slug: string,
  locale: Locale
): Promise<{ data: SeoData; jsonLd: Record<string, unknown>[] } | null> {
  const messages = await loadMessages(locale);
  const t = createTranslator({ locale, messages, namespace: "ToolSeo" });
  const tcRaw = createTranslator({ locale, messages, namespace: "ToolsConfig" });
  // next-intl types keys as the literal message paths; the catalogue keys are
  // built from slugs at runtime, so adapt to a string-keyed translator.
  const tc: CatalogueTranslator = Object.assign(
    (key: string) => tcRaw(key as never) as string,
    { has: (key: string) => tcRaw.has(key as never) }
  );

  const block = resolveSeoBlock({ slug, locale, tc });
  if (!block) return null;
  const { tool, content, jsonLd, related } = block;

  return {
    jsonLd,
    data: {
      labels: {
        section: t("sectionLabel"),
        about: t("aboutTitle", { tool: tool.name }),
        howTo: t("howToTitle", { tool: tool.name }),
        faq: t("faqTitle"),
        whyClientSide: t("whyClientSideTitle"),
        limitations: t("limitationsTitle"),
        related: t("relatedTitle"),
      },
      intro: content.intro
        .split("\n\n")
        .map((p) => p.trim())
        .filter(Boolean),
      whyClientSide: content.whyClientSide || undefined,
      steps: content.steps?.length ? content.steps : undefined,
      limitations: content.limitations?.length ? content.limitations : undefined,
      faq: content.faq,
      related: related.map((r) => ({
        href: r.href,
        toolHref: r.toolHref,
        name: r.name,
      })),
    },
  };
}
