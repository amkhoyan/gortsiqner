"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Sun, Moon, Copy, X, ArrowUpDown, Search, RotateCcw, MapPin, Clock } from "lucide-react";
import { toast } from "sonner";
import { ToolShell } from "@/components/template/tool-shell";
import { ControlStat } from "@/components/template/controls-bar";
import { CITIES, DEFAULT_CITY_IDS, ZONE_PREFIX } from "@/lib/world-clock/cities";
import { HY_COUNTRIES, hyDate } from "@/lib/world-clock/hy";
import {
  allZones, dayDelta, flagOf, formatOffset, hourBand, minutesUntilHour, normalize,
  offsetMinutes, placeFromId, zonedParts, zoneLabel, type Place,
} from "@/lib/world-clock/time";

const STORAGE_KEY = "bt_world_clock";
const SHIFT_LIMIT = 24 * 60; // the planner slider reaches a day either way
const STEP = 15 * 60_000;

interface Saved {
  ids: string[];
  h24: boolean;
}

function intlLocale(locale: string): string {
  return locale.startsWith("hy") ? "hy-AM" : locale === "ar" ? "ar-u-nu-latn" : locale;
}

function nameLang(locale: string): "en" | "hy" | "ru" {
  return locale.startsWith("hy") ? "hy" : locale === "ru" ? "ru" : "en";
}

const BAND_CLASS = {
  night: "bg-indigo-500/25 dark:bg-indigo-400/20",
  day: "bg-amber-300/50 dark:bg-amber-400/25",
  business: "bg-emerald-500/50 dark:bg-emerald-400/40",
} as const;

export default function WorldClock() {
  const t = useTranslations("Tools.WorldClock");
  const tc = useTranslations("ToolsConfig");
  const locale = useLocale();
  const loc = intlLocale(locale);
  const lang = nameLang(locale);

  const [ids, setIds] = useState<string[]>(DEFAULT_CITY_IDS);
  const [h24, setH24] = useState(locale !== "en");
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState<number | null>(null);
  const [shift, setShift] = useState(0); // minutes; 0 = live
  const [sortByOffset, setSortByOffset] = useState(false);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const searchRef = useRef<HTMLDivElement>(null);

  const localTz = useMemo(() => {
    try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return "UTC"; }
  }, []);

  // Load saved list after mount (the server render has no localStorage).
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<Saved>;
        if (Array.isArray(saved.ids)) setIds(saved.ids.filter((id) => typeof id === "string" && placeFromId(id)));
        if (typeof saved.h24 === "boolean") setH24(saved.h24);
      }
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ ids, h24 } satisfies Saved)); } catch {}
  }, [ids, h24, loaded]);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const regionNames = useMemo(() => {
    try { return new Intl.DisplayNames([loc, "en"], { type: "region" }); } catch { return null; }
  }, [loc]);
  const countryOf = useCallback(
    (cc: string) => (!cc ? "" : lang === "hy" ? HY_COUNTRIES[cc] ?? cc : regionNames?.of(cc) ?? cc),
    [regionNames, lang]
  );

  const placeName = useCallback(
    (p: Place) => (p.city ? p.city.names[lang] : zoneLabel(p.tz)),
    [lang]
  );

  const places = useMemo(() => ids.map(placeFromId).filter((p): p is Place => p !== null), [ids]);

  // The instant every card shows: live, or now (snapped to 15 min) + planner shift.
  const shown = now === null ? null : shift === 0 ? now : Math.floor(now / STEP) * STEP + shift * 60_000;

  const timeFmt = useMemo(
    () => (tz: string) =>
      new Intl.DateTimeFormat(loc, { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: !h24 }),
    [loc, h24]
  );
  const formatDate = useCallback(
    (tz: string, at: number) =>
      lang === "hy"
        ? hyDate(zonedParts(tz, at))
        : new Intl.DateTimeFormat(loc, { timeZone: tz, weekday: "long", day: "numeric", month: "long" }).format(at),
    [loc, lang]
  );

  const diffText = useCallback(
    (min: number) => {
      const abs = Math.abs(min);
      const h = Math.floor(abs / 60);
      const m = abs % 60;
      return h && m ? t("hmDiff", { h, m }) : h ? t("hDiff", { h }) : t("mDiff", { m });
    },
    [t]
  );

  // ---- search -------------------------------------------------------------
  const zoneList = useMemo(() => allZones(), []);
  const results = useMemo(() => {
    const q = normalize(query);
    if (!q) return [] as { id: string; label: string; sub: string; flag: string }[];
    const taken = new Set(ids);
    const out: { id: string; label: string; sub: string; flag: string; rank: number }[] = [];
    for (const c of CITIES) {
      if (taken.has(c.id)) continue;
      const names = [c.names.en, c.names.hy, c.names.ru].map(normalize);
      const hay = [...names, normalize(countryOf(c.cc)), normalize(c.tz)];
      const rank = names.some((n) => n.startsWith(q)) ? 0 : hay.some((h) => h.includes(q)) ? 1 : -1;
      if (rank < 0) continue;
      out.push({ id: c.id, label: c.names[lang], sub: [countryOf(c.cc), c.tz].filter(Boolean).join(" · "), flag: flagOf(c.cc), rank });
    }
    const cityZones = new Set(CITIES.map((c) => c.tz));
    for (const tz of zoneList) {
      const id = ZONE_PREFIX + tz;
      if (taken.has(id) || cityZones.has(tz)) continue;
      if (!normalize(tz).replace(/_/g, " ").includes(q) && !normalize(tz).includes(q)) continue;
      out.push({ id, label: zoneLabel(tz), sub: `${t("timeZone")} · ${tz}`, flag: "🌐", rank: 2 });
    }
    return out.sort((a, b) => a.rank - b.rank).slice(0, 12);
  }, [query, ids, lang, countryOf, zoneList, t]);

  const addPlace = (id: string) => {
    const p = placeFromId(id);
    if (!p) return;
    if (ids.includes(id)) {
      toast.info(t("alreadyDisplayed", { city: placeName(p) }));
      return;
    }
    setIds((prev) => [...prev, id]);
    setQuery("");
    setOpen(false);
    setActive(0);
    toast.success(t("added", { city: placeName(p) }));
  };

  const removePlace = (id: string) => setIds((prev) => prev.filter((x) => x !== id));

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, results.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter" && results[active]) { e.preventDefault(); addPlace(results[active].id); }
    else if (e.key === "Escape") setOpen(false);
  };

  // A place for the visitor's own zone, offered when nothing on the list matches it.
  const mine = useMemo(() => {
    const city = CITIES.find((c) => c.tz === localTz);
    return city ? city.id : ZONE_PREFIX + localTz;
  }, [localTz]);
  const hasMine = shown !== null && places.some((p) => offsetMinutes(p.tz, shown) === offsetMinutes(localTz, shown));

  const displayPlaces = useMemo(() => {
    if (!sortByOffset || shown === null) return places;
    return [...places].sort((a, b) => offsetMinutes(a.tz, shown) - offsetMinutes(b.tz, shown));
  }, [places, sortByOffset, shown]);

  const setShiftToHour = (tz: string, hour: number) => {
    if (now === null) return;
    const base = Math.floor(now / STEP) * STEP;
    const m = minutesUntilHour(tz, base, hour);
    setShift(m);
  };

  const live = shift === 0;

  return (
    <ToolShell
      slug="world-clock"
      title={tc("tools.world-clock.name")}
      sub={tc("tools.world-clock.description")}
      width="wide"
      controls={
        <>
          <div className="flex items-center gap-2">
            <Switch id="wc-24h" checked={h24} onCheckedChange={setH24} />
            <Label htmlFor="wc-24h" className="text-sm font-normal">{t("format24h")}</Label>
          </div>
          <Button
            variant={sortByOffset ? "default" : "outline"}
            size="sm"
            onClick={() => setSortByOffset((s) => !s)}
            className="h-9 gap-1.5"
          >
            <ArrowUpDown className="w-3.5 h-3.5" /> {t("sortByUTC")}
          </Button>
          <ControlStat>{t("citiesCount", { count: places.length })}</ControlStat>
        </>
      }
    >
      <div className="max-w-5xl mx-auto space-y-5">
        <div ref={searchRef} className="relative w-full sm:max-w-md">
          <Search className="absolute start-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true); setActive(0); }}
            onFocus={() => setOpen(true)}
            onKeyDown={onSearchKey}
            placeholder={t("searchPlaceholder")}
            aria-label={t("searchPlaceholder")}
            className="h-9 ps-8"
            role="combobox"
            aria-expanded={open && !!query}
            aria-controls="world-clock-results"
            data-testid="world-clock-search"
          />
          {open && query.trim() && (
            <ul
              id="world-clock-results"
              role="listbox"
              className="absolute z-30 mt-1 w-full max-h-80 overflow-auto rounded-md border bg-popover text-popover-foreground shadow-lg py-1"
            >
              {results.length === 0 ? (
                <li className="px-3 py-2 text-sm text-muted-foreground">{t("noResults", { query: query.trim() })}</li>
              ) : (
                results.map((r, i) => (
                  <li
                    key={r.id}
                    role="option"
                    aria-selected={i === active}
                    onMouseDown={(e) => { e.preventDefault(); addPlace(r.id); }}
                    onMouseEnter={() => setActive(i)}
                    className={`flex items-center gap-2 px-3 py-1.5 cursor-pointer ${i === active ? "bg-accent text-accent-foreground" : ""}`}
                  >
                    <span className="text-lg leading-none">{r.flag}</span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium truncate">{r.label}</span>
                      <span className="block text-xs text-muted-foreground truncate" dir="ltr">{r.sub}</span>
                    </span>
                  </li>
                ))
              )}
            </ul>
          )}
        </div>
        {/* Planner: slide to see a future or past moment everywhere */}
        <div className="rounded-xl border bg-card p-4 space-y-3" data-testid="world-clock-planner">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Clock className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium text-sm">{t("plannerTitle")}</span>
            <span className={`text-sm ${live ? "text-emerald-600 dark:text-emerald-400" : "text-primary font-medium"}`} data-testid="world-clock-shift">
              {live ? t("plannerNow") : shift > 0 ? t("shiftLater", { diff: diffText(shift) }) : t("shiftEarlier", { diff: diffText(shift) })}
            </span>
            {!live && shown !== null && (
              <span className="text-xs text-muted-foreground">
                {t("forYou", { time: `${formatDate(localTz, shown)}, ${timeFmt(localTz).format(shown)}` })}
              </span>
            )}
            {!live && (
              <Button variant="ghost" size="sm" className="h-7 ms-auto gap-1" onClick={() => setShift(0)}>
                <RotateCcw className="w-3.5 h-3.5" /> {t("backToNow")}
              </Button>
            )}
          </div>
          <input
            type="range"
            min={-SHIFT_LIMIT}
            max={SHIFT_LIMIT}
            step={15}
            value={shift}
            onChange={(e) => setShift(Number(e.target.value))}
            aria-label={t("plannerTitle")}
            className="w-full accent-primary cursor-pointer"
            data-testid="world-clock-slider"
          />
          <p className="text-xs text-muted-foreground">{t("plannerHint")}</p>
        </div>

        {!hasMine && shown !== null && placeFromId(mine) && (
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => addPlace(mine)}>
            <MapPin className="w-3.5 h-3.5" /> {t("addMine")}
          </Button>
        )}

        {places.length === 0 && (
          <div className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
            <p>{t("emptyState")}</p>
            <Button variant="outline" size="sm" className="mt-3" onClick={() => setIds(DEFAULT_CITY_IDS)}>
              {t("resetDefaults")}
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {shown !== null &&
            displayPlaces.map((p) => {
              const parts = zonedParts(p.tz, shown);
              const off = offsetMinutes(p.tz, shown);
              const diff = off - offsetMinutes(localTz, shown);
              const delta = dayDelta(p.tz, localTz, shown);
              const band = hourBand(parts.hour, parts.weekday);
              const isDay = band !== "night";
              const name = placeName(p);
              const country = p.city ? countryOf(p.city.cc) : p.tz;
              const timeParts = timeFmt(p.tz).formatToParts(shown);
              const clock = timeParts.filter((x) => x.type !== "dayPeriod").map((x) => x.value).join("").trim();
              const period = timeParts.find((x) => x.type === "dayPeriod")?.value;
              const dateText = formatDate(p.tz, shown);
              const marker = ((parts.hour * 60 + parts.minute) / 1440) * 100;
              return (
                <Card key={p.id} className="relative group overflow-hidden" data-testid="world-clock-card">
                  <CardContent className="pt-4 pb-4">
                    <div className="flex items-start justify-between mb-3 gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-2xl leading-none">{flagOf(p.city?.cc ?? "")}</span>
                        <div className="min-w-0">
                          <div className="font-semibold text-sm leading-tight truncate">{name}</div>
                          <div className="text-xs text-muted-foreground truncate">{country}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
                        <Button
                          variant="ghost" size="icon" className="h-7 w-7"
                          aria-label={t("copy", { city: name })}
                          onClick={async () => {
                            try {
                              await navigator.clipboard.writeText(`${name}: ${clock}${period ? ` ${period}` : ""} (${formatOffset(off)}), ${dateText}`);
                              toast.success(t("copiedCity", { city: name }));
                            } catch { toast.error(t("failedCopy")); }
                          }}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </Button>
                        <Button
                          variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          aria-label={t("remove", { city: name })}
                          onClick={() => removePlace(p.id)}
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-baseline gap-1.5 mb-1">
                      <span dir="ltr" className="text-4xl font-mono font-bold tracking-tight tabular-nums" data-testid="world-clock-time">{clock}</span>
                      {live && (
                        <span dir="ltr" className="text-base font-mono text-muted-foreground tabular-nums">
                          :{String(parts.second).padStart(2, "0")}
                        </span>
                      )}
                      {period && <span className="text-sm font-medium text-muted-foreground">{period}</span>}
                      <span className="ms-auto self-center" title={isDay ? t("dayLabel") : t("nightLabel")}>
                        {isDay ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5 text-indigo-400" />}
                      </span>
                    </div>

                    <div className="text-sm text-muted-foreground mb-3">
                      {dateText}
                      {delta !== 0 && (
                        <span className="ms-1.5 text-xs font-medium text-primary">
                          ({delta > 0 ? t("tomorrow") : t("yesterday")})
                        </span>
                      )}
                    </div>

                    {/* 24 hours of this city; tap one to jump the planner there */}
                    <div className="relative mb-3">
                      <div className="flex h-3 rounded-sm overflow-hidden gap-px">
                        {Array.from({ length: 24 }, (_, h) => (
                          <button
                            key={h}
                            type="button"
                            onClick={() => setShiftToHour(p.tz, h)}
                            title={`${String(h).padStart(2, "0")}:00`}
                            aria-label={t("jumpTo", { time: `${String(h).padStart(2, "0")}:00`, city: name })}
                            className={`flex-1 ${BAND_CLASS[hourBand(h, parts.weekday)]} hover:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}
                          />
                        ))}
                      </div>
                      <div
                        className="absolute -top-0.5 -bottom-0.5 w-0.5 bg-foreground rounded pointer-events-none"
                        style={{ left: `${marker}%` }}
                        aria-hidden
                      />
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary" className="text-xs font-mono" dir="ltr">{formatOffset(off)}</Badge>
                      <Badge variant="secondary" className={`text-xs ${diff === 0 ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}>
                        {diff === 0 ? t("sameAsYou") : diff > 0 ? t("aheadOfYou", { diff: diffText(diff) }) : t("behindYou", { diff: diffText(diff) })}
                      </Badge>
                      <Badge variant="secondary" className={`text-xs ${band === "business" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}`}>
                        {band === "business" ? t("businessHours") : t("offHours")}
                      </Badge>
                      {p.tz === localTz && (
                        <Badge variant="outline" className="text-xs gap-1"><MapPin className="w-3 h-3" />{t("yourZone")}</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground pt-1">
          <span className="flex items-center gap-1.5"><Sun className="w-3.5 h-3.5 text-amber-400" /> {t("dayLabel")}</span>
          <span className="flex items-center gap-1.5"><Moon className="w-3.5 h-3.5 text-indigo-400" /> {t("nightLabel")}</span>
          <span className="flex items-center gap-1.5"><span className="inline-block w-2 h-2 rounded-full bg-emerald-500" /> {t("businessLabel")}</span>
        </div>
      </div>
    </ToolShell>
  );
}
