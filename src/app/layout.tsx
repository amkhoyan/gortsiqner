import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic } from "next/font/google";
import localFont from "next/font/local";
import { cookies, headers } from "next/headers";
import "./globals.css";
import { Providers } from "@/providers/providers";
import {
  type Locale,
  LOCALE_COOKIE,
  LOCALE_HEADER,
  LOCALE_SOURCE_HEADER,
  defaultLocale,
  getDir,
  isLocale,
  ogAlternateLocales,
} from "@/lib/locales";
import { loadMessages } from "@/lib/messages";
import { AdSenseScript } from "@/components/ads/adsense-script";
import { ADSENSE_CLIENT, ADS_ENABLED } from "@/lib/monetization";
import { INDEXABLE, NO_COOKIES, STAGE_LABEL, STATIC_EXPORT } from "@/lib/build-target";

// Gortsikner type system, self-hosted variable fonts (SIL OFL, see
// src/fonts/OFL-FONTS.txt): Bricolage Grotesque (Latin body), Noto Sans
// Armenian (Armenian glyphs), Unbounded (chunky Latin display face). No
// metric-matched fallback font: it would claim Armenian glyphs from a system
// font before Noto Sans Armenian gets a chance.
const bricolage = localFont({
  src: "../fonts/BricolageGrotesque-latin.woff2",
  weight: "200 800",
  variable: "--font-body-latin",
  display: "swap",
  adjustFontFallback: false,
});
const notoArmenian = localFont({
  src: "../fonts/NotoSansArmenian-armenian.woff2",
  weight: "100 900",
  variable: "--font-armenian",
  display: "swap",
  adjustFontFallback: false,
});
const unbounded = localFont({
  src: "../fonts/Unbounded-latin.woff2",
  weight: "200 900",
  variable: "--font-display-latin",
  display: "swap",
  adjustFontFallback: false,
});

// Satoshi (Fontshare/ITF free license, self-hosted) — the wordmark face only.
// Exposed as a variable so exactly one selector opts in (.railWordmark).
const satoshi = localFont({
  src: "../fonts/Satoshi-Bold.woff2",
  weight: "700",
  variable: "--font-satoshi",
  display: "swap",
  preload: false,
});

// Self-hosted at build via next/font — same weights previously loaded from Google Fonts.
const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["100", "200", "300", "400", "500", "600", "700"],
  variable: "--font-ibm-plex-arabic",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Գործիքներ Gortsikner | Անվճար գործիքներ բրաուզերում",
    template: "%s | Գործիքներ",
  },
  description:
    "Անվճար գործիքներ անմիջապես բրաուզերում։ Առանց սերվերների, լիարժեք գաղտնիություն։ Փոխարկեք ֆայլեր, սեղմեք նկարներ, ստեղծեք գաղտնաբառեր և ավելին։",
  keywords: [
    "Գործիքներ",
    "անվճար առցանց գործիքներ",
    "առցանց գործիքներ հայերեն",
    "նկարի սեղմում",
    "նկարի չափափոխում",
    "PDF գործիքներ",
    "PDF միավորել",
    "վիդեոյի սեղմում",
    "գաղտնաբառի գեներատոր",
    "QR կոդի գեներատոր",
    "ֆայլերի փոխարկիչ",
    "Gortsikner",
  ],
  authors: [{ name: "Գործիքներ", url: "https://github.com/amkhoyan/gortsiqner" }],
  creator: "Գործիքներ",
  publisher: "Գործիքներ",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  metadataBase: new URL("https://gortsiqner.xyz"),
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "hy_AM",
    alternateLocale: ogAlternateLocales(),
    url: "https://gortsiqner.xyz",
    title: "Գործիքներ Gortsikner | Անվճար գործիքներ բրաուզերում",
    description:
      "Անվճար գործիքներ անմիջապես բրաուզերում։ Առանց սերվերների, լիարժեք գաղտնիություն։ Փոխարկեք ֆայլեր, սեղմեք նկարներ, ստեղծեք գաղտնաբառեր և ավելին։",
    siteName: "Գործիքներ",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "«Գործիքներ»՝ անվճար գործիքներ անմիջապես բրաուզերում",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Գործիքներ Gortsikner | Անվճար գործիքներ բրաուզերում",
    description:
      "Անվճար գործիքներ անմիջապես բրաուզերում։ Առանց սերվերների, լիարժեք գաղտնիություն։ Փոխարկեք ֆայլեր, սեղմեք նկարներ, ստեղծեք գաղտնաբառեր և ավելին։",
    images: ["/og-image.png"],
  },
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
  category: "technology",
  classification: "Առցանց գործիքներ",
  referrer: "origin-when-cross-origin",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180" }],
    other: [
      {
        rel: "mask-icon",
        url: "/safari-pinned-tab.svg",
        color: "#161615",
      },
    ],
  },
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Gortsikner",
  },
  other: {
    "msapplication-TileColor": "#161615",
    "msapplication-config": "/browserconfig.xml",
    // Lets AdSense verify site ownership without reading the script tag.
    ...(ADS_ENABLED ? { "google-adsense-account": ADSENSE_CLIENT } : {}),
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F3F4F7" },
    { media: "(prefers-color-scheme: dark)", color: "#111321" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // The middleware resolves the locale from the URL prefix (`/es/tools/x`) and
  // falls back to the cookie, so `<html lang>`/`dir` and the SSR'd translations
  // are correct for locale-prefixed URLs — which is what makes them indexable.
  // The cookie read stays as a fallback for any request that bypasses the
  // middleware matcher.
  // The static export has no request: no headers, no cookies, default locale.
  const headerList = STATIC_EXPORT ? new Headers() : await headers();
  const headerLocale = headerList.get(LOCALE_HEADER);
  const localePinned = headerList.get(LOCALE_SOURCE_HEADER) === "path";

  let initialLocale: Locale = defaultLocale;
  if (isLocale(headerLocale)) {
    initialLocale = headerLocale;
  } else {
    const localeCookie = (STATIC_EXPORT ? NO_COOKIES : await cookies()).get(LOCALE_COOKIE)?.value;
    if (isLocale(localeCookie)) initialLocale = localeCookie;
  }

  // Read the active locale's messages here, on the server, and hand them to the
  // client provider as a prop. A client component cannot import them without
  // bundling all of them, and the SSR'd HTML has to be translated — that prose
  // is what crawlers index.
  const initialMessages = await loadMessages(initialLocale);

  return (
    <html
      lang={initialLocale}
      dir={getDir(initialLocale)}
      className={`${ibmPlexSansArabic.variable} ${satoshi.variable} ${bricolage.variable} ${notoArmenian.variable} ${unbounded.variable}`}
      suppressHydrationWarning
    >
      <body>
        <AdSenseScript />
        {STAGE_LABEL && (
          // Visible ribbon so a staging build is never mistaken for production.
          <div style={{ position: "fixed", bottom: 12, left: 12, zIndex: 9999, background: "#1a0b0b", color: "#ffc21a", font: "700 12px/1 ui-monospace,monospace", padding: "8px 12px", borderRadius: 999, letterSpacing: 1, pointerEvents: "none" }}>
            {STAGE_LABEL}
          </div>
        )}
        <Providers
          initialLocale={initialLocale}
          initialMessages={initialMessages}
          localePinned={localePinned}
        >
          {children}
        </Providers>
      </body>
    </html>
  );
}
