import type { ReactNode } from "react";
import { IntlProvider } from "use-intl";
import { ThemeProvider } from "next-themes";
import { MotionConfig } from "framer-motion";
import { Toaster } from "sonner";
import { PageContext } from "~astro/shims/page-context";
import type { Locale } from "@/lib/locales";
import { getMessages } from "./messages";

export interface RootProps {
  locale: Locale;
  /** Next-style pathname: locale prefix included, mount point excluded. */
  path: string;
}

/**
 * What the Next.js root layout's <Providers> gave every page, minus the parts
 * a static, URL-localised site doesn't need (cookie/locale sync, analytics).
 * Each island renders its own Root; stores and messages are module singletons,
 * so islands on one page still share state.
 */
export default function Root({ locale, path, toaster, children }: RootProps & { toaster?: boolean; children: ReactNode }) {
  return (
    <PageContext.Provider value={{ locale, path }}>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
        <IntlProvider locale={locale} messages={getMessages(locale)} timeZone="UTC">
          <MotionConfig reducedMotion="user">{children}</MotionConfig>
          {toaster && <Toaster richColors position="top-right" />}
        </IntlProvider>
      </ThemeProvider>
    </PageContext.Provider>
  );
}
