"use client";

/**
 * Redesign home (board Main, phone layout from board Mobile): favorites,
 * recently used, then one section per category with a featured tool that has
 * a live preview and four picks. "All" expands the section in place.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRightIcon, HistoryIcon, ShieldCheckIcon, StarIcon } from "lucide-react";
import { useFavoritesStore } from "@/store/favorites-store";
import { useRecentToolsStore } from "@/store/recent-tools-store";
import { useLocaleHref } from "@/lib/use-locale-href";
import { SECTIONS, BY_SLUG, BY_HREF, sectionTools, tint, type ToolEntry, type SectionDef } from "./catalog";
import { relativeTime, useRd } from "./strings";
import { FeaturedPreview } from "./previews";
import s from "./home.module.css";

function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}

export function StarButton({ href, size = 20, className }: { href: string; size?: number; className?: string }) {
  const d = useRd();
  const mounted = useMounted();
  const { favorites, toggleFavorite } = useFavoritesStore();
  const on = mounted && favorites.includes(href);
  return (
    <button
      type="button"
      className={`${s.star} ${on ? s.starOn : ""} ${className ?? ""}`}
      aria-pressed={on}
      aria-label={on ? d.removeFav : d.addFav}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toggleFavorite(href);
      }}
    >
      <StarIcon size={size} aria-hidden fill={on ? "currentColor" : "none"} />
    </button>
  );
}

function Sidebar({ favCount, recentCount }: { favCount: number; recentCount: number }) {
  const d = useRd();
  return (
    <nav className={s.side} aria-label={d.sections}>
      <a href="#favorites" className={`${s.sideLink} ${s.sideX}`}>
        <StarIcon size={18} className={s.sideStar} fill="currentColor" aria-hidden />
        <span className={s.grow}>{d.favorites}</span>
        <span className={s.sideCount}>{favCount}</span>
      </a>
      <a href="#recent" className={`${s.sideLink} ${s.sideX}`}>
        <HistoryIcon size={18} aria-hidden />
        <span className={s.grow}>{d.recent}</span>
        <span className={s.sideCount}>{recentCount}</span>
      </a>
      <div className={`${s.sideRule} ${s.sideX}`} />
      <div className={`${s.sideHead} ${s.sideX}`}>{d.sections}</div>
      {SECTIONS.map((sec) => {
        const Icon = sec.icon;
        return (
          <a key={sec.key} href={`#sec-${sec.key}`} className={s.sideCat} style={tint(sec.key)}>
            <span className={s.sideCatIcon}>
              <Icon size={15} aria-hidden />
            </span>
            <span className={s.grow}>{d.sectionNames[sec.key]}</span>
            <span className={`${s.sideCount} ${s.sideX}`}>{sectionTools(sec.key).length}</span>
          </a>
        );
      })}
      <div className={`${s.privacy} ${s.sideX}`}>
        <ShieldCheckIcon size={18} aria-hidden className={s.privacyIcon} />
        <span>{d.privacy}</span>
      </div>
    </nav>
  );
}

function MobileChips() {
  const d = useRd();
  return (
    <nav className={s.chips} aria-label={d.sections}>
      {SECTIONS.map((sec) => {
        const Icon = sec.icon;
        return (
          <a key={sec.key} href={`#sec-${sec.key}`} className={s.chip} style={tint(sec.key)}>
            <span className={s.chipIcon}>
              <Icon size={14} aria-hidden />
            </span>
            {d.sectionNames[sec.key]}
          </a>
        );
      })}
    </nav>
  );
}

function Favorites({ items }: { items: ToolEntry[] }) {
  const d = useRd();
  const tc = useTranslations("ToolsConfig");
  const href = useLocaleHref();
  return (
    <section id="favorites" aria-labelledby="fav-h" className={s.anchor}>
      <div className={s.favHead}>
        <h1 id="fav-h" className={s.h1}>
          {d.favorites}
        </h1>
        <span className={s.hint}>{d.favoritesHint}</span>
        <span className={s.mobileCount}>{items.length}</span>
      </div>
      {items.length === 0 ? (
        <div className={s.favEmpty}>
          <StarIcon size={22} aria-hidden className={s.favEmptyStar} />
          <div>
            <div className={s.favEmptyTitle}>{d.favEmptyTitle}</div>
            <div className={s.favEmptyBody}>{d.favEmptyBody}</div>
          </div>
        </div>
      ) : (
        <div className={s.favGrid}>
          {items.map((t) => {
            const Icon = t.icon;
            return (
              <div key={t.href} className={s.favCard} style={tint(t.section)}>
                <span className={s.tile34}>
                  <Icon size={18} aria-hidden />
                </span>
                <Link href={href(t.href)} className={s.favName}>
                  {tc(`tools.${t.slug}.name` as never) as string}
                </Link>
                <StarButton href={t.href} size={18} className={s.favStar} />
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function Recent({ items }: { items: { tool: ToolEntry; at: number }[] }) {
  const d = useRd();
  const tc = useTranslations("ToolsConfig");
  const href = useLocaleHref();
  const clear = useRecentToolsStore((st) => st.clearRecentTools);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);
  if (items.length === 0) return null;
  return (
    <section id="recent" aria-labelledby="rec-h" className={s.anchor}>
      <div className={s.recHead}>
        <h2 id="rec-h" className={s.h2small}>
          <span className={s.deskOnly}>{d.recentlyUsed}</span>
          <span className={s.mobOnly}>{d.recent}</span>
        </h2>
        <button type="button" className={s.clear} onClick={clear}>
          {d.clearHistory}
        </button>
      </div>
      <div className={s.recRow}>
        {items.map(({ tool: t, at }) => {
          const Icon = t.icon;
          return (
            <Link key={t.href} href={href(t.href)} className={s.recPill} style={tint(t.section)}>
              <span className={s.tile32}>
                <Icon size={17} aria-hidden />
              </span>
              <span className={s.recName}>{tc(`tools.${t.slug}.name` as never) as string}</span>
              <span className={s.recWhen}>{relativeTime(d, at, now)}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function ToolCard({ t }: { t: ToolEntry }) {
  const tc = useTranslations("ToolsConfig");
  const href = useLocaleHref();
  const Icon = t.icon;
  return (
    <div className={s.toolCard} style={tint(t.section)}>
      <div className={s.toolTop}>
        <span className={s.tile44}>
          <Icon size={22} aria-hidden />
        </span>
        <StarButton href={t.href} />
      </div>
      <Link href={href(t.href)} className={s.toolLink}>
        <span className={s.toolName}>{tc(`tools.${t.slug}.name` as never) as string}</span>
        <span className={s.toolDesc}>{tc(`tools.${t.slug}.description` as never) as string}</span>
      </Link>
    </div>
  );
}

function FeatureCard({ t }: { t: ToolEntry }) {
  const tc = useTranslations("ToolsConfig");
  const href = useLocaleHref();
  const Icon = t.icon;
  return (
    <article className={s.feat} style={tint(t.section)}>
      <div className={s.featHead}>
        <span className={s.tile46}>
          <Icon size={24} aria-hidden />
        </span>
        <div className={s.grow}>
          <h3 className={s.featName}>
            <Link href={href(t.href)}>{tc(`tools.${t.slug}.name` as never) as string}</Link>
          </h3>
          <p className={s.featDesc}>{tc(`tools.${t.slug}.description` as never) as string}</p>
        </div>
        <StarButton href={t.href} />
      </div>
      <div className={s.featBody}>
        <FeaturedPreview slug={t.slug} href={href(t.href)} />
      </div>
    </article>
  );
}

function Section({ sec }: { sec: SectionDef }) {
  const d = useRd();
  const [all, setAll] = useState(false);
  const list = sectionTools(sec.key);
  const featured = BY_SLUG.get(sec.featured) ?? list[0];
  const picks = sec.picks.map((p) => BY_SLUG.get(p)).filter(Boolean) as ToolEntry[];
  const shown = new Set([featured.slug, ...picks.map((p) => p.slug)]);
  const rest = list.filter((t) => !shown.has(t.slug));
  const Icon = sec.icon;
  return (
    <section id={`sec-${sec.key}`} aria-labelledby={`h-${sec.key}`} className={s.anchor}>
      <div className={s.secHead}>
        <div className={s.secTitle} style={tint(sec.key)}>
          <span className={s.tile36}>
            <Icon size={19} aria-hidden />
          </span>
          <h2 id={`h-${sec.key}`} className={s.h2}>
            {d.sectionNames[sec.key]}
          </h2>
          <span className={s.secCount}>
            <span className={s.deskOnly}>{d.toolCount(list.length)}</span>
            <span className={s.mobOnly}>{list.length}</span>
          </span>
        </div>
        {rest.length > 0 && (
          <button
            type="button"
            className={s.allBtn}
            aria-expanded={all}
            onClick={() => setAll((v) => !v)}
          >
            {all ? d.less : d.all}
            <ChevronRightIcon size={16} aria-hidden className={all ? s.chevUp : undefined} />
          </button>
        )}
      </div>
      <div className={s.catGrid}>
        <FeatureCard t={featured} />
        {picks.map((t) => (
          <ToolCard key={t.slug} t={t} />
        ))}
      </div>
      {all && (
        <div className={s.restGrid}>
          {rest.map((t) => (
            <ToolCard key={t.slug} t={t} />
          ))}
        </div>
      )}
    </section>
  );
}

export function RedesignHome() {
  const mounted = useMounted();
  const favorites = useFavoritesStore((st) => st.favorites);
  const recentRaw = useRecentToolsStore((st) => st.recentTools);
  const fav = mounted ? (favorites.map((h) => BY_HREF.get(h)).filter(Boolean) as ToolEntry[]) : [];
  const recent = mounted
    ? (recentRaw
        .map((r) => ({ tool: BY_HREF.get(r.href), at: r.visitedAt }))
        .filter((r) => r.tool) as { tool: ToolEntry; at: number }[])
    : [];

  return (
    <div className={s.page}>
      <Sidebar favCount={fav.length} recentCount={recent.length} />
      <div className={s.main}>
        <Favorites items={fav} />
        <Recent items={recent} />
        <MobileChips />
        {SECTIONS.map((sec) => (
          <Section key={sec.key} sec={sec} />
        ))}
      </div>
    </div>
  );
}
