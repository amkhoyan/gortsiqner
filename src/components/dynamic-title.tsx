"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";

const isArmenian = (locale: string) => locale === "hy" || locale === "hy-x-armglish";

/**
 * Keeps the browser tab title in the language actually on screen.
 *
 * The server (and the static build, which only builds Armenian pages) writes
 * an Armenian title. When another language is active, tool pages get
 * "<tool name in that language> | Gortsikner" and the home page
 * "Gortsikner | <headline>"; every other page at least gets the Latin brand
 * name. A MutationObserver on <title> catches the initial render and every
 * client-side navigation, where Next.js writes a new title.
 */
export function DynamicTitle() {
  const locale = useLocale();
  const pathname = usePathname();
  const tc = useTranslations("ToolsConfig");
  const th = useTranslations("Home");
  // The last title Next.js wrote (not us), so switching back to Armenian can
  // restore it without a reload.
  const sourceTitle = useRef<string | null>(null);
  const lastWritten = useRef<string | null>(null);

  useEffect(() => {
    const slug = pathname?.match(/^\/tools\/([^/]+)/)?.[1];
    const key = slug ? `tools.${slug}.name` : null;
    const toolName = key && tc.has(key as never) ? (tc(key as never) as string) : null;
    const isHome = pathname === "/" || pathname === "";
    const homeHero = isHome && th.has("hero" as never) ? (th("hero" as never) as string) : null;

    const applyLocale = () => {
      const current = document.title;
      if (current !== lastWritten.current) sourceTitle.current = current;
      const source = sourceTitle.current ?? current;

      let next: string;
      if (isArmenian(locale)) {
        // "Գործիքներ Gortsikner" (the home title) must not become "Գործիքներ Գործիքներ".
        next = source.replace(/(Գործիքներ\s+)?Gortsikner/g, "Գործիքներ");
      } else if (toolName) {
        next = `${toolName} | Gortsikner`;
      } else if (homeHero) {
        next = `Gortsikner | ${homeHero}`;
      } else {
        next = source.replace(/Գործիքներ/g, "Gortsikner");
      }
      // Only write when it changes something. Assigning document.title always
      // replaces the <title> text node — even for an identical string — which
      // re-fires this very observer. On pages that set the title after mount
      // (Keep Awake, Pomodoro), an unconditional write turned that into an
      // infinite microtask loop that froze the tab.
      if (next !== current) {
        lastWritten.current = next;
        document.title = next;
      }
    };

    // Apply immediately on locale or page change
    applyLocale();

    // Watch the whole <head>, not one <title>: React/Next replace the <title>
    // element itself after hydration and on navigation, so an observer on the
    // original element goes stale and the Armenian title wins.
    const observer = new MutationObserver(applyLocale);
    observer.observe(document.head, { childList: true, subtree: true, characterData: true });

    return () => observer.disconnect();
  }, [locale, pathname, tc, th]);

  return null;
}
