"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUpDown, Copy, Moon, RotateCcw, Search, Sun, Briefcase, X, MapPin } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { ToolShell } from "@/components/template/tool-shell";
import { ControlStat } from "@/components/template/controls-bar";
import { ModePicker } from "@/components/shared/ModePicker";
import { DEFAULT_CITY_IDS } from "@/lib/world-time/cities";
import {
  alignedHours,
  cityName,
  dayDelta,
  flagEmoji,
  formatDiff,
  formatOffset,
  hourKind,
  offsetMinutes,
  placeKeyForZone,
  resolvePlace,
  searchPlaces,
  startOfZonedDay,
  supportedZones,
  zoneLabel,
  zonedParts,
  type HourKind,
  type Place,
} from "@/lib/world-time/time";
import { HY_COUNTRIES, hyRelativeDay, hyShortDate, intlHasArmenian } from "@/lib/world-time/hy";

const SLUG = "world-clock";
export const STORAGE_KEY = "bt_world_time";
const PLAN_RANGE = 24 * 60; // minutes either side of now
const STEP = 15;

interface Saved {
  places: string[];
  hour12: boolean;
}

function intlLocale(locale: string): string {
  return locale.startsWith("hy") ? "hy-AM" : locale;
}

function loadSaved(): Partial<Saved> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Partial<Saved>) : {};
  } catch {
    return {};
  }
}

const KIND_CELL: Record<HourKind, string> = {
  work: "bg-emerald-500/70 dark:bg-emerald-500/60",
  day: "bg-amber-300/60 dark:bg-amber-400/40",
  night: "bg-indigo-500/25 dark:bg-indigo-400/25",
};

export default function WorldClock() {
  const t = useTranslations("Tools.WorldClock");
  const tc = useTranslations("ToolsConfig");
  const appLocale = useLocale();
  const locale = intlLocale(appLocale);
  // Chromium has no Armenian ICU data; fill in dates and countries ourselves there.
  const hyFallback = useMemo(() => appLocale.startsWith("hy") && !intlHasArmenian(), [appLocale]);

  const [now, setNow] = useState<Date | null>(null);
  const [localTz, setLocalTz] = useState("UTC");
  const [keys, setKeys] = useState<string[]>([]);
  const [hour12, setHour12] = useState(false);
  const [planOffset, setPlanOffset] = useState(0);
  const [sortByOffset, setSortByOffset] = useState(false);
  const [query, setQuery] = useState("");
  const [zones, setZones] = useState<string[]>([]);
  const loaded = useRef(false);

  // Everything depends on the visitor's clock and storage, so start after mount.
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    setLocalTz(tz);
    setZones(supportedZones());
    const saved = loadSaved();
    const savedKeys = (saved.places ?? []).filter((k) => resolvePlace(k));
    if (savedKeys.length) setKeys(savedKeys);
    else {
      const own = placeKeyForZone(tz);
      setKeys([own, ...DEFAULT_CITY_IDS.filter((k) => k !== own)]);
    }
    setHour12(typeof saved.hour12 === "boolean" ? saved.hour12 : appLocale === "en");
    loaded.current = true;
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [appLocale]);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ places: keys, hour12 } satisfies Saved));
    } catch {
      /* private mode: keep working without saving */
    }
  }, [keys, hour12]);

  const at = useMemo(() => (now ? new Date(now.getTime() + planOffset * 60000) : null), [now, planOffset]);

  const places = useMemo(() => keys.map(resolvePlace).filter((p): p is Place => p !== null), [keys]);

  const regionNames = useMemo(() => {
    try {
      return new Intl.DisplayNames([locale, "en"], { type: "region" });
    } catch {
      return null;
    }
  }, [locale]);

  const nameOf = useCallback(
    (p: { city?: Place["city"]; tz: string }) => {
      if (!p.city) return zoneLabel(p.tz);
      if (appLocale.startsWith("hy") || appLocale.startsWith("ru") || appLocale === "en") return cityName(p.city, appLocale);
      const key = `cities.${p.city.id}`;
      return t.has(key as never) ? t(key as never) : p.city.en;
    },
    [appLocale, t],
  );

  const subOf = useCallback(
    (p: { city?: Place["city"]; tz: string }) => {
      if (!p.city) return p.tz.replace(/_/g, " ");
      if (hyFallback) return HY_COUNTRIES[p.city.cc] ?? p.city.cc;
      return regionNames?.of(p.city.cc) ?? p.city.cc;
    },
    [regionNames, hyFallback],
  );

  const fmt = useMemo(() => {
    const opts = (tz: string): Intl.DateTimeFormatOptions => ({ timeZone: tz, hour: "numeric", minute: "2-digit", hour12 });
    const cache = new Map<string, { time: Intl.DateTimeFormat; date: Intl.DateTimeFormat }>();
    return (tz: string) => {
      let f = cache.get(tz);
      if (!f) {
        f = {
          time: new Intl.DateTimeFormat(locale, opts(tz)),
          date: new Intl.DateTimeFormat(locale, { timeZone: tz, weekday: "short", day: "numeric", month: "short" }),
        };
        cache.set(tz, f);
      }
      return f;
    };
  }, [locale, hour12]);

  const relDay = useMemo(() => {
    if (hyFallback) return hyRelativeDay;
    const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
    return (delta: number) => rtf.format(delta, "day");
  }, [locale, hyFallback]);
  const dateText = useCallback(
    (tz: string, d: Date) => (hyFallback ? hyShortDate(tz, d) : fmt(tz).date.format(d)),
    [hyFallback, fmt],
  );

  const displayPlaces = useMemo(() => {
    if (!sortByOffset || !at) return places;
    return [...places].sort((a, b) => offsetMinutes(a.tz, at) - offsetMinutes(b.tz, at));
  }, [places, sortByOffset, at]);

  const hits = useMemo(() => searchPlaces(query, zones), [query, zones]);

  const addPlace = (key: string, label: string) => {
    setQuery("");
    if (keys.includes(key)) {
      toast.info(t("alreadyDisplayed", { city: label }));
      return;
    }
    setKeys((prev) => [...prev, key]);
    toast.success(t("added", { city: label }));
  };

  const lineFor = (p: Place, d: Date) => {
    const f = fmt(p.tz);
    return `${nameOf(p)}: ${f.time.format(d)}, ${dateText(p.tz, d)} (${formatOffset(offsetMinutes(p.tz, d))})`;
  };

  const copy = async (text: string, ok: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(ok);
    } catch {
      toast.error(t("failedCopy"));
    }
  };

  const localOffset = at ? offsetMinutes(localTz, at) : 0;
  const dayStart = at ? startOfZonedDay(localTz, at).getTime() : 0;
  const plannedColumn = at ? Math.floor((at.getTime() - dayStart) / 3600000) : -1;

  const pickHour = (i: number) => {
    if (!now) return;
    const target = dayStart + i * 3600000;
    const diff = (target - now.getTime()) / 60000;
    setPlanOffset(Math.max(-PLAN_RANGE, Math.min(PLAN_RANGE, diff)));
  };

  const planText = (() => {
    if (planOffset === 0) return t("planNow");
    const sign = planOffset > 0 ? "+" : "-";
    const abs = Math.round(Math.abs(planOffset));
    const h = Math.floor(abs / 60);
    const m = abs % 60;
    return t("planShift", { shift: `${sign}${h}${m ? `:${String(m).padStart(2, "0")}` : ""}` });
  })();

  return (
    <ToolShell
      slug={SLUG}
      title={tc("tools.world-clock.name")}
      sub={tc("tools.world-clock.description")}
      width="wide"
      controls={
        <>
          <ModePicker
            aria-label={t("clockFormat")}
            value={hour12 ? "12" : "24"}
            onChange={(v) => setHour12(v === "12")}
            options={[
              { value: "24", label: t("hour24") },
              { value: "12", label: t("hour12") },
            ]}
          />
          <Button
            variant={sortByOffset ? "default" : "outline"}
            size="sm"
            onClick={() => setSortByOffset((s) => !s)}
            className="h-9 gap-1.5"
          >
            <ArrowUpDown className="w-3.5 h-3.5" /> {t("sortByUTC")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-9 gap-1.5"
            disabled={!at || places.length === 0}
            onClick={() => at && copy(places.map((p) => lineFor(p, at)).join("\n"), t("copiedAll"))}
          >
            <Copy className="w-3.5 h-3.5" /> {t("copyAll")}
          </Button>
          <ControlStat>{t("citiesCount", { count: places.length })}</ControlStat>
        </>
      }
    >
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Add a city */}
        <div className="relative">
          <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && hits[0]) addPlace(hits[0].key, nameOf(hits[0]));
              if (e.key === "Escape") setQuery("");
            }}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="ps-9 h-11"
            data-testid="world-time-search"
          />
          {query.trim() && (
            <div className="absolute z-20 mt-1 w-full rounded-md border bg-popover shadow-md max-h-80 overflow-auto" role="listbox">
              {hits.length === 0 ? (
                <div className="px-3 py-2 text-sm text-muted-foreground">{t("noResults", { query: query.trim() })}</div>
              ) : (
                hits.map((h) => {
                  const label = nameOf(h);
                  return (
                    <button
                      key={h.key}
                      type="button"
                      role="option"
                      aria-selected={false}
                      className="flex w-full items-center gap-2 px-3 py-2 text-start text-sm hover:bg-accent focus:bg-accent focus:outline-none"
                      onClick={() => addPlace(h.key, label)}
                    >
                      <span className="text-lg leading-none">{h.city ? flagEmoji(h.city.cc) : "🌐"}</span>
                      <span className="font-medium">{label}</span>
                      <span className="text-muted-foreground truncate">{subOf(h)}</span>
                      {at && (
                        <span className="ms-auto font-mono tabular-nums text-muted-foreground" dir="ltr">
                          {fmt(h.tz).time.format(at)}
                        </span>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>

        {/* Time planner */}
        <div className="rounded-lg border p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-medium">{t("planLabel")}</span>
            <span className={`text-sm tabular-nums ${planOffset ? "text-primary font-medium" : "text-muted-foreground"}`} dir="auto">
              {planText}
            </span>
            {planOffset !== 0 && (
              <Button variant="ghost" size="sm" className="h-7 gap-1 ms-auto" onClick={() => setPlanOffset(0)}>
                <RotateCcw className="w-3.5 h-3.5" /> {t("now")}
              </Button>
            )}
          </div>
          <Slider
            min={-PLAN_RANGE}
            max={PLAN_RANGE}
            step={STEP}
            value={[planOffset]}
            onValueChange={([v]) => setPlanOffset(v)}
            aria-label={t("planLabel")}
            dir="ltr"
          />
          <p className="text-xs text-muted-foreground">{t("planHint")}</p>
        </div>

        {places.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">{t("empty")}</p>}

        {/* Clocks */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {at &&
            displayPlaces.map((p) => {
              const off = offsetMinutes(p.tz, at);
              const diff = off - localOffset;
              const delta = dayDelta(p.tz, localTz, at);
              const kind = hourKind(zonedParts(p.tz, at).hour);
              const label = nameOf(p);
              const f = fmt(p.tz);
              const isLocal = p.tz === localTz;
              return (
                <div key={p.key} className="group relative rounded-lg border bg-card p-4" data-testid="world-time-card">
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-2xl leading-none">{p.city ? flagEmoji(p.city.cc) : "🌐"}</span>
                      <div className="min-w-0">
                        <div className="font-semibold text-sm leading-tight truncate flex items-center gap-1">
                          {label}
                          {isLocal && <MapPin className="w-3 h-3 text-primary shrink-0" aria-label={t("yourTime")} />}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">{subOf(p)}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7"
                        aria-label={t("copiedCity", { city: label })}
                        onClick={() => copy(lineFor(p, at), t("copiedCity", { city: label }))}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-destructive"
                        aria-label={t("remove", { city: label })}
                        onClick={() => setKeys((prev) => prev.filter((k) => k !== p.key))}
                      >
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-baseline gap-2 mb-1">
                    <span dir="ltr" className="text-3xl font-mono font-bold tracking-tight tabular-nums">
                      {f.time.format(at)}
                    </span>
                    <span className="ms-auto">
                      {kind === "work" ? (
                        <Briefcase className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-label={t("legendWork")} />
                      ) : kind === "day" ? (
                        <Sun className="w-5 h-5 text-amber-400" aria-label={t("legendDay")} />
                      ) : (
                        <Moon className="w-5 h-5 text-indigo-400" aria-label={t("legendNight")} />
                      )}
                    </span>
                  </div>

                  <div className="text-sm text-muted-foreground mb-3">
                    {dateText(p.tz, at)}
                    {delta !== 0 && <span className="ms-1 font-medium text-foreground">· {relDay(delta)}</span>}
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-xs">
                    <span className="rounded bg-secondary px-1.5 py-0.5 font-mono" dir="ltr">
                      {formatOffset(off)}
                    </span>
                    <span className={`rounded px-1.5 py-0.5 ${diff === 0 ? "bg-primary/10 text-primary" : "bg-secondary text-muted-foreground"}`}>
                      {diff === 0
                        ? t("diffSame")
                        : diff > 0
                          ? t("diffAhead", { hours: formatDiff(diff).slice(1) })
                          : t("diffBehind", { hours: formatDiff(diff).slice(1) })}
                    </span>
                  </div>
                </div>
              );
            })}
        </div>

        {/* Day overview: the visitor's day, hour by hour, in each city */}
        {at && places.length > 0 && (
          <div className="rounded-lg border p-4 space-y-3">
            <div>
              <div className="text-sm font-medium">{t("dayOverview")}</div>
              <p className="text-xs text-muted-foreground">{t("dayOverviewHint")}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-0.5 text-[11px]" dir="ltr">
                <tbody>
                  {[{ key: "__you", tz: localTz } as Place, ...displayPlaces.filter((p) => p.tz !== localTz)].map((p) => {
                    const cells = alignedHours(p.tz, localTz, at);
                    return (
                      <tr key={p.key}>
                        <th scope="row" className="pe-2 text-start font-medium whitespace-nowrap max-w-32 truncate" dir="auto">
                          {p.key === "__you" ? t("yourTime") : nameOf(p)}
                        </th>
                        {cells.map((c, i) => (
                          <td key={i} className="p-0">
                            <button
                              type="button"
                              onClick={() => pickHour(i)}
                              title={`${String(c.hour).padStart(2, "0")}:${String(c.minute).padStart(2, "0")}`}
                              className={`block h-7 w-full min-w-6 rounded-sm tabular-nums ${KIND_CELL[c.kind]} ${
                                i === plannedColumn ? "ring-2 ring-primary" : ""
                              } ${c.newDay ? "border-s-2 border-foreground/50" : ""}`}
                            >
                              {c.minute ? `${c.hour}½` : c.hour}
                            </button>
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className={`inline-block w-3 h-3 rounded-sm ${KIND_CELL.work}`} /> {t("legendWork")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className={`inline-block w-3 h-3 rounded-sm ${KIND_CELL.day}`} /> {t("legendDay")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className={`inline-block w-3 h-3 rounded-sm ${KIND_CELL.night}`} /> {t("legendNight")}
              </span>
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
