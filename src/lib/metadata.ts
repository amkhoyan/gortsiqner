import { Metadata } from "next";
import { findToolByHref } from "./tools-config";
import { getSeoOverride } from "./seo-overrides";
import { hreflangLanguages, ogAlternateLocales, getLocaleConfig, defaultLocale } from "./locales";
import { BRAND_NAME, SOURCE_URL } from "./brand";
import hyMessages from "../../messages/hy.json";
import { INDEXABLE } from "@/lib/build-target";

/* Unprefixed routes serve the default locale (Armenian), so their metadata is
   Armenian too. English metadata lives on the /en/… routes (locale-metadata.ts),
   which is also where the English-only SEO overrides apply. */
const HY_TOOLS = (hyMessages as { ToolsConfig: { tools: Record<string, { name?: string; description?: string }> } }).ToolsConfig.tools;
const OG_LOCALE = getLocaleConfig(defaultLocale).ogLocale;
const ORG = [{ name: BRAND_NAME, url: SOURCE_URL }];

export function generateToolMetadata(href: string): Metadata {
  const tool = findToolByHref(href);

  if (!tool) {
    return {
      title: "Գործիքը չի գտնվել",
      description: "Պահանջվող գործիքը չի գտնվել։",
      robots: { index: false, follow: true },
    };
  }

  const baseUrl = "https://gortsiqner.xyz";
  const toolUrl = `${baseUrl}${href}`;

  // Short, natural title: tool name + a genuine differentiator (client-side,
  // no signup needed). The site-name suffix is appended by the root layout's
  // title template, so this stays well under typical SERP truncation.
  const slug = href.split("/tools/")[1]?.split("/")[0] ?? "";
  const hy = HY_TOOLS[slug] ?? {};
  const isArmenian = defaultLocale === "hy" && !!hy.name;
  const override = isArmenian ? undefined : getSeoOverride(slug);
  const name = hy.name || tool.name;
  const description = hy.description || tool.description;
  const seoTitle = isArmenian
    ? `${name} — անվճար առցանց գործիք`
    : override?.title ?? `${tool.name} - Free Browser Tool`;

  // Description is the tool's own copy plus one brief, honest clause. Not
  // every tool runs fully offline (e.g. Currency Converter fetches live
  // exchange rates), so the claim is conditioned on `onDevice`.
  const runsOnDevice = tool.onDevice !== false;
  const templatedDescription = isArmenian
    ? runsOnDevice
      ? `${description} Անվճար է, առանց գրանցման և առանց ֆայլերի վերբեռնման։`
      : `${description} Անվճար է և առանց գրանցման։`
    : runsOnDevice
      ? `${tool.description} Free, with no signup or uploads.`
      : `${tool.description} Free, with no signup required.`;
  const seoDescription = override?.description ?? templatedDescription;

  return {
    title: seoTitle,
    description: seoDescription,
    authors: ORG,
    creator: BRAND_NAME,
    publisher: BRAND_NAME,
    robots: {
      index: INDEXABLE,
      follow: INDEXABLE,
      googleBot: {
        index: INDEXABLE,
        follow: INDEXABLE,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      type: "website",
      locale: OG_LOCALE,
      alternateLocale: ogAlternateLocales(),
      url: toolUrl,
      title: seoTitle,
      description: seoDescription,
      siteName: BRAND_NAME,
      // Fallback card. Where the file-based `opengraph-image.tsx` exists
      // (server build) it takes priority over this config value; the static
      // build has no per-tool images, so this is what gets shared there.
      images: [{ url: `${baseUrl}/og-image.png`, width: 1200, height: 630, alt: BRAND_NAME }],
    },
    twitter: {
      card: "summary_large_image",
      title: seoTitle,
      description: seoDescription,
      // Overridden by the file-based `twitter-image.tsx` where it exists.
      images: [`${baseUrl}/og-image.png`],
    },
    alternates: {
      canonical: toolUrl,
      // Real, reciprocal hreflang: English at this unprefixed URL and every
      // other locale at its own `/{code}/tools/…` URL. Each alternate is a
      // distinct page that returns 200.
      languages: hreflangLanguages(href),
    },
    category: "technology",
  };
}

export function generatePageMetadata(
  title: string,
  description: string,
  path: string = ""
): Metadata {
  const baseUrl = "https://gortsiqner.xyz";
  const pageUrl = `${baseUrl}${path}`;

  // Callers already pass a complete, page-specific title/description (see
  // src/app/gh, /coffee, /x, /privacy, /terms) — no boilerplate appended
  // here. The root layout's title template still adds the site-name suffix.
  const seoPageTitle = title;
  const seoPageDescription = description;

  return {
    title: seoPageTitle,
    description: seoPageDescription,
    authors: ORG,
    creator: BRAND_NAME,
    publisher: BRAND_NAME,
    robots: {
      index: INDEXABLE,
      follow: INDEXABLE,
      googleBot: {
        index: INDEXABLE,
        follow: INDEXABLE,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    openGraph: {
      type: "website",
      locale: OG_LOCALE,
      alternateLocale: ogAlternateLocales(),
      url: pageUrl,
      title: seoPageTitle,
      description: seoPageDescription,
      siteName: BRAND_NAME,
      images: [
        {
          url: "/og-image.png",
          width: 1200,
          height: 630,
          alt: seoPageTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: seoPageTitle,
      description: seoPageDescription,
      images: ["/og-image.png"],
    },
    alternates: {
      canonical: pageUrl,
    },
    category: "technology",
  };
}
