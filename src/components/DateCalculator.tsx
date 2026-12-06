"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { ModePicker } from "@/components/shared/ModePicker";
import { StatStrip } from "@/components/shared/StatStrip";
import {
  addCalendar,
  addWorkingDays,
  armeniaHolidays,
  dayOfYear,
  diffDates,
  holidaySetFor,
  isoWeek,
  parseISO,
  todayISO,
  type ISODate,
} from "@/lib/calc/date-calc";

const SLUG = "date-calculator";
type HolidayKey = "newYear" | "christmas" | "fallenDefenders" | "army" | "women" | "genocide" | "labour" | "victory" | "republic" | "constitution" | "independence" | "newYearEve";
type Mode = "between" | "add";
type Unit = "days" | "weeks" | "months" | "years" | "workdays";
type WeekendPreset = "satSun" | "sun" | "none";
const WEEKENDS: Record<WeekendPreset, number[]> = { satSun: [0, 6], sun: [0], none: [] };

function ToggleRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="text-sm font-normal">
        {label}
      </Label>
    </div>
  );
}

function intlLocale(locale: string): string {
  return locale.startsWith("hy") ? "hy-AM" : locale;
}

export default function DateCalculator() {
  const t = useTranslations("Tools.DateCalculator");
  const tc = useTranslations("ToolsConfig");
  const locale = intlLocale(useLocale());
  const [mode, setMode] = useState<Mode>("between");
  const [start, setStart] = useState<ISODate>("");
  const [end, setEnd] = useState<ISODate>("");
  const [inclusive, setInclusive] = useState(false);
  const [useArmenia, setUseArmenia] = useState(true);
  const [weekend, setWeekend] = useState<WeekendPreset>("satSun");
  const [extraText, setExtraText] = useState("");
  const [amount, setAmount] = useState("30");
  const [unit, setUnit] = useState<Unit>("days");
  const [sign, setSign] = useState<1 | -1>(1);

  // Dates depend on the visitor's clock, so fill them after mount (static export).
  useEffect(() => {
    const today = todayISO();
    setStart(today);
    setEnd(addCalendar(today, 0, 1, 0) ?? today);
  }, []);

  const extra = useMemo(() => extraText.split(/[\s,;]+/).filter((d) => parseISO(d)), [extraText]);

  const fmt = useMemo(() => {
    const f = new Intl.DateTimeFormat(locale, { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
    return (iso: ISODate) => {
      const d = parseISO(iso);
      return d ? f.format(d) : "";
    };
  }, [locale]);

  const between = useMemo(() => {
    if (mode !== "between" || !parseISO(start) || !parseISO(end)) return null;
    const holidays = holidaySetFor(start, end, extra, useArmenia);
    const diff = diffDates(start, end, { weekend: WEEKENDS[weekend], holidays }, inclusive);
    if (!diff) return null;
    const [a, b] = start <= end ? [start, end] : [end, start];
    const inRange = useArmenia
      ? Array.from({ length: Number(b.slice(0, 4)) - Number(a.slice(0, 4)) + 1 }, (_, i) => armeniaHolidays(Number(a.slice(0, 4)) + i))
          .flat()
          .filter((h) => h.date >= a && (inclusive ? h.date <= b : h.date < b))
      : [];
    return { diff, inRange };
  }, [mode, start, end, extra, useArmenia, weekend, inclusive]);

  const added = useMemo(() => {
    if (mode !== "add" || !parseISO(start)) return null;
    const n = Math.trunc(Number(amount));
    if (!Number.isFinite(n) || Math.abs(n) > 100_000) return null;
    const k = n * sign;
    let result: ISODate | null = null;
    if (unit === "workdays") {
      const y = Number(start.slice(0, 4));
      const spanYears = Math.ceil(Math.abs(k) / 200) + 1;
      const from = `${y - (k < 0 ? spanYears : 0)}-01-01`;
      const to = `${y + (k > 0 ? spanYears : 0)}-12-31`;
      result = addWorkingDays(start, k, { weekend: WEEKENDS[weekend], holidays: holidaySetFor(from, to, extra, useArmenia) });
    } else if (unit === "days") result = addCalendar(start, 0, 0, k);
    else if (unit === "weeks") result = addCalendar(start, 0, 0, k * 7);
    else if (unit === "months") result = addCalendar(start, 0, k, 0);
    else result = addCalendar(start, k, 0, 0);
    return result;
  }, [mode, start, amount, unit, sign, weekend, extra, useArmenia]);

  const workSettings = (
    <SettingsCard title={t("workdaySettings")}>
      <div className="space-y-4">
        <ToggleRow id="dc-hy" label={t("armeniaHolidays")} checked={useArmenia} onChange={setUseArmenia} />
        <OptionRow label={t("weekend")}>
          <ModePicker
            aria-label={t("weekend")}
            value={weekend}
            onChange={(v) => setWeekend(v as WeekendPreset)}
            options={[
              { value: "satSun", label: t("weekendSatSun") },
              { value: "sun", label: t("weekendSun") },
              { value: "none", label: t("weekendNone") },
            ]}
          />
        </OptionRow>
        <OptionRow label={t("extraDaysOff")} hint={t("extraDaysOffHint")} htmlFor="dc-extra">
          <Input id="dc-extra" value={extraText} onChange={(e) => setExtraText(e.target.value)} placeholder="2026-06-01, 2026-12-30" dir="ltr" />
        </OptionRow>
      </div>
    </SettingsCard>
  );

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="space-y-6">
        <ModePicker
          aria-label={t("mode")}
          value={mode}
          onChange={(v) => setMode(v as Mode)}
          options={[
            { value: "between", label: t("modeBetween") },
            { value: "add", label: t("modeAdd") },
          ]}
        />

        {mode === "between" ? (
          <>
            <SettingsCard>
              <div className="grid gap-4 sm:grid-cols-2">
                <OptionRow label={t("startDate")} htmlFor="dc-start">
                  <Input id="dc-start" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
                </OptionRow>
                <OptionRow label={t("endDate")} htmlFor="dc-end">
                  <Input id="dc-end" type="date" value={end} onChange={(e) => setEnd(e.target.value)} />
                </OptionRow>
              </div>
              <div className="mt-4">
                <ToggleRow id="dc-incl" label={t("includeEnd")} checked={inclusive} onChange={setInclusive} />
              </div>
            </SettingsCard>

            {between && (
              <SettingsCard title={t("result")}>
                <div className="space-y-4" data-testid="date-diff">
                  <StatStrip
                    items={[
                      { label: t("totalDays"), value: between.diff.totalDays.toLocaleString(locale) },
                      {
                        label: t("ymd"),
                        value: t("ymdValue", { y: between.diff.years, m: between.diff.months, d: between.diff.days }),
                      },
                      { label: t("weeks"), value: t("weeksValue", { w: between.diff.weeks, d: between.diff.weekRemainder }) },
                    ]}
                  />
                  <StatStrip
                    items={[
                      { label: t("workingDays"), value: between.diff.workingDays },
                      { label: t("weekendDays"), value: between.diff.weekendDays },
                      { label: t("holidayDays"), value: between.diff.holidayDays },
                    ]}
                  />
                  {between.inRange.length > 0 && (
                    <div>
                      <p className="mb-2 text-sm font-medium">{t("holidaysInRange")}</p>
                      <ul className="space-y-1 text-sm">
                        {between.inRange.map((h) => (
                          <li key={h.date} className="flex flex-wrap justify-between gap-2">
                            <span>{t(`holidays.${h.key as HolidayKey}`)}</span>
                            <span className="text-muted-foreground">{fmt(h.date)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </SettingsCard>
            )}
          </>
        ) : (
          <>
            <SettingsCard>
              <div className="grid gap-4 sm:grid-cols-2">
                <OptionRow label={t("startDate")} htmlFor="dc-start2">
                  <Input id="dc-start2" type="date" value={start} onChange={(e) => setStart(e.target.value)} />
                </OptionRow>
                <OptionRow label={t("amount")} htmlFor="dc-amount">
                  <Input id="dc-amount" type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} />
                </OptionRow>
              </div>
              <div className="mt-4 space-y-3">
                <ModePicker
                  aria-label={t("direction")}
                  value={String(sign)}
                  onChange={(v) => setSign(v === "1" ? 1 : -1)}
                  options={[
                    { value: "1", label: t("add") },
                    { value: "-1", label: t("subtract") },
                  ]}
                />
                <ModePicker
                  aria-label={t("unit")}
                  value={unit}
                  onChange={(v) => setUnit(v as Unit)}
                  options={(["days", "weeks", "months", "years", "workdays"] as Unit[]).map((u) => ({ value: u, label: t(`units.${u}`) }))}
                />
              </div>
            </SettingsCard>

            {added && (
              <SettingsCard title={t("result")}>
                <div data-testid="date-added">
                  <p className="text-2xl font-semibold">{fmt(added)}</p>
                  <p className="mt-1 text-sm text-muted-foreground" dir="ltr">
                    {added}
                  </p>
                  <div className="mt-4">
                    <StatStrip
                      items={[
                        { label: t("isoWeek"), value: isoWeek(added) ?? "—" },
                        { label: t("dayOfYear"), value: dayOfYear(added) ?? "—" },
                        {
                          label: t("daysFromStart"),
                          value: diffDates(start, added, { weekend: [], holidays: new Set() })?.totalDays.toLocaleString(locale) ?? "—",
                        },
                      ]}
                    />
                  </div>
                </div>
              </SettingsCard>
            )}
          </>
        )}

        {(mode === "between" || unit === "workdays") && workSettings}
        <p className="text-xs text-muted-foreground">{t("holidayNote")}</p>
      </div>
    </ToolShell>
  );
}
