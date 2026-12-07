"use client";

/**
 * Redesign header (boards Main / Tool / Mobile): gear-globe wordmark, an inline
 * search with a results panel, a four-language menu, a theme toggle and the
 * AGPL source link. "/" and ⌘K / Ctrl+K focus the search from anywhere.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import {
  CheckIcon,
  ChevronDownIcon,
  CodeXmlIcon,
  CoffeeIcon,
  GlobeIcon,
  MonitorIcon,
  PanelLeftIcon,
  MoonIcon,
  SearchIcon,
  SettingsIcon,
  SunIcon,
} from "lucide-react";
import { matchesToolQuery } from "@/lib/tool-search-match";
import { useLanguageStore } from "@/store/language-store";
import { loadMessages } from "@/lib/messages";
import { STATIC_EXPORT } from "@/lib/build-target";
import { getLocaleConfig, localePath, splitLocalePath, type Locale } from "@/lib/locales";
import { SOURCE_URL } from "@/lib/brand";
import { BMC_URL } from "@/lib/monetization";
import { useLocaleHref } from "@/lib/use-locale-href";
import { useSidebarStore } from "@/store/sidebar-store";
import { OPEN_COMMAND_PALETTE_EVENT } from "@/components/layout/command-palette";
import { GearGlobe } from "./logo";
import { MENU_LOCALES, useRd } from "./strings";
import { TOOL_INDEX, tint } from "./catalog";
import s from "./site-header.module.css";

const MAX_RESULTS = 8;

export function SiteHeader({ variant = "home" }: { variant?: "home" | "tool" }) {
  const d = useRd();
  const tc = useTranslations("ToolsConfig");
  const router = useRouter();
  const href = useLocaleHref();
  const inputRef = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [sel, setSel] = useState(0);

  const placeholder = variant === "tool" ? d.searchOther : d.search(TOOL_INDEX.length);

  const results = useMemo(() => {
    const query = q.trim();
    if (!query) return [];
    return TOOL_INDEX.filter((t) =>
      matchesToolQuery(
        {
          name: tc(`tools.${t.slug}.name` as never) as string,
          category: d.sectionNames[t.section] ?? "",
          slug: t.slug,
          keywords: t.keywords,
        },
        query,
      ),
    ).slice(0, MAX_RESULTS);
  }, [q, tc, d]);

  useEffect(() => setSel(0), [q]);

  // "/" and ⌘K / Ctrl+K focus the search; other surfaces that used to open
  // the command palette dispatch the same event.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing =
        !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if ((e.key === "k" && (e.metaKey || e.ctrlKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    const onOpen = () => inputRef.current?.focus();
    window.addEventListener("keydown", onKey);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpen);
    };
  }, []);

  const go = (to: string) => {
    setQ("");
    inputRef.current?.blur();
    router.push(href(to));
  };

  const onInputKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSel((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSel((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && results[sel]) {
      e.preventDefault();
      go(results[sel].href);
    } else if (e.key === "Escape") {
      setQ("");
      inputRef.current?.blur();
    }
  };

  const showPanel = focused && q.trim().length > 0;

  return (
    <header className={s.header} data-testid="top-bar">
      <div className={s.inner}>
        <SidebarToggle />
        <Link href={href("/")} className={s.brand} aria-label="Գործիքներ">
          <GearGlobe size={30} />
          <span className={s.wordmark}>Գործիքներ</span>
        </Link>

        <div className={s.searchWrap}>
          <label className={s.search}>
            <SearchIcon size={20} className={s.searchIcon} aria-hidden />
            <span className={s.srOnly}>{d.searchLabel}</span>
            <input
              ref={inputRef}
              type="search"
              value={q}
              placeholder={placeholder}
              onChange={(e) => setQ(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setTimeout(() => setFocused(false), 150)}
              onKeyDown={onInputKey}
              aria-expanded={showPanel}
              aria-controls="rd-search-results"
              role="combobox"
              aria-autocomplete="list"
            />
            <span className={s.kbd} aria-hidden>
              /
            </span>
          </label>

          {showPanel && (
            <div className={s.panel} id="rd-search-results" role="listbox">
              <div className={s.panelHead}>
                <span>{d.results(results.length)}</span>
                <span className={s.panelKeys}>{d.keysHint}</span>
              </div>
              {results.length === 0 ? (
                <div className={s.empty}>
                  <div className={s.emptyTitle}>{d.noResultsTitle}</div>
                  <div>{d.noResultsBody}</div>
                </div>
              ) : (
                results.map((r, i) => {
                  const Icon = r.icon;
                  return (
                    <button
                      key={r.href}
                      type="button"
                      role="option"
                      aria-selected={i === sel}
                      className={`${s.result} ${i === sel ? s.resultActive : ""}`}
                      onMouseEnter={() => setSel(i)}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => go(r.href)}
                      style={tint(r.section)}
                    >
                      <span className={s.resultIcon}>
                        <Icon size={18} aria-hidden />
                      </span>
                      <span className={s.resultText}>
                        <span className={s.resultName}>
                          {tc(`tools.${r.slug}.name` as never) as string}
                        </span>
                        <span className={s.resultDesc}>
                          {tc(`tools.${r.slug}.description` as never) as string}
                        </span>
                      </span>
                      <span className={s.resultCat}>{d.sectionNames[r.section]}</span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div className={s.utils}>
          <LanguageMenu />
          <ThemeToggle />
          <Link
            href={href("/settings")}
            className={`${s.iconBtn} ${s.settingsLink}`}
            aria-label={d.settings}
            title={d.settings}
          >
            <SettingsIcon size={18} aria-hidden />
          </Link>
          {BMC_URL && (
            <a
              className={s.coffeeLink}
              href={BMC_URL}
              target="_blank"
              rel="noopener"
              aria-label={d.coffee}
              title={d.coffee}
            >
              <CoffeeIcon size={16} aria-hidden />
              <span className={s.coffeeText}>{d.coffee}</span>
            </a>
          )}
          {/* AGPL-3.0 §13: network users get a link to the source. */}
          <a className={s.codeLink} href={SOURCE_URL} target="_blank" rel="noreferrer">
            <CodeXmlIcon size={16} aria-hidden />
            <span>{d.code}</span>
          </a>
        </div>
      </div>
    </header>
  );
}

function LanguageMenu() {
  const d = useRd();
  const locale = useLocale() as Locale;
  const { setLocale } = useLanguageStore();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  const current = getLocaleConfig(locale);
  const pick = (code: Locale) => {
    setOpen(false);
    setLocale(code);
    if (!STATIC_EXPORT) {
      const { path } = splitLocalePath(pathname || "/");
      router.push(localePath(path, code));
    }
  };

  return (
    <div className={s.langWrap} ref={ref}>
      <button
        type="button"
        className={s.langBtn}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${d.language}: ${current.label}`}
        onClick={() => setOpen((o) => !o)}
      >
        <GlobeIcon size={16} aria-hidden className={s.langGlobe} />
        <span className={s.langLabel}>{current.label}</span>
        <span className={s.langShort}>{current.short}</span>
        <ChevronDownIcon size={14} aria-hidden className={s.langChevron} />
      </button>
      {open && (
        <div className={s.menu} role="menu">
          {MENU_LOCALES.map((code) => {
            const l = getLocaleConfig(code as Locale);
            const active = code === locale;
            return (
              <button
                key={code}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className={`${s.menuItem} ${active ? s.menuItemActive : ""}`}
                onPointerEnter={() => void loadMessages(code as Locale)}
                onClick={() => pick(code as Locale)}
              >
                <span className={s.menuLabel}>{l.label}</span>
                <span className={s.menuShort}>{l.short}</span>
                {active && <CheckIcon size={15} aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Theme menu: Dark, Light or Device. Device (the default) follows the
 * device's prefers-color-scheme; next-themes remembers a manual choice in
 * localStorage and its inline script sets the class before first paint, so
 * there is no flash on load.
 */
const THEME_ORDER = ["dark", "light", "system"] as const;
type ThemeChoice = (typeof THEME_ORDER)[number];
const THEME_ICON = { dark: MoonIcon, light: SunIcon, system: MonitorIcon } as const;

function ThemeToggle() {
  const d = useRd();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  const current: ThemeChoice =
    mounted && (theme === "light" || theme === "dark") ? theme : "system";
  const name = (t: ThemeChoice) =>
    t === "system" ? d.themeAuto : t === "light" ? d.themeLight : d.themeDark;
  const label = `${d.theme}: ${name(current)}`;
  const Icon = THEME_ICON[current];
  return (
    <div className={s.langWrap} ref={ref}>
      <button
        type="button"
        className={s.iconBtn}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon size={18} aria-hidden />
      </button>
      {open && (
        <div className={s.menu} role="menu">
          {THEME_ORDER.map((t) => {
            const ItemIcon = THEME_ICON[t];
            const active = t === current;
            return (
              <button
                key={t}
                type="button"
                role="menuitemradio"
                aria-checked={active}
                className={`${s.menuItem} ${active ? s.menuItemActive : ""}`}
                onClick={() => {
                  setOpen(false);
                  setTheme(t);
                }}
              >
                <ItemIcon size={16} aria-hidden />
                <span className={s.menuLabel}>{name(t)}</span>
                {active && <CheckIcon size={15} aria-hidden />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function SidebarToggle() {
  const d = useRd();
  const toggle = useSidebarStore((st) => st.toggle);
  const open = useSidebarStore((st) => st.open);
  const drawerOpen = useSidebarStore((st) => st.drawerOpen);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Desktop label follows the column; on phones the drawer starts closed.
  const shown = mounted && (drawerOpen || open);
  return (
    <button
      type="button"
      className={`${s.iconBtn} ${s.sideToggle}`}
      aria-controls="app-sidebar"
      aria-label={shown ? d.sidebarHide : d.sidebarShow}
      title={shown ? d.sidebarHide : d.sidebarShow}
      onClick={toggle}
    >
      <PanelLeftIcon size={18} aria-hidden />
    </button>
  );
}
