"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { StatStrip } from "@/components/shared/StatStrip";
import { SliderRow } from "@/components/shared/SliderRow";
import {
  DAILY_LIMIT_MG,
  DRINKS,
  STORAGE_KEY,
  dayStart,
  emptyData,
  hhmm,
  hhmmToMinutes,
  lastCupTime,
  levelAt,
  minutesToHHMM,
  nextBedtime,
  parseData,
  pruneOld,
  timeBelow,
  totalForDay,
  type CaffeineData,
  type CaffeineEntry,
  type DrinkId,
} from "@/lib/coffee/caffeine";
import { NumField } from "./NumField";

const SLUG = "caffeine-tracker";
const HOUR = 3_600_000;
const DAY = 24 * HOUR;

const EMOJI: Record<DrinkId, string> = {
  armenianCoffee: "☕",
  espresso: "☕",
  doubleEspresso: "☕",
  americano: "☕",
  cappuccino: "🥛",
  filter: "☕",
  instant: "🥄",
  coldBrew: "🧊",
  blackTea: "🫖",
  greenTea: "🍵",
  cola: "🥤",
  energyDrink: "⚡",
  custom: "✏️",
};

function Chart({
  entries,
  now,
  bed,
  halfLifeH,
  sleepMg,
  label,
}: {
  entries: CaffeineEntry[];
  now: number;
  bed: number;
  halfLifeH: number;
  sleepMg: number;
  label: string;
}) {
  const start = Math.min(now - 4 * HOUR, dayStart(now) + 6 * HOUR);
  const end = Math.max(bed + 2 * HOUR, now + 2 * HOUR);
  const W = 640;
  const H = 180;
  const pad = { l: 34, r: 8, t: 10, b: 22 };
  const pts: [number, number][] = [];
  let max = Math.max(sleepMg * 1.5, 100);
  const N = 160;
  for (let i = 0; i <= N; i++) {
    const t = start + ((end - start) * i) / N;
    const v = levelAt(entries, t, halfLifeH);
    if (v > max) max = v;
    pts.push([t, v]);
  }
  max = Math.ceil(max / 50) * 50;
  const x = (t: number) => pad.l + ((t - start) / (end - start)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const line = pts.map(([t, v]) => `${x(t).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const area = `${x(start)},${y(0)} ${line} ${x(end)},${y(0)}`;
  const hours: number[] = [];
  const firstHour = Math.ceil(start / (3 * HOUR)) * 3 * HOUR;
  for (let t = firstHour; t <= end; t += 3 * HOUR) hours.push(t);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={label} data-testid="caffeine-chart">
      {[0, max / 2, max].map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} stroke="var(--bt-line)" strokeWidth={1} />
          <text x={pad.l - 4} y={y(v) + 4} textAnchor="end" fontSize={10} fill="var(--bt-ink-3, #888)">
            {Math.round(v)}
          </text>
        </g>
      ))}
      {hours.map((t) => (
        <text key={t} x={x(t)} y={H - 6} textAnchor="middle" fontSize={10} fill="var(--bt-ink-3, #888)">
          {hhmm(t)}
        </text>
      ))}
      <line x1={pad.l} x2={W - pad.r} y1={y(sleepMg)} y2={y(sleepMg)} stroke="#6a994e" strokeDasharray="4 4" strokeWidth={1.5} />
      <polygon points={area} fill="var(--bt-cat-coffee-fg)" opacity={0.15} />
      <polyline points={line} fill="none" stroke="var(--bt-cat-coffee-fg)" strokeWidth={2.5} strokeLinejoin="round" />
      <line x1={x(now)} x2={x(now)} y1={pad.t} y2={H - pad.b} stroke="var(--bt-ink, #333)" strokeWidth={1.5} />
      <line x1={x(bed)} x2={x(bed)} y1={pad.t} y2={H - pad.b} stroke="#5a67d8" strokeDasharray="3 3" strokeWidth={1.5} />
      <text x={x(bed) + 3} y={pad.t + 10} fontSize={11} fill="#5a67d8">
        🌙
      </text>
      {entries
        .filter((e) => e.t >= start && e.t <= end)
        .map((e) => (
          <circle key={e.id} cx={x(e.t)} cy={y(0)} r={4} fill="var(--bt-cat-coffee-fg)" />
        ))}
    </svg>
  );
}

export default function CaffeineTracker() {
  const t = useTranslations("Tools.CaffeineTracker");
  const tk = t as unknown as (key: string, values?: Record<string, string | number>) => string;
  const tc = useTranslations("ToolsConfig");
  const [data, setData] = useState<CaffeineData>(emptyData);
  const [now, setNow] = useState(0);
  const [timeText, setTimeText] = useState("");
  const [customMg, setCustomMg] = useState(100);
  const [bedText, setBedText] = useState(minutesToHHMM(data.settings.bedtime));
  const loaded = useRef(false);

  useEffect(() => {
    const d = parseData(localStorage.getItem(STORAGE_KEY));
    d.entries = pruneOld(d.entries, Date.now());
    setData(d);
    setBedText(minutesToHHMM(d.settings.bedtime));
    loaded.current = true;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      /* storage blocked */
    }
  }, [data]);

  const s = data.settings;
  const bed = nextBedtime(now, s.bedtime);
  const level = levelAt(data.entries, now, s.halfLifeH);
  const atBed = levelAt(data.entries, bed, s.halfLifeH);
  const today = totalForDay(data.entries, now);
  const clearAt = timeBelow(data.entries, now, s.sleepMg, s.halfLifeH);
  const lastFilter = lastCupTime(data.entries, now, 95, s);

  const todayEntries = useMemo(
    () => data.entries.filter((e) => e.t >= dayStart(now) && e.t < dayStart(now) + DAY).sort((a, b) => b.t - a.t),
    [data.entries, now],
  );
  const week = useMemo(() => {
    const out: { day: number; mg: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = dayStart(now) - i * DAY;
      out.push({ day: d, mg: totalForDay(data.entries, d + HOUR) });
    }
    return out;
  }, [data.entries, now]);
  const weekMax = Math.max(DAILY_LIMIT_MG, ...week.map((w) => w.mg));

  const entryTime = (): number => {
    const n = Date.now();
    const m = hhmmToMinutes(timeText);
    if (m == null) return n;
    let tt = dayStart(n) + m * 60_000;
    if (tt > n + 5 * 60_000) tt -= DAY; // a time later than now means last night
    return tt;
  };

  const add = (drink: DrinkId, mg: number) => {
    if (!(mg > 0)) return;
    const e: CaffeineEntry = { id: Math.random().toString(36).slice(2, 10), t: entryTime(), mg, drink };
    const before = totalForDay(data.entries, e.t);
    setData((d) => ({ ...d, entries: pruneOld([...d.entries, e], Date.now()) }));
    setNow(Date.now());
    setTimeText("");
    toast.success(t("added", { drink: tk(`drinks.${drink}`), mg }));
    if (before < DAILY_LIMIT_MG && before + mg >= DAILY_LIMIT_MG) toast.warning(t("overLimit", { limit: DAILY_LIMIT_MG }));
  };
  const remove = (id: string) => setData((d) => ({ ...d, entries: d.entries.filter((e) => e.id !== id) }));
  const setSetting = <K extends keyof typeof s>(k: K, v: (typeof s)[K]) =>
    setData((d) => ({ ...d, settings: { ...d.settings, [k]: v } }));

  const mg = (v: number) => `${Math.round(v)} ${t("mg")}`;

  if (!now) {
    // Times depend on the visitor's clock and time zone, so render them only in the browser.
    return (
      <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
        <div className="min-h-[600px]" />
      </ToolShell>
    );
  }

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="max-w-3xl mx-auto space-y-6">
        <StatStrip
          data-testid="caffeine-stats"
          items={[
            { label: t("now"), value: mg(level) },
            { label: t("atBedtime", { time: hhmm(bed) }), value: mg(atBed), sub: atBed <= s.sleepMg ? t("sleepOk") : t("sleepNotOk") },
            { label: t("today"), value: mg(today), sub: t("ofLimit", { limit: DAILY_LIMIT_MG }) },
            {
              label: t("clearAfter"),
              value: level <= s.sleepMg && clearAt === now ? t("alreadyClear") : clearAt ? hhmm(clearAt) : "—",
              sub: t("belowMg", { mg: s.sleepMg }),
            },
          ]}
        />

        <SettingsCard title={t("curve")} description={t("curveHint")}>
          <Chart entries={data.entries} now={now} bed={bed} halfLifeH={s.halfLifeH} sleepMg={s.sleepMg} label={t("curve")} />
          <p className="text-sm" data-testid="caffeine-advice">
            {lastFilter ? t("lastCup", { time: hhmm(lastFilter) }) : t("noMoreToday")}
          </p>
        </SettingsCard>

        <SettingsCard title={t("addDrink")}>
          <OptionRow label={t("when")} htmlFor="caf-time" hint={t("whenHint")}>
            <Input
              id="caf-time"
              type="time"
              className="h-10 w-36"
              dir="ltr"
              value={timeText}
              onChange={(e) => setTimeText(e.target.value)}
            />
          </OptionRow>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" data-testid="caffeine-drinks">
            {DRINKS.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => add(d.id, d.mg)}
                className="flex items-center gap-2 rounded-lg border border-[var(--bt-line)] px-3 py-2 text-start hover:bg-muted transition-colors"
              >
                <span className="text-xl" aria-hidden>
                  {EMOJI[d.id]}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium truncate">{tk(`drinks.${d.id}`)}</span>
                  <span className="block text-xs text-muted-foreground">{mg(d.mg)}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <OptionRow label={t("customMg")} htmlFor="caf-custom" className="flex-1">
              <NumField id="caf-custom" value={customMg} onCommit={setCustomMg} step={5} max={1000} suffix={t("mg")} />
            </OptionRow>
            <Button onClick={() => add("custom", customMg)} variant="secondary">
              <Plus className="h-4 w-4 me-1" /> {t("add")}
            </Button>
          </div>
        </SettingsCard>

        <SettingsCard title={t("todayList")}>
          {todayEntries.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("nothingYet")}</p>
          ) : (
            <ul className="divide-y divide-[var(--bt-line)]" data-testid="caffeine-list">
              {todayEntries.map((e) => (
                <li key={e.id} className="flex items-center gap-3 py-2">
                  <span className="font-mono text-sm tabular-nums w-12" dir="ltr">
                    {hhmm(e.t)}
                  </span>
                  <span className="flex-1 text-sm">
                    {EMOJI[e.drink]} {tk(`drinks.${e.drink}`)}
                  </span>
                  <span className="text-sm tabular-nums">{mg(e.mg)}</span>
                  <Button variant="ghost" size="icon" aria-label={t("remove")} onClick={() => remove(e.id)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <div className="pt-2">
            <div className="text-xs font-mono uppercase text-muted-foreground mb-2">{t("last7")}</div>
            <div className="flex items-end gap-2 h-24" aria-label={t("last7")}>
              {week.map((w) => (
                <div key={w.day} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <span className="text-[10px] tabular-nums text-muted-foreground">{w.mg ? Math.round(w.mg) : ""}</span>
                  <div
                    className="w-full rounded-t"
                    style={{
                      height: `${Math.max(2, (w.mg / weekMax) * 70)}%`,
                      background: w.mg > DAILY_LIMIT_MG ? "#d1495b" : "var(--bt-cat-coffee-fg)",
                      opacity: w.mg ? 0.85 : 0.2,
                    }}
                  />
                  <span className="text-[10px] text-muted-foreground">{tk(`weekdays.${new Date(w.day).getDay()}`)}</span>
                </div>
              ))}
            </div>
          </div>
        </SettingsCard>

        <SettingsCard title={t("settings")}>
          <OptionRow label={t("bedtime")} htmlFor="caf-bed">
            <Input
              id="caf-bed"
              type="time"
              className="h-10 w-36"
              dir="ltr"
              value={bedText}
              onChange={(e) => {
                setBedText(e.target.value);
                const m = hhmmToMinutes(e.target.value);
                if (m != null) setSetting("bedtime", m);
              }}
            />
          </OptionRow>
          <SliderRow
            label={t("halfLife")}
            value={s.halfLifeH}
            display={t("hours", { n: s.halfLifeH })}
            min={2}
            max={10}
            step={0.5}
            onChange={(v) => setSetting("halfLifeH", v)}
          />
          <p className="text-xs text-muted-foreground">{t("halfLifeHint")}</p>
          <SliderRow
            label={t("sleepLevel")}
            value={s.sleepMg}
            display={mg(s.sleepMg)}
            min={0}
            max={200}
            step={10}
            onChange={(v) => setSetting("sleepMg", v)}
          />
          <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
