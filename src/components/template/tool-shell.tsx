"use client";

/**
 * Five-zone tool template (spec §3). Every one of the 137 tools adopts this in
 * the R2 migration batches; a tool renders its primary surface as the children
 * and hands the shell its translated strings + a single primary action:
 *
 *   <ToolShell
 *     slug="image-compression"          // resolves category, colours, crumb, related
 *     title={t("title")}                 // verb-first tool title (the page <h1>)
 *     sub={t("sub")}                     // shell appends Template.onDevicePromise
 *                                         // (or Template.networkNote when the
 *                                         // tools-config entry sets onDevice: false)
 *     controls={<Quality … />}           // zone 4 — ControlsBar children
 *     primaryAction={{ label, onClick, disabled }}  // single dark pill, end-aligned
 *   >
 *     {stage}                            // zone 3 — the tool's primary surface
 *   </ToolShell>
 *
 * Zones: 1 Crumb (mono CATEGORY eyebrow in its chip fg) → 2 Title+sub
 * (sub always ends with the on-device promise, or the network note for tools
 * whose tools-config entry sets onDevice: false) → 3 Stage (max-width 880) →
 * 4 ControlsBar → 5 Related (3 same-category tiles, the shared landing tile).
 * ToolSeoContent is the rest of zone 5 and is rendered by each tool's page
 * module with an explicit slug (never duplicated here).
 *
 * The shell owns the page <h1> (zone 2). A tool that adopts it must be added to
 * HAS_OWN_H1 in components/layout/tool-title.tsx so ToolTitle stands down and
 * the exactly-one-h1 smoke gate stays green.
 *
 * Binding: all colours via var(--bt-*) tokens (light+dark), logical properties
 * throughout (RTL mirrors for free), existing i18n keys only.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ChevronRightIcon, LinkIcon, MessageSquareWarningIcon, StarIcon } from "lucide-react";
import { tools, getRelatedTools } from "@/lib/tools-config";
import { useFavoritesStore } from "@/store/favorites-store";
import { useLocaleHref } from "@/lib/use-locale-href";
import { SECTIONS, tint } from "@/components/redesign/catalog";
import { useRd } from "@/components/redesign/strings";
import { ControlsBar } from "./controls-bar";
import s from "./tool-shell.module.css";

export interface PrimaryAction {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

export interface ToolShellProps {
  /** tools-config slug — resolves category, colours, crumb, and related. */
  slug: string;
  /** Verb-first tool title; becomes the page <h1> (zone 2). */
  title: string;
  /** Author sub; the shell appends the on-device promise. */
  sub?: string;
  /** Zone 4 controls (ControlsBar children). */
  controls?: React.ReactNode;
  /** The single dark-pill primary action, end-aligned in the controls bar. */
  primaryAction?: PrimaryAction;
  /** Zone 3 — the tool's primary surface. */
  children: React.ReactNode;
  /** Shell width. "wide" widens the stage to 1180px for tools whose primary
   *  surface needs the room (spec §F2); default stays 880. */
  width?: "default" | "wide";
}

/* slug -> category id, and slug -> on-device flag. Built once from the shared
   config; never mutated. Related tiles are resolved by getRelatedTools (which
   is landing-variant aware — see tools-config.ts). */
const SLUG_CATEGORY = new Map<string, string>();
const SLUG_ON_DEVICE = new Map<string, boolean>();
const SLUG_ICON = new Map<string, (typeof tools)[number]["items"][number]["icon"]>();
const SLUG_HREF = new Map<string, string>();
for (const category of tools) {
  for (const tool of category.items) {
    const slug = tool.href.split("/").pop() as string;
    SLUG_CATEGORY.set(slug, category.id);
    SLUG_ON_DEVICE.set(slug, tool.onDevice !== false);
    SLUG_ICON.set(slug, tool.icon);
    SLUG_HREF.set(slug, tool.href);
  }
}
/* tools-config category -> redesign section key (colours, crumb). */
const CATEGORY_SECTION = new Map<string, string>();
for (const sec of SECTIONS) for (const c of sec.categories) CATEGORY_SECTION.set(c, sec.key);

function FavoriteButton({ href }: { href: string }) {
  const d = useRd();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const { favorites, toggleFavorite } = useFavoritesStore();
  const on = mounted && favorites.includes(href);
  return (
    <button
      type="button"
      className={`${s.actBtn} ${on ? s.actFav : ""}`}
      aria-pressed={on}
      onClick={() => toggleFavorite(href)}
    >
      <StarIcon size={17} aria-hidden fill={on ? "currentColor" : "none"} className={s.actStar} />
      {on ? d.inFavorites : d.addToFavorites}
    </button>
  );
}

function ShareButton() {
  const d = useRd();
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={s.actBtn}
      onClick={() => {
        void navigator.clipboard?.writeText(window.location.href);
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }}
    >
      <LinkIcon size={16} aria-hidden className={s.actIcon} />
      {done ? d.copied : d.share}
    </button>
  );
}

export function ToolShell({
  slug,
  title,
  sub,
  controls,
  primaryAction,
  children,
  width = "default",
}: ToolShellProps) {
  const tc = useTranslations("ToolsConfig");
  const tt = useTranslations("Template");
  const d = useRd();
  const href = useLocaleHref();

  const categoryId = SLUG_CATEGORY.get(slug);
  const section = (categoryId && CATEGORY_SECTION.get(categoryId)) || "dev";
  const Icon = SLUG_ICON.get(slug);
  const toolHref = SLUG_HREF.get(slug) ?? `/tools/${slug}`;

  // Next-step tiles: same-section siblings (landing-variant aware).
  const related = getRelatedTools(slug, 4);

  const isOnDevice = SLUG_ON_DEVICE.get(slug) ?? true;
  const promise = isOnDevice ? tt("onDevicePromise") : tt("networkNote");
  const subLine = sub ? `${sub} ${promise}` : promise;

  return (
    <div
      className={width === "wide" ? `${s.shell} ${s.shellWide}` : s.shell}
      data-width={width}
      style={tint(section)}
    >
      {/* zone 1 · breadcrumb: Home > section */}
      <nav className={s.crumb} data-testid="tool-shell-crumb" aria-label="breadcrumb">
        <Link href={href("/")} className={s.crumbLink}>
          {d.home}
        </Link>
        <ChevronRightIcon size={14} aria-hidden className={s.crumbSep} />
        <Link
          href={href(`/category/${section}`)}
          className={`${s.crumbLink} ${s.crumbCat}`}
          data-testid="tool-shell-crumb-cat"
        >
          {d.sectionNames[section]}
        </Link>
      </nav>

      {/* zone 2 · icon, title + sub, favorite / share */}
      <div className={s.head}>
        <div className={s.headMain}>
          {Icon && (
            <span className={s.headIcon}>
              <Icon size={26} aria-hidden />
            </span>
          )}
          <div className={s.headText}>
            <h1 className={s.title} data-testid="tool-shell-title">
              {title}
            </h1>
            <p className={s.sub} data-testid="tool-shell-sub">
              {subLine}
            </p>
          </div>
        </div>
        <div className={s.actions}>
          <FavoriteButton href={toolHref} />
          <ShareButton />
          <Link
            href={href(`/feedback?kind=bug&tool=${encodeURIComponent(slug)}`)}
            className={s.actBtn}
            data-testid="tool-shell-report"
          >
            <MessageSquareWarningIcon size={16} aria-hidden className={s.actIcon} />
            {d.reportProblem}
          </Link>
        </div>
      </div>

      {/* zone 3 · stage — the tool's primary surface */}
      <div className={s.stage}>{children}</div>

      {/* zone 4 · controls bar */}
      {(controls || primaryAction) && (
        <ControlsBar primaryAction={primaryAction}>{controls}</ControlsBar>
      )}

      {/* zone 5 · next step */}
      {related.length > 0 && (
        <>
          <h2 className={s.sectionLabel} data-testid="tool-shell-related-label">
            {d.nextStep}
          </h2>
          <div className={s.grid} data-testid="tool-shell-related">
            {related.map((r) => {
              const RIcon = r.icon;
              return (
                <Link
                  key={r.href}
                  href={href(r.href)}
                  className={s.next}
                  data-testid="tool-shell-related-tile"
                >
                  <span className={s.nextIcon}>
                    <RIcon size={17} aria-hidden />
                  </span>
                  <span className={s.nextName}>
                    {tc(`tools.${r.slug}.name` as never) as string}
                  </span>
                </Link>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
