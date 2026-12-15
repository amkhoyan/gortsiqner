"use client";

/**
 * Settings page: theme, language, sidebar and sounds; favorites and recent
 * tools; backup/restore, a per-tool breakdown of local data, and erase-all.
 * Everything reads and writes the same stores as the header controls, so the
 * two always agree.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import {
  BugIcon,
  CodeXmlIcon,
  CheckIcon,
  DownloadIcon,
  MonitorIcon,
  MoonIcon,
  StarIcon,
  SunIcon,
  Trash2Icon,
  UploadIcon,
  XIcon,
} from "lucide-react";
import { useFavoritesStore } from "@/store/favorites-store";
import { useRecentToolsStore } from "@/store/recent-tools-store";
import { useSidebarStore } from "@/store/sidebar-store";
import { useSoundStore } from "@/store/sound-store";
import { useLanguageStore } from "@/store/language-store";
import { STATIC_EXPORT } from "@/lib/build-target";
import { SOURCE_URL } from "@/lib/brand";
import { getLocaleConfig, localePath, splitLocalePath, type Locale } from "@/lib/locales";
import { useLocaleHref } from "@/lib/use-locale-href";
import { BY_HREF, BY_SLUG, tint, type ToolEntry } from "./catalog";
import { MENU_LOCALES, useRd } from "./strings";
import { formatBytes, useSettingsStrings } from "./settings-strings";
import s from "./settings.module.css";

const BACKUP_APP = "gortsiqner";

/** localStorage keys that belong to a tool, by tool slug. */
const KEY_TOOL: Record<string, string> = {
  bt_gym_workouts: "workout-tracker",
  bt_games_word_guess: "armenian-word-guess",
  bt_games_typing_hy: "armenian-typing-test",
  bt_games_nardi: "nardi-score",
  bt_games_word_explain: "word-explain-game",
  bt_games_truth_dare: "truth-or-dare",
  bt_games_memory: "photo-memory-game",
  bt_games_sliding: "sliding-puzzle",
  bt_games_dice_kit: "dice-coin-wheel",
  bt_career_resume: "resume-builder",
  bt_coffee_ratio: "coffee-ratio-calculator",
  bt_coffee_surj: "armenian-coffee",
  bt_coffee_caffeine: "caffeine-tracker",
  bt_coffee_cost: "coffee-cost-calculator",
  bt_coffee_tasting: "coffee-tasting-notes",
  bt_social_carousel: "carousel-maker",
  bt_world_time: "world-clock",
  "todo-storage": "todo",
  "expense-store": "expense-tracker",
  "invoice-storage": "invoice",
  "bt-invoice-pro": "invoice",
  "totp-storage": "totp-generator",
  "pomodoro-stats": "pomodoro",
  "pomodoro-settings": "pomodoro",
  "browsery-prompt-library": "prompt-library",
  "browserytools-mind-map": "mind-map",
  "browserytools-notepad": "notepad",
  bt_habits: "habit-tracker",
  bt_currency_rates_v3: "currency-converter",
  "preferred-currency": "currency-converter",
  bt_emoji_recent: "emoji-picker",
};
/** Site-wide preference keys. */
const PREF_KEYS = new Set([
  "theme",
  "bt_sidebar",
  "browsery-locale",
  "browsery-sound",
  "preferences-storage",
  "support-storage",
]);

interface Usage {
  key: string;
  bytes: number;
}

function readLocalUsage(): Usage[] {
  const out: Usage[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const v = localStorage.getItem(key) ?? "";
    out.push({ key, bytes: (key.length + v.length) * 2 });
  }
  return out.sort((a, b) => b.bytes - a.bytes);
}

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function eraseEverything() {
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {}
  document.cookie = "browsery-locale=; path=/; max-age=0; SameSite=Lax";
  try {
    const dbs = (await indexedDB.databases?.()) ?? [];
    await Promise.all(
      dbs.map(
        (db) =>
          new Promise<void>((resolve) => {
            if (!db.name) return resolve();
            const req = indexedDB.deleteDatabase(db.name);
            req.onsuccess = req.onerror = req.onblocked = () => resolve();
          })
      )
    );
  } catch {}
  try {
    if ("caches" in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
  } catch {}
}

/* ── Small building blocks ─────────────────────────────── */

function Row({
  title,
  desc,
  children,
  id,
}: {
  title: string;
  desc?: React.ReactNode;
  children?: React.ReactNode;
  id?: string;
}) {
  return (
    <div className={s.row} id={id}>
      <div className={s.rowText}>
        <h3 className={s.rowTitle}>{title}</h3>
        {desc && <div className={s.rowDesc}>{desc}</div>}
      </div>
      {children && <div className={s.rowControl}>{children}</div>}
    </div>
  );
}

function Switch({
  checked,
  onChange,
  onLabel,
  offLabel,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  onLabel: string;
  offLabel: string;
  label: string;
}) {
  return (
    <label className={s.switchWrap}>
      <span className={s.switchState}>{checked ? onLabel : offLabel}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={s.switch}
        onClick={() => onChange(!checked)}
      >
        <span className={s.knob} />
      </button>
    </label>
  );
}

/** A button that asks once more before doing something that can't be undone. */
function Confirm({
  label,
  yes,
  question,
  onConfirm,
  danger,
  icon,
  disabled,
}: {
  label: string;
  yes: string;
  question?: string;
  onConfirm: () => void;
  danger?: boolean;
  icon?: React.ReactNode;
  disabled?: boolean;
}) {
  const t = useSettingsStrings();
  const [asking, setAsking] = useState(false);
  if (asking)
    return (
      <div className={s.confirm} role="group">
        <span className={s.confirmQ}>{question ?? t.sure}</span>
        <button
          type="button"
          className={`${s.btn} ${danger ? s.btnDangerSolid : s.btnPrimary}`}
          onClick={() => {
            setAsking(false);
            onConfirm();
          }}
        >
          {yes}
        </button>
        <button type="button" className={s.btn} onClick={() => setAsking(false)}>
          {t.cancel}
        </button>
      </div>
    );
  return (
    <button
      type="button"
      className={`${s.btn} ${danger ? s.btnDanger : ""}`}
      onClick={() => setAsking(true)}
      disabled={disabled}
    >
      {icon}
      {label}
    </button>
  );
}

/* ── Page ──────────────────────────────────────────────── */

export function SettingsPage() {
  const t = useSettingsStrings();
  const d = useRd();
  const tc = useTranslations("ToolsConfig");
  const href = useLocaleHref();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { setLocale } = useLanguageStore();
  const sidebarOpen = useSidebarStore((st) => st.open);
  const setSidebarOpen = useSidebarStore((st) => st.setOpen);
  const soundOn = useSoundStore((st) => st.soundOn);
  const toggleSound = useSoundStore((st) => st.toggleSound);
  const favorites = useFavoritesStore((st) => st.favorites);
  const removeFavorite = useFavoritesStore((st) => st.removeFavorite);
  const recentTools = useRecentToolsStore((st) => st.recentTools);
  const clearRecent = useRecentToolsStore((st) => st.clearRecentTools);

  const [mounted, setMounted] = useState(false);
  const [usage, setUsage] = useState<Usage[]>([]);
  const [extraBytes, setExtraBytes] = useState(0);
  const [showDetails, setShowDetails] = useState(false);
  const [pending, setPending] = useState<Record<string, string> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const refresh = useCallback(async () => {
    const local = readLocalUsage();
    setUsage(local);
    try {
      const est = await navigator.storage?.estimate?.();
      setExtraBytes(est?.usage ?? 0);
    } catch {
      setExtraBytes(0);
    }
  }, []);

  useEffect(() => {
    setMounted(true);
    void refresh();
  }, [refresh]);
  // Store changes write localStorage; re-measure after each.
  useEffect(() => {
    if (mounted) void refresh();
  }, [mounted, favorites, recentTools, sidebarOpen, soundOn, theme, refresh]);

  const currentTheme = mounted && (theme === "light" || theme === "dark") ? theme : "system";
  const localBytes = usage.reduce((n, u) => n + u.bytes, 0);
  const favTools = (mounted ? favorites : [])
    .map((h) => BY_HREF.get(h))
    .filter(Boolean) as ToolEntry[];

  const pickLocale = (code: Locale) => {
    setLocale(code);
    if (!STATIC_EXPORT) {
      const { path } = splitLocalePath(pathname || "/settings");
      router.push(localePath(path, code));
    }
  };

  const labelFor = (key: string): { name: string; tool?: ToolEntry } => {
    if (key === "favorites-storage") return { name: d.favorites };
    if (key === "recent-tools-storage") return { name: t.recentTitle };
    if (PREF_KEYS.has(key)) return { name: t.prefsLabel };
    const slug = KEY_TOOL[key];
    const tool = slug ? BY_SLUG.get(slug) : undefined;
    if (tool) return { name: tc(`tools.${tool.slug}.name` as never) as string, tool };
    return { name: key };
  };

  const exportBackup = () => {
    const data: Record<string, string> = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k) data[k] = localStorage.getItem(k) ?? "";
    }
    const stamp = new Date().toISOString().slice(0, 10);
    download(
      `gortsiqner-backup-${stamp}.json`,
      JSON.stringify(
        { app: BACKUP_APP, version: 1, exportedAt: new Date().toISOString(), localStorage: data },
        null,
        2
      )
    );
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      const data = json?.localStorage;
      if (json?.app !== BACKUP_APP || !data || typeof data !== "object") throw new Error();
      const entries = Object.entries(data).filter(([, v]) => typeof v === "string");
      if (entries.length === 0) throw new Error();
      setPending(Object.fromEntries(entries) as Record<string, string>);
    } catch {
      toast.error(t.importBad);
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const restore = () => {
    if (!pending) return;
    const n = Object.keys(pending).length;
    for (const [k, v] of Object.entries(pending)) localStorage.setItem(k, v);
    setPending(null);
    toast.success(t.importDone(n));
    // Stores read localStorage once at start-up: reload to pick it all up.
    setTimeout(() => window.location.reload(), 600);
  };

  const THEMES = [
    { id: "light", label: d.themeLight, Icon: SunIcon },
    { id: "dark", label: d.themeDark, Icon: MoonIcon },
    { id: "system", label: d.themeAuto, Icon: MonitorIcon },
  ] as const;

  return (
    <div className={s.page}>
      <header className={s.top}>
        <h1 className={s.h1}>{t.title}</h1>
        <p className={s.intro}>{t.intro}</p>
      </header>

      {/* ── Appearance ── */}
      <section className={s.group} aria-labelledby="set-look">
        <h2 id="set-look" className={s.groupTitle}>{t.groupLook}</h2>

        <Row title={d.theme} desc={t.themeDesc}>
          <div className={s.themes} role="radiogroup" aria-label={d.theme}>
            {THEMES.map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={currentTheme === id}
                className={`${s.themeCard} ${currentTheme === id ? s.themeCardOn : ""}`}
                onClick={() => setTheme(id)}
              >
                <span className={`${s.preview} ${s[`preview_${id}`]}`} aria-hidden>
                  <span className={s.pvSide} />
                  <span className={s.pvMain}>
                    <span className={s.pvBar} />
                    <span className={s.pvCards}>
                      <span />
                      <span />
                    </span>
                  </span>
                </span>
                <span className={s.themeName}>
                  <Icon size={15} aria-hidden />
                  {label}
                  {currentTheme === id && <CheckIcon size={15} aria-hidden className={s.themeCheck} />}
                </span>
              </button>
            ))}
          </div>
        </Row>

        <Row title={d.language} desc={t.languageDesc}>
          <div className={s.segment} role="radiogroup" aria-label={d.language}>
            {MENU_LOCALES.map((code) => {
              const l = getLocaleConfig(code as Locale);
              const on = code === locale;
              return (
                <button
                  key={code}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  className={`${s.segBtn} ${on ? s.segBtnOn : ""}`}
                  onClick={() => pickLocale(code as Locale)}
                >
                  {l.label}
                </button>
              );
            })}
          </div>
        </Row>

        <Row title={t.sidebarTitle} desc={t.sidebarDesc}>
          <Switch
            checked={!mounted || sidebarOpen}
            onChange={setSidebarOpen}
            onLabel={t.shown}
            offLabel={t.hidden}
            label={t.sidebarTitle}
          />
        </Row>

        <Row title={t.soundTitle} desc={t.soundDesc}>
          <Switch
            checked={mounted && soundOn}
            onChange={() => toggleSound()}
            onLabel={t.on}
            offLabel={t.off}
            label={t.soundTitle}
          />
        </Row>
      </section>

      {/* ── Your tools ── */}
      <section className={s.group} aria-labelledby="set-tools">
        <h2 id="set-tools" className={s.groupTitle}>{t.groupTools}</h2>

        <Row
          title={d.favorites}
          desc={
            <>
              <p>{t.favDesc}</p>
              {mounted && favTools.length === 0 && <p className={s.muted}>{d.favEmptyTitle}</p>}
              {favTools.length > 0 && (
                <ul className={s.favList}>
                  {favTools.map((tool) => {
                    const Icon = tool.icon;
                    return (
                      <li key={tool.href} className={s.favItem} style={tint(tool.section)}>
                        <Link href={href(tool.href)} className={s.favLink}>
                          <span className={s.tile}>
                            <Icon size={14} aria-hidden />
                          </span>
                          {tc(`tools.${tool.slug}.name` as never) as string}
                        </Link>
                        <button
                          type="button"
                          className={s.favRemove}
                          aria-label={`${t.remove}: ${tc(`tools.${tool.slug}.name` as never) as string}`}
                          title={t.remove}
                          onClick={() => removeFavorite(tool.href)}
                        >
                          <XIcon size={14} aria-hidden />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          }
        >
          {favTools.length > 1 && (
            <Confirm
              label={t.clearAll}
              yes={t.clearAll}
              icon={<StarIcon size={15} aria-hidden />}
              onConfirm={() => {
                favorites.forEach((h) => removeFavorite(h));
                toast.success(t.cleared);
              }}
            />
          )}
        </Row>

        <Row title={t.recentTitle} desc={t.recentDesc(mounted ? recentTools.length : 0)}>
          <button
            type="button"
            className={s.btn}
            disabled={!mounted || recentTools.length === 0}
            onClick={() => {
              clearRecent();
              toast.success(t.cleared);
            }}
          >
            <Trash2Icon size={15} aria-hidden />
            {t.clearHistory}
          </button>
        </Row>
      </section>

      {/* ── Your data ── */}
      <section className={s.group} aria-labelledby="set-data">
        <h2 id="set-data" className={s.groupTitle}>{t.groupData}</h2>

        <Row title={t.backupTitle} desc={t.backupDesc}>
          {pending ? (
            <div className={s.confirm} role="group">
              <span className={s.confirmQ}>{t.importConfirm(Object.keys(pending).length)}</span>
              <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={restore}>
                {t.yesRestore}
              </button>
              <button type="button" className={s.btn} onClick={() => setPending(null)}>
                {t.cancel}
              </button>
            </div>
          ) : (
            <div className={s.btnRow}>
              <button type="button" className={s.btn} onClick={exportBackup}>
                <DownloadIcon size={15} aria-hidden />
                {t.exportBtn}
              </button>
              <button type="button" className={s.btn} onClick={() => fileRef.current?.click()}>
                <UploadIcon size={15} aria-hidden />
                {t.importBtn}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(e) => void onFile(e.target.files?.[0])}
              />
            </div>
          )}
        </Row>

        <Row
          title={t.dataTitle}
          desc={
            <>
              <p>
                {t.dataDesc(formatBytes(mounted ? localBytes : 0, t.units, locale))}{" "}
                {extraBytes > 0 && t.dataExtra(formatBytes(extraBytes, t.units, locale))}{" "}
                <Link href={href("/privacy")} className={s.inlineLink}>
                  {t.privacyLink} →
                </Link>
              </p>
              {showDetails && usage.length > 0 && (
                <ul className={s.usage}>
                  {usage.map((u) => {
                    const { name, tool } = labelFor(u.key);
                    const pct = localBytes ? Math.max(2, (u.bytes / localBytes) * 100) : 0;
                    return (
                      <li key={u.key} className={s.usageItem} style={tool ? tint(tool.section) : undefined}>
                        <div className={s.usageHead}>
                          <span className={s.usageName} title={u.key}>
                            {name}
                          </span>
                          <span className={s.usageSize}>{formatBytes(u.bytes, t.units, locale)}</span>
                          <button
                            type="button"
                            className={s.favRemove}
                            aria-label={`${t.deleteItem}: ${name}`}
                            title={t.deleteItem}
                            onClick={() => {
                              localStorage.removeItem(u.key);
                              void refresh();
                            }}
                          >
                            <Trash2Icon size={14} aria-hidden />
                          </button>
                        </div>
                        <span className={s.bar}>
                          <span style={{ width: `${pct}%` }} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          }
        >
          <button
            type="button"
            className={s.btn}
            aria-expanded={showDetails}
            disabled={!mounted || usage.length === 0}
            onClick={() => setShowDetails((v) => !v)}
          >
            {showDetails ? t.hideDetails : t.details}
          </button>
        </Row>

        <Row title={t.eraseTitle} desc={t.eraseDesc}>
          <Confirm
            label={t.eraseBtn}
            yes={t.yesErase}
            danger
            icon={<Trash2Icon size={15} aria-hidden />}
            onConfirm={async () => {
              await eraseEverything();
              window.location.reload();
            }}
          />
        </Row>
      </section>

      {/* ── Project ── */}
      <section className={s.group} aria-labelledby="set-about">
        <h2 id="set-about" className={s.groupTitle}>{t.groupAbout}</h2>
        <Row title={t.supportTitle} desc={t.supportDesc}>
          <div className={s.btnRow}>
            <a className={`${s.btn} ${s.btnPrimary}`} href={SOURCE_URL} target="_blank" rel="noreferrer">
              <CodeXmlIcon size={15} aria-hidden />
              {t.star}
            </a>
            <a className={s.btn} href={`${SOURCE_URL}/issues/new`} target="_blank" rel="noreferrer">
              <BugIcon size={15} aria-hidden />
              {t.report}
            </a>
          </div>
        </Row>
      </section>
    </div>
  );
}
