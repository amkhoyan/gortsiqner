import { headers, cookies } from "next/headers";

import {
  LOCALE_COOKIE,
  LOCALE_HEADER,
  defaultLocale,
  isLocale,
  type Locale,
} from "@/lib/locales";
import { buildSeoData } from "@/lib/tool-seo-data";
import { NO_COOKIES, STATIC_EXPORT } from "@/lib/build-target";
import { JsonLdScript } from "@/components/JsonLdScript";
import { SeoLocaleSwitch } from "@/components/tool-seo/seo-locale-switch";
import { ToolSeoView } from "@/components/tool-seo/tool-seo-view";
import s from "@/components/layout/app-shell.module.css";

/**
 * Same resolution order as the root layout, which feeds the client
 * `NextIntlClientProvider`: the middleware's locale header (URL prefix first,
 * then cookie), then the cookie, then the default. `getRequestLocale()` in
 * cluster-chrome is cookie-only and would pick the wrong language on a
 * `/ru/...` URL whose cookie says otherwise.
 */
async function getSeoLocale(): Promise<Locale> {
  const fromHeader = (STATIC_EXPORT ? new Headers() : await headers()).get(LOCALE_HEADER);
  if (isLocale(fromHeader)) return fromHeader;
  const fromCookie = (STATIC_EXPORT ? NO_COOKIES : await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(fromCookie) ? fromCookie : defaultLocale;
}

/**
 * Zone 5 of the tool template: About / How to / Limitations / FAQ / Related,
 * plus the JSON-LD graphs. Rendered here in the request's language. If the
 * language then changes in the browser (the switcher, first-visit detection,
 * and always on the static site, which only builds Armenian pages),
 * `SeoLocaleSwitch` swaps in that language's block from `public/seo-data/`.
 * Each tool's `page.tsx` renders it with an explicit `slug` (the locale route
 * re-exports those same page modules). It is deliberately NOT in a layout or
 * template: those are reused across soft navigations and could not know the
 * slug, whereas a page re-renders for every navigation.
 */
export default async function ToolSeoContent({ slug }: { slug: string }) {
  const locale = await getSeoLocale();
  const built = await buildSeoData(slug, locale);
  if (!built) return null;
  const { data, jsonLd } = built;

  return (
    <div className={s.toolSeoZone}>
      <section
        aria-label={data.labels.section}
        className="mx-auto w-full max-w-4xl px-4 pb-16 pt-10"
        data-testid="tool-seo-content"
        data-seo-content
      >
        {/* JSON-LD structured data */}
        {jsonLd.map((graph, i) => (
          <JsonLdScript key={i} data={graph} />
        ))}

        <SeoLocaleSwitch slug={slug} renderedLocale={locale}>
          <ToolSeoView data={data} />
        </SeoLocaleSwitch>
      </section>
    </div>
  );
}
