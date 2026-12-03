"use client";

/**
 * ToolSidePanel — the start-side tool list shown on every tool page (desktop,
 * >900px). Every catalogued tool, grouped by category, with a quick filter.
 * The current tool is highlighted and its category starts expanded; other
 * categories collapse so the list stays scannable. Hidden on small screens,
 * where the mobile bar's menu owns navigation.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { ChevronDownIcon, SearchIcon } from "lucide-react";
import { tools, isHiddenVariant } from "@/lib/tools-config";
import { localePath, splitLocalePath, type Locale } from "@/lib/locales";
import { matchesToolQuery } from "@/lib/tool-search-match";
import { synonymsFor } from "@/lib/tool-synonyms";
import s from "./tool-side-panel.module.css";

const GROUPS = tools
  .slice()
  .sort((a, b) => a.order - b.order)
  .map((c) => ({
    id: c.id,
    items: c.items
      .filter((t) => !isHiddenVariant(t))
      .map((t) => {
        const slug = t.href.split("/").pop() as string;
        return { slug, href: t.href, icon: t.icon, keywords: synonymsFor(slug) };
      }),
  }))
  .filter((g) => g.items.length > 0);

const TOOL_COUNT = GROUPS.reduce((n, g) => n + g.items.length, 0);

export function ToolSidePanel() {
  const locale = useLocale() as Locale;
  const tc = useTranslations("ToolsConfig");
  const tSidebar = useTranslations("Sidebar");
  const tLanding = useTranslations("Landing");
  const pathname = usePathname() || "/";
  const { path } = splitLocalePath(pathname);
  const currentSlug = path.replace(/\/$/, "").split("/")[2] ?? "";

  const [q, setQ] = useState("");
  const [open, setOpen] = useState<Set<string>>(() => new Set());
  const activeRef = useRef<HTMLAnchorElement>(null);

  const currentGroup = useMemo(
    () => GROUPS.find((g) => g.items.some((i) => i.slug === currentSlug))?.id,
    [currentSlug],
  );

  // Expand the current tool's category whenever the visitor lands on a tool.
  useEffect(() => {
    if (!currentGroup) return;
    setOpen((prev) => (prev.has(currentGroup) ? prev : new Set(prev).add(currentGroup)));
  }, [currentGroup]);

  // Bring the highlighted tool into view inside the panel (not the page).
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [currentSlug, open]);

  const groups = useMemo(() => {
    const query = q.trim().toLowerCase();
    return GROUPS.map((g) => {
      const label = tc(`categoriesShort.${g.id}` as never) as string;
      const items = g.items.map((i) => ({
        ...i,
        name: tc(`tools.${i.slug}.name` as never) as string,
      }));
      return {
        id: g.id,
        label,
        items: query
          ? items.filter((i) =>
              matchesToolQuery({ ...i, category: label }, query),
            )
          : items,
      };
    }).filter((g) => g.items.length > 0);
  }, [q, tc]);

  const searching = q.trim() !== "";

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <aside className={s.panel} data-testid="tool-side-panel">
      <div className={s.head}>
        <Link href={localePath("/", locale)} className={s.title}>
          {tLanding("allTools", { count: TOOL_COUNT })}
        </Link>
        <label className={s.search}>
          <SearchIcon size={14} aria-hidden />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={tSidebar("searchPlaceholder")}
            aria-label={tSidebar("searchPlaceholder")}
          />
        </label>
      </div>

      <nav className={s.list}>
        {groups.length === 0 && (
          <p className={s.empty}>{tSidebar("noToolsFound")}</p>
        )}
        {groups.map((g) => {
          const expanded = searching || open.has(g.id);
          return (
            <section key={g.id} className={s.group}>
              <button
                type="button"
                className={s.groupHead}
                aria-expanded={expanded}
                onClick={() => toggle(g.id)}
              >
                <span>{g.label}</span>
                <span className={s.count}>{g.items.length}</span>
                <ChevronDownIcon
                  size={14}
                  className={expanded ? s.chevOpen : s.chev}
                  aria-hidden
                />
              </button>
              {expanded && (
                <ul className={s.items}>
                  {g.items.map((i) => {
                    const active = i.slug === currentSlug;
                    const Icon = i.icon;
                    return (
                      <li key={i.slug}>
                        <Link
                          ref={active ? activeRef : undefined}
                          href={localePath(i.href, locale)}
                          className={active ? s.itemActive : s.item}
                          aria-current={active ? "page" : undefined}
                        >
                          <Icon size={15} aria-hidden className={s.icon} />
                          <span>{i.name}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </nav>
    </aside>
  );
}
