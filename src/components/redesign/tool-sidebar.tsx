"use client";

/** Tool page sidebar (board Tool): favorites and recently used tools. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { useFavoritesStore } from "@/store/favorites-store";
import { useRecentToolsStore } from "@/store/recent-tools-store";
import { useLocaleHref } from "@/lib/use-locale-href";
import { splitLocalePath } from "@/lib/locales";
import { BY_HREF, tint, type ToolEntry } from "./catalog";
import { relativeTime, useRd } from "./strings";
import s from "./shell.module.css";

export function ToolSidebar() {
  const d = useRd();
  const tc = useTranslations("ToolsConfig");
  const href = useLocaleHref();
  const { path } = splitLocalePath(usePathname() || "/");
  const current = path.replace(/\/$/, "");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const favorites = useFavoritesStore((st) => st.favorites);
  const recentRaw = useRecentToolsStore((st) => st.recentTools);
  if (!mounted) return <aside className={s.side} />;

  const fav = favorites.map((h) => BY_HREF.get(h)).filter(Boolean) as ToolEntry[];
  const recent = recentRaw
    .filter((r) => r.href !== current)
    .map((r) => ({ t: BY_HREF.get(r.href), at: r.visitedAt }))
    .filter((r) => r.t)
    .slice(0, 6) as { t: ToolEntry; at: number }[];

  const item = (t: ToolEntry, extra?: string) => {
    const Icon = t.icon;
    const active = t.href === current;
    return (
      <Link
        key={t.href}
        href={href(t.href)}
        className={`${s.sideItem} ${active ? s.sideItemActive : ""}`}
        aria-current={active ? "page" : undefined}
        style={tint(t.section)}
      >
        <span className={s.sideIcon}>
          <Icon size={15} aria-hidden />
        </span>
        <span className={s.sideName}>{tc(`tools.${t.slug}.name` as never) as string}</span>
        {extra && <span className={s.sideWhen}>{extra}</span>}
      </Link>
    );
  };

  return (
    <aside className={s.side} aria-label={d.favorites}>
      {fav.length > 0 && (
        <>
          <div className={s.sideHead}>{d.favorites}</div>
          {fav.map((t) => item(t))}
        </>
      )}
      {recent.length > 0 && (
        <>
          <div className={s.sideHead}>{d.recent}</div>
          {recent.map(({ t, at }) => item(t, relativeTime(d, at)))}
        </>
      )}
      {fav.length === 0 && recent.length === 0 && (
        <div className={s.sideEmpty}>{d.favEmptyBody}</div>
      )}
    </aside>
  );
}
