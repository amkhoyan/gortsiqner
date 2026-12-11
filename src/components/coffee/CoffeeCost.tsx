"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { StatStrip } from "@/components/shared/StatStrip";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LOAN_CURRENCIES, defaultCurrency, formatMoney, type LoanCurrency } from "@/lib/calc/loan";
import { DEFAULTS, STORAGE_KEY, computeCost, type CostInputs } from "@/lib/coffee/cost";
import { NumField } from "./NumField";

const SLUG = "coffee-cost-calculator";
const SYMBOL: Record<LoanCurrency, string> = { AMD: "֏", USD: "$", EUR: "€", RUB: "₽" };

function Bar({ label, value, max, money, color }: { label: string; value: number; max: number; money: string; color: string }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-medium tabular-nums" dir="ltr">
          {money}
        </span>
      </div>
      <div className="h-3 rounded-full bg-muted overflow-hidden">
        <div className="h-full rounded-full transition-all" style={{ width: `${max > 0 ? Math.max(1, (value / max) * 100) : 0}%`, background: color }} />
      </div>
    </div>
  );
}

export default function CoffeeCost() {
  const t = useTranslations("Tools.CoffeeCost");
  const tk = t as unknown as (key: string, values?: Record<string, string | number>) => string;
  const tc = useTranslations("ToolsConfig");
  const locale = useLocale();
  const [inp, setInp] = useState<CostInputs>(() => DEFAULTS[defaultCurrency(locale)]);
  const loaded = useRef(false);

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (p && LOAN_CURRENCIES.includes(p.currency)) setInp({ ...DEFAULTS[p.currency as LoanCurrency], ...p });
    } catch {
      /* ignore */
    }
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(inp));
    } catch {
      /* ignore */
    }
  }, [inp]);

  const set = <K extends keyof CostInputs>(k: K) => (v: CostInputs[K]) => setInp((p) => ({ ...p, [k]: v }));
  const r = computeCost(inp);
  const m = (v: number) => formatMoney(v, inp.currency);
  const cur = SYMBOL[inp.currency];
  const moneyStep = inp.currency === "AMD" || inp.currency === "RUB" ? 10 : 0.1;
  const maxYear = Math.max(r.cafeYear, r.homeYear);

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <SettingsCard title={t("habit")}>
            <OptionRow label={t("currency")} htmlFor="cc-currency">
              <Select
                value={inp.currency}
                onValueChange={(v) => setInp({ ...DEFAULTS[v as LoanCurrency], cupsPerDay: inp.cupsPerDay, daysPerWeek: inp.daysPerWeek, gramsPerCup: inp.gramsPerCup })}
              >
                <SelectTrigger id="cc-currency" data-testid="cc-currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LOAN_CURRENCIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {tk(`currency${c}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </OptionRow>
            <OptionRow label={t("cupsPerDay")} htmlFor="cc-cups">
              <NumField id="cc-cups" value={inp.cupsPerDay} onCommit={set("cupsPerDay")} step={1} max={20} />
            </OptionRow>
            <OptionRow label={t("daysPerWeek")} htmlFor="cc-days">
              <NumField id="cc-days" value={inp.daysPerWeek} onCommit={set("daysPerWeek")} step={1} max={7} />
            </OptionRow>
            <OptionRow label={t("cafePrice")} htmlFor="cc-cafe">
              <NumField id="cc-cafe" value={inp.cafePrice} onCommit={set("cafePrice")} step={moneyStep} suffix={cur} data-testid="cc-cafe" />
            </OptionRow>
          </SettingsCard>

          <SettingsCard title={t("home")}>
            <OptionRow label={t("bagPrice")} htmlFor="cc-bag">
              <NumField id="cc-bag" value={inp.bagPrice} onCommit={set("bagPrice")} step={moneyStep} suffix={cur} />
            </OptionRow>
            <OptionRow label={t("bagGrams")} htmlFor="cc-grams">
              <NumField id="cc-grams" value={inp.bagGrams} onCommit={set("bagGrams")} step={50} suffix={t("g")} />
            </OptionRow>
            <OptionRow label={t("gramsPerCup")} htmlFor="cc-gpc" hint={t("gramsPerCupHint")}>
              <NumField id="cc-gpc" value={inp.gramsPerCup} onCommit={set("gramsPerCup")} step={1} suffix={t("g")} />
            </OptionRow>
            <OptionRow label={t("extras")} htmlFor="cc-extras" hint={t("extrasHint")}>
              <NumField id="cc-extras" value={inp.extrasPerCup} onCommit={set("extrasPerCup")} step={moneyStep} suffix={cur} />
            </OptionRow>
            <OptionRow label={t("equipment")} htmlFor="cc-eq" hint={t("equipmentHint")}>
              <NumField id="cc-eq" value={inp.equipment} onCommit={set("equipment")} step={moneyStep * 100} suffix={cur} />
            </OptionRow>
          </SettingsCard>
        </div>

        <StatStrip
          data-testid="cc-stats"
          items={[
            { label: t("homeCup"), value: m(r.homePerCup), sub: t("vsCafe", { price: m(inp.cafePrice) }) },
            { label: t("cafeMonth"), value: m(r.cafeMonth), sub: t("cupsMonth", { n: Math.round(r.cupsPerMonth) }) },
            { label: t("saveMonth"), value: m(r.saveMonth) },
            {
              label: t("breakEven"),
              value: r.breakEvenDays == null ? "—" : r.breakEvenDays === 0 ? t("rightAway") : t("days", { n: r.breakEvenDays }),
              sub: r.breakEvenCups == null ? t("noBreakEven") : t("cups", { n: r.breakEvenCups }),
            },
          ]}
        />

        <SettingsCard title={t("perYear")}>
          <div className="space-y-4" data-testid="cc-year">
            <Bar label={t("cafeYear")} value={r.cafeYear} max={maxYear} money={m(r.cafeYear)} color="#d1495b" />
            <Bar label={t("homeYear")} value={r.homeYear} max={maxYear} money={m(r.homeYear)} color="var(--bt-cat-coffee-fg)" />
            <p className="text-sm">
              {r.saveYearNet > 0
                ? t("summarySave", { amount: m(r.saveYearNet) })
                : r.saveMonth > 0
                  ? t("summaryLater", { amount: m(r.saveMonth * 12) })
                  : t("summaryCafeCheaper")}
            </p>
          </div>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
