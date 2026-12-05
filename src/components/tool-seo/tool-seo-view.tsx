import Link from "next/link";
import {
  ArrowRightIcon,
  HelpCircleIcon,
  ListChecksIcon,
  ScaleIcon,
} from "lucide-react";

import { getAllTools } from "@/lib/tools-config";
import type { SeoData } from "@/lib/tool-seo-data";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SeoFaq } from "@/components/tool-seo/seo-faq";

/**
 * Markup of the tool SEO block from already-resolved, already-translated data.
 * No server-only imports, so the server component and the client-side
 * language switch (`SeoLocaleSwitch`) render the exact same thing.
 */
export function ToolSeoView({ data }: { data: SeoData }) {
  const allTools = getAllTools();
  const { labels } = data;

  return (
    <div className="flex flex-col gap-6">
      {/* About / how it works */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">{labels.about}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm leading-relaxed text-muted-foreground">
          {data.intro.map((p, i) => (
            <p key={i}>{p}</p>
          ))}

          {/* Why this one runs on your device. Nested surface for emphasis —
              no single-edge accent rules. */}
          {data.whyClientSide && (
            <div
              className="rounded-lg bg-muted/50 p-4"
              data-testid="tool-seo-why-client-side"
            >
              <h3 className="mb-1.5 text-sm font-medium text-foreground">
                {labels.whyClientSide}
              </h3>
              <p>{data.whyClientSide}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* How to use (steps) */}
      {data.steps && data.steps.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <ListChecksIcon className="size-5 shrink-0 text-muted-foreground" />
              {labels.howTo}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="flex list-decimal flex-col gap-2 ps-5 text-sm text-muted-foreground marker:text-muted-foreground/70">
              {data.steps.map((step, i) => (
                <li key={i} className="ps-1">
                  {step}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      )}

      {/* Limitations — prose only, never structured data. */}
      {data.limitations && data.limitations.length > 0 && (
        <Card data-testid="tool-seo-limitations">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <ScaleIcon className="size-5 shrink-0 text-muted-foreground" />
              {labels.limitations}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex list-disc flex-col gap-2 ps-5 text-sm leading-relaxed text-muted-foreground marker:text-muted-foreground/70">
              {data.limitations.map((item, i) => (
                <li key={i} className="ps-1">
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {/* FAQ */}
      {data.faq.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <HelpCircleIcon className="size-5 shrink-0 text-muted-foreground" />
              {labels.faq}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <SeoFaq faq={data.faq} />
          </CardContent>
        </Card>
      )}

      {/* Related tools — internal links */}
      {data.related.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">{labels.related}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {data.related.map((rel) => {
                const Icon = allTools.find((t) => t.href === rel.toolHref)?.icon;
                return (
                  <li key={rel.href}>
                    <Link
                      href={rel.href}
                      className="group flex items-center gap-3 rounded-lg border bg-card p-3 text-sm transition-colors hover:bg-accent"
                    >
                      {Icon && (
                        <Icon className="size-4 shrink-0 text-muted-foreground" />
                      )}
                      <span className="flex-1 font-medium">{rel.name}</span>
                      <ArrowRightIcon className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 rtl:rotate-180" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
