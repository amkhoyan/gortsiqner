"use client";

/**
 * The one sidebar for the redesign, on the home page and on every tool page:
 * favorites, recent tools, the catalog sections and the privacy note.
 *
 * Desktop: a sticky column beside the page; the header's panel button hides
 * or shows it and the choice is remembered (bt_sidebar). Phones (<= 960px):
 * the same button opens it as a slide-over drawer.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { HistoryIcon, SettingsIcon, ShieldCheckIcon, StarIcon, XIcon } from "lucide-react";
import { useFavoritesStore } from "@/store/favorites-store";
import { useRecentToolsStore } from "@/store/recent-tools-store";
import { useSidebarStore } from "@/store/sidebar-store";
import { useLocaleHref } from "@/lib/use-locale-href";
import { splitLocalePath } from "@/lib/locales";
import { SECTIONS, BY_HREF, sectionTools, tint, type ToolEntry } from "./catalog";
import { relativeTime, useRd } from "./strings";
import s from "./sidebar.module.css";

export function AppSidebar({ variant }: { variant: "home" | "tool" }) {
  const d = useRd();
  const tc = useTranslations("ToolsConfig");
  const href = useLocaleHref();
  const pathname = usePathname() || "/";
  const current = splitLocalePath(pathname).path.replace(/\/$/, "");
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const favorites = useFavoritesStore((st) => st.favorites);
  const recentRaw = useRecentToolsStore((st) => st.recentTools);
  const open = useSidebarStore((st) => st.open);
  const drawerOpen = useSidebarStore((st) => st.drawerOpen);
  const closeDrawer = useSidebarStore((st) => st.closeDrawer);

  // Close the drawer on navigation and on Escape.
  useEffect(() => closeDrawer(), [pathname, closeDrawer]);
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen, closeDrawer]);

  const fav = mounted ? (favorites.map((h) => BY_HREF.get(h)).filter(Boolean) as ToolEntry[]) : [];
  const recent = mounted
    ? (recentRaw
        .filter((r) => r.href !== current)
        .map((r) => ({ t: BY_HREF.get(r.href), at: r.visitedAt }))
        .filter((r) => r.t)
        .slice(0, 6) as { t: ToolEntry; at: number }[])
    : [];

  // On the home page sections are anchors on this page; elsewhere they lead home.
  const sectionHref = (key: string) =>
    variant === "home" ? `#sec-${key}` : `${href("/")}#sec-${key}`;

  const toolItem = (t: ToolEntry, extra?: string) => {
    const Icon = t.icon;
    const active = t.href === current;
    return (
      <Link
        key={t.href}
        href={href(t.href)}
        className={`${s.item} ${active ? s.itemActive : ""}`}
        aria-current={active ? "page" : undefined}
        style={tint(t.section)}
      >
        <span className={s.icon}>
          <Icon size={15} aria-hidden />
        </span>
        <span className={s.grow}>{tc(`tools.${t.slug}.name` as never) as string}</span>
        {extra && <span className={s.meta}>{extra}</span>}
      </Link>
    );
  };

  return (
    <>
      {drawerOpen && (
        <button
          type="button"
          className={s.backdrop}
          aria-label={d.sidebarHide}
          onClick={closeDrawer}
        />
      )}
      <nav
        id="app-sidebar"
        className={s.side}
        aria-label={d.sections}
        data-open={!mounted || open ? "true" : "false"}
        data-drawer-open={drawerOpen ? "true" : "false"}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) closeDrawer();
        }}
      >
        <div className={s.drawerHead}>
          <span className={s.drawerTitle}>{d.sections}</span>
          <button type="button" className={s.close} aria-label={d.sidebarHide} onClick={closeDrawer}>
            <XIcon size={18} aria-hidden />
          </button>
        </div>

        {variant === "home" ? (
          <>
            <a href="#favorites" className={s.link}>
              <StarIcon size={18} className={s.star} fill="currentColor" aria-hidden />
              <span className={s.grow}>{d.favorites}</span>
              <span className={s.meta}>{fav.length}</span>
            </a>
            <a href="#recent" className={s.link}>
              <HistoryIcon size={18} aria-hidden />
              <span className={s.grow}>{d.recent}</span>
              <span className={s.meta}>{mounted ? recentRaw.filter((r) => BY_HREF.has(r.href)).length : 0}</span>
            </a>
          </>
        ) : (
          <>
            {fav.length > 0 && (
              <>
                <div className={s.head}>{d.favorites}</div>
                {fav.map((t) => toolItem(t))}
              </>
            )}
            {recent.length > 0 && (
              <>
                <div className={s.head}>{d.recent}</div>
                {recent.map(({ t, at }) => toolItem(t, relativeTime(d, at)))}
              </>
            )}
            {mounted && fav.length === 0 && recent.length === 0 && (
              <div className={s.empty}>{d.favEmptyBody}</div>
            )}
          </>
        )}

        <div className={s.rule} />
        <div className={s.head}>{d.sections}</div>
        {SECTIONS.map((sec) => {
          const Icon = sec.icon;
          return (
            <a key={sec.key} href={sectionHref(sec.key)} className={s.item} style={tint(sec.key)}>
              <span className={s.icon}>
                <Icon size={15} aria-hidden />
              </span>
              <span className={s.grow}>{d.sectionNames[sec.key]}</span>
              <span className={s.meta}>{sectionTools(sec.key).length}</span>
            </a>
          );
        })}
        <div className={s.rule} />
        <Link
          href={href("/settings")}
          className={`${s.link} ${current === "/settings" ? s.itemActive : ""}`}
          aria-current={current === "/settings" ? "page" : undefined}
        >
          <SettingsIcon size={18} aria-hidden />
          <span className={s.grow}>{d.settings}</span>
        </Link>
        <div className={s.privacy}>
          <ShieldCheckIcon size={18} aria-hidden className={s.privacyIcon} />
          <span>{d.privacy}</span>
        </div>
      </nav>
    </>
  );
}
