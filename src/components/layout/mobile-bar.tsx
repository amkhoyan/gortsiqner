"use client";

/**
 * Mobile top bar (<900px) — the rail's small-screen counterpart.
 *
 * Slim bar with: the "b_" glyph (home link), a ⌘K search button that opens the
 * command palette, and a menu button that opens the full rail content inside
 * the shared Sheet drawer (same pattern header.tsx used for the sidebar).
 *
 * Strings via existing i18n keys only (Rail.search, Header.openMenu); colours
 * via var(--bt-*); logical properties so it mirrors under dir="rtl".
 */

import { useState } from "react";
import Link from "next/link";
import { SearchIcon, MenuIcon, CodeIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useLanguageStore } from "@/store/language-store";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { usePathname } from "next/navigation";
import { Rail } from "./rail";
import { ToolSidePanel } from "./tool-side-panel";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { SoundSwitcher } from "@/components/sound-switcher";
import { splitLocalePath } from "@/lib/locales";
import { BRAND_NAME, SOURCE_URL } from "@/lib/brand";
import s from "./mobile-bar.module.css";

export function MobileBar({
  activeCategory,
  onCategory,
  onSearch,
}: {
  activeCategory?: string | null;
  onCategory?: (id: string | null) => void;
  onSearch: () => void;
}) {
  const t = useTranslations("Rail");
  const tHeader = useTranslations("Header");
  const tCommon = useTranslations("Common");
  const { dir } = useLanguageStore();
  const [menuOpen, setMenuOpen] = useState(false);
  // On a tool page the drawer lists the tools (same as the desktop side panel);
  // elsewhere it shows the category rail.
  const onToolPage = splitLocalePath(usePathname() || "/").path.startsWith("/tools/");

  return (
    <div className={s.bar} data-testid="mobile-bar">
      <Link href="/" className={s.glyph} aria-label={tCommon("siteName")}>
        <span className={s.wordmark}>{BRAND_NAME}</span>
      </Link>

      <button className={s.search} onClick={onSearch}>
        <SearchIcon size={14} />
        {t("search")}
        <span className={s.kbd}>⌘K</span>
      </button>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetTrigger asChild>
          <button className={s.menu} aria-label={tHeader("openMenu")}>
            <MenuIcon size={18} />
          </button>
        </SheetTrigger>
        <SheetContent
          side={dir === "rtl" ? "right" : "left"}
          className={s.sheet}
        >
          {onToolPage ? (
            <ToolSidePanel
              variant="sheet"
              onNavigate={() => setMenuOpen(false)}
              footer={
                <>
                  <a className={s.source} href={SOURCE_URL} target="_blank" rel="noreferrer">
                    <CodeIcon size={13} />
                    {t("github")}
                  </a>
                  <span className={s.switchers}>
                    <ThemeSwitcher />
                    <SoundSwitcher />
                    <LanguageSwitcher />
                  </span>
                </>
              }
            />
          ) : (
          <Rail
            variant="sheet"
            activeCategory={activeCategory}
            onCategory={
              onCategory
                ? (id) => {
                    setMenuOpen(false);
                    onCategory(id);
                  }
                : undefined
            }
          />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
