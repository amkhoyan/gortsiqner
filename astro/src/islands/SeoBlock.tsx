import { JsonLdScript } from "@/components/JsonLdScript";
import { ToolSeoView } from "@/components/tool-seo/tool-seo-view";
import type { SeoData } from "@/lib/tool-seo-data";
import s from "@/components/layout/app-shell.module.css";
import Root, { type RootProps } from "./Root";

/**
 * About / How to / FAQ / Related for one tool, rendered to static HTML at
 * build time (no client directive, so it ships no JavaScript). Replaces the
 * Next.js ToolSeoContent server component, which read the locale from request
 * headers; here each language is its own page.
 */
export default function SeoBlock({ data, jsonLd, ...p }: RootProps & { data: SeoData; jsonLd: Record<string, unknown>[] }) {
  return (
    <Root {...p}>
      <div className={s.toolSeoZone}>
        <section
          aria-label={data.labels.section}
          className="mx-auto w-full max-w-4xl px-4 pb-16 pt-10"
          data-testid="tool-seo-content"
          data-seo-content
        >
          {jsonLd.map((graph, i) => (
            <JsonLdScript key={i} data={graph} />
          ))}
          <ToolSeoView data={data} />
        </section>
      </div>
    </Root>
  );
}
