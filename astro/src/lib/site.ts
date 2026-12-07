import type { Locale } from "@/lib/locales";

/** Languages this build renders. hy is the default and has no URL prefix. */
export const SITE_LOCALES = ["hy", "en", "ru"] as const satisfies readonly Locale[];
export type SiteLocale = (typeof SITE_LOCALES)[number];
export const PREFIXED_LOCALES = SITE_LOCALES.filter((l) => l !== "hy");

/** getStaticPaths entries for pages that live under /[lang]/. */
export const langPaths = () => PREFIXED_LOCALES.map((lang) => ({ params: { lang } }));

export function pagePath(path: string, locale: SiteLocale): string {
  if (locale === "hy") return path;
  return path === "/" ? `/${locale}` : `/${locale}${path}`;
}
