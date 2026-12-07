import { generateToolMetadata } from "@/lib/metadata";
import type { SiteLocale } from "./site";
import en from "../../../messages/en.json";
import ru from "../../../messages/ru.json";

const TOOL_NAMES: Record<string, Record<string, { name?: string; description?: string }>> = {
  en: (en as any).ToolsConfig.tools,
  ru: (ru as any).ToolsConfig.tools,
};

const SUFFIX = { hy: "Գործիքներ", en: "Gortsiqner", ru: "Gortsiqner" } as const;

/** <title> and description for a tool page in one language. */
export function toolMeta(slug: string, locale: SiteLocale): { title: string; description: string } {
  if (locale === "hy") {
    const m = generateToolMetadata(`/tools/${slug}`) as { title?: string; description?: string };
    return { title: `${m.title ?? slug} | ${SUFFIX.hy}`, description: m.description ?? "" };
  }
  const t = TOOL_NAMES[locale]?.[slug] ?? {};
  const free = locale === "ru" ? "бесплатно в браузере" : "free in your browser";
  return { title: `${t.name ?? slug} (${free}) | ${SUFFIX[locale]}`, description: t.description ?? "" };
}

export function siteTitle(locale: SiteLocale): string {
  return {
    hy: "Գործիքներ Gortsikner | Անվճար գործիքներ բրաուզերում",
    en: "Gortsiqner | Free tools that run in your browser",
    ru: "Gortsiqner | Бесплатные инструменты в браузере",
  }[locale];
}
