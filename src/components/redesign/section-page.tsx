"use client";

/**
 * One catalog section on its own page (/category/<key>): every tool in it,
 * with a filter box. The featured tool and the home-page picks come first.
 */

import { useMemo, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRightIcon, SearchIcon } from "lucide-react";
import { useLocaleHref } from "@/lib/use-locale-href";
import { matchesToolQuery } from "@/lib/tool-search-match";
import { SECTION_BY_KEY, sectionTools, tint, type ToolEntry } from "./catalog";
import { ToolCard } from "./home";
import { useRd } from "./strings";
import h from "./home.module.css";
import s from "./section-page.module.css";

export function SectionPage({ sectionKey }: { sectionKey: string }) {
  const d = useRd();
  const tc = useTranslations("ToolsConfig");
  const href = useLocaleHref();
  const [q, setQ] = useState("");
  const sec = SECTION_BY_KEY.get(sectionKey)!;
  const Icon = sec.icon;

  const ordered = useMemo(() => {
    const list = sectionTools(sec.key);
    const first = [sec.featured, ...sec.picks];
    const rank = (t: ToolEntry) => {
      const i = first.indexOf(t.slug);
      return i === -1 ? first.length : i;
    };
    return list
      .map((t, i) => ({ t, i }))
      .sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i)
      .map((x) => x.t);
  }, [sec]);

  const shown = useMemo(() => {
    const query = q.trim();
    if (!query) return ordered;
    return ordered.filter((t) =>
      matchesToolQuery(
        {
          name: tc(`tools.${t.slug}.name` as never) as string,
          description: tc(`tools.${t.slug}.description` as never) as string,
          category: d.sectionNames[sec.key] ?? "",
          slug: t.slug,
          keywords: t.keywords,
        },
        query
      )
    );
  }, [q, ordered, tc, d, sec.key]);

  return (
    <div className={s.page} style={tint(sec.key)}>
      <nav className={s.crumb} aria-label="breadcrumb">
        <Link href={href("/")}>{d.home}</Link>
        <ChevronRightIcon size={14} aria-hidden className={h.flipRtl} />
        <span aria-current="page">{d.sectionNames[sec.key]}</span>
      </nav>
      <header className={s.head}>
        <span className={s.icon}>
          <Icon size={26} aria-hidden />
        </span>
        <div className={s.headText}>
          <h1 className={s.h1}>{d.sectionNames[sec.key]}</h1>
          <span className={s.count}>{d.toolCount(ordered.length)}</span>
        </div>
        {ordered.length > 6 && (
          <label className={s.filter}>
            <SearchIcon size={17} aria-hidden />
            <span className={s.srOnly}>{d.filterSection}</span>
            <input
              type="search"
              value={q}
              placeholder={d.filterSection}
              onChange={(e) => setQ(e.target.value)}
            />
          </label>
        )}
      </header>
      {shown.length === 0 ? (
        <div className={s.empty}>
          <div className={s.emptyTitle}>{d.noResultsTitle}</div>
          <div>{d.noResultsBody}</div>
        </div>
      ) : (
        <div className={s.grid}>
          {shown.map((t) => (
            <ToolCard key={t.slug} t={t} />
          ))}
        </div>
      )}
    </div>
  );
}
