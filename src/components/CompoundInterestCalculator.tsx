"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { ModePicker } from "@/components/shared/ModePicker";
import { StatStrip } from "@/components/shared/StatStrip";
import {
  contributionForGoal,
  simulate,
  type Compounding,
  type ContributionFrequency,
} from "@/lib/calc/compound-interest";

const SLUG = "compound-interest";
const COMPOUNDING: { value: Compounding; key: "monthly" | "quarterly" | "semiannual" | "yearly" | "daily" }[] = [
  { value: 12, key: "monthly" },
  { value: 4, key: "quarterly" },
  { value: 2, key: "semiannual" },
  { value: 1, key: "yearly" },
  { value: 365, key: "daily" },
];
const FREQUENCIES: ContributionFrequency[] = ["none", "monthly", "quarterly", "yearly"];

/**
 * Whole number with spaces between thousands ("1 234 567"). Fixed format
 * instead of toLocaleString, whose output differs between the build server
 * and browsers and broke hydration (React error #418).
 */
function groupDigits(v: number): string {
  const n = Math.round(v);
  const sign = n < 0 ? "-" : "";
  return sign + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
}

function num(s: string): number {
  const n = Number(s.replace(/[\s ]/g, "").replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export default function CompoundInterestCalculator() {
  const t = useTranslations("Tools.CompoundInterest");
  const tc = useTranslations("ToolsConfig");
  const [principal, setPrincipal] = useState("1000000");
  const [rate, setRate] = useState("9");
  const [years, setYears] = useState("5");
  const [extraMonths, setExtraMonths] = useState("0");
  const [compounding, setCompounding] = useState<Compounding>(12);
  const [contribution, setContribution] = useState("50000");
  const [frequency, setFrequency] = useState<ContributionFrequency>("monthly");
  const [atStart, setAtStart] = useState(false);
  const [tax, setTax] = useState("0");
  const [goal, setGoal] = useState("");

  const months = Math.min(1200, Math.round(num(years) * 12 + num(extraMonths)));
  const input = useMemo(
    () => ({
      principal: num(principal),
      annualRate: Math.min(1000, num(rate)),
      months,
      compounding,
      contribution: num(contribution),
      contributionFrequency: frequency,
      contributeAtStart: atStart,
      taxRate: num(tax),
    }),
    [principal, rate, months, compounding, contribution, frequency, atStart, tax],
  );
  const result = useMemo(() => simulate(input), [input]);
  const goalNeed = useMemo(() => {
    const g = num(goal);
    if (!g) return null;
    return contributionForGoal(g, {
      principal: input.principal,
      annualRate: input.annualRate,
      months: input.months,
      compounding: input.compounding,
      contributeAtStart: input.contributeAtStart,
      taxRate: input.taxRate,
    });
  }, [goal, input]);

  const money = groupDigits;
  const maxBal = Math.max(1, ...result.rows.map((r) => r.endBalance));

  // Running totals of money put in, to split each bar into "invested" and "interest".
  let investedSoFar = input.principal;
  const bars = result.rows.map((r) => {
    investedSoFar += r.contributions;
    return { year: r.year, invested: Math.min(investedSoFar, r.endBalance), total: r.endBalance };
  });

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="space-y-6">
        <SettingsCard title={t("deposit")}>
          <div className="grid gap-4 sm:grid-cols-2">
            <OptionRow label={t("principal")} htmlFor="ci-p">
              <Input id="ci-p" inputMode="decimal" value={principal} onChange={(e) => setPrincipal(e.target.value)} dir="ltr" />
            </OptionRow>
            <OptionRow label={t("rate")} htmlFor="ci-r">
              <Input id="ci-r" inputMode="decimal" value={rate} onChange={(e) => setRate(e.target.value)} dir="ltr" />
            </OptionRow>
            <OptionRow label={t("years")} htmlFor="ci-y">
              <Input id="ci-y" type="number" min={0} max={100} value={years} onChange={(e) => setYears(e.target.value)} />
            </OptionRow>
            <OptionRow label={t("extraMonths")} htmlFor="ci-m">
              <Input id="ci-m" type="number" min={0} max={11} value={extraMonths} onChange={(e) => setExtraMonths(e.target.value)} />
            </OptionRow>
          </div>
          <div className="mt-4">
            <OptionRow label={t("compounding")}>
              <ModePicker
                aria-label={t("compounding")}
                value={String(compounding)}
                onChange={(v) => setCompounding(Number(v) as Compounding)}
                options={COMPOUNDING.map((c) => ({ value: String(c.value), label: t(`freq.${c.key}`) }))}
              />
            </OptionRow>
          </div>
        </SettingsCard>

        <SettingsCard title={t("topUps")}>
          <div className="space-y-4">
            <ModePicker
              aria-label={t("topUpFrequency")}
              value={frequency}
              onChange={(v) => setFrequency(v as ContributionFrequency)}
              options={FREQUENCIES.map((f) => ({ value: f, label: t(`freq.${f}`) }))}
            />
            {frequency !== "none" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <OptionRow label={t("topUpAmount")} htmlFor="ci-c">
                  <Input id="ci-c" inputMode="decimal" value={contribution} onChange={(e) => setContribution(e.target.value)} dir="ltr" />
                </OptionRow>
                <div className="flex items-center gap-3 sm:pt-6">
                  <Switch id="ci-start" checked={atStart} onCheckedChange={setAtStart} />
                  <Label htmlFor="ci-start" className="text-sm font-normal">
                    {t("atStart")}
                  </Label>
                </div>
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <OptionRow label={t("tax")} hint={t("taxHint")} htmlFor="ci-t">
                <Input id="ci-t" inputMode="decimal" value={tax} onChange={(e) => setTax(e.target.value)} dir="ltr" />
              </OptionRow>
              <OptionRow label={t("goal")} hint={t("goalHint")} htmlFor="ci-g">
                <Input id="ci-g" inputMode="decimal" value={goal} onChange={(e) => setGoal(e.target.value)} dir="ltr" placeholder="10000000" />
              </OptionRow>
            </div>
          </div>
        </SettingsCard>

        <SettingsCard title={t("result")}>
          <div className="space-y-4" data-testid="ci-result">
            <div dir="ltr">
              <StatStrip
                items={[
                  { label: t("finalBalance"), value: money(result.finalBalance) },
                  { label: t("totalInvested"), value: money(result.totalInvested) },
                  { label: t("totalInterest"), value: money(result.totalInterest) },
                ]}
              />
            </div>
            <p className="text-sm text-muted-foreground">
              {t("effectiveRate", { rate: result.effectiveAnnualRate.toFixed(2) })}
              {result.totalTax > 0 && <> {t("taxPaid", { amount: money(result.totalTax) })}</>}
            </p>
            {goalNeed !== null && (
              <p className="text-sm font-medium">
                {goalNeed === 0 ? t("goalReached") : t("goalNeed", { amount: money(Math.ceil(goalNeed)) })}
              </p>
            )}
          </div>
        </SettingsCard>

        {bars.length > 0 && (
          <SettingsCard title={t("chart")}>
            <div className="flex h-48 items-end gap-1" dir="ltr" role="img" aria-label={t("chart")}>
              {bars.map((b) => (
                <div
                  key={b.year}
                  className="flex flex-1 flex-col justify-end overflow-hidden rounded-t"
                  style={{ height: `${(b.total / maxBal) * 100}%` }}
                  title={`${t("year")} ${b.year}: ${money(b.total)}`}
                >
                  <div className="bg-primary/80" style={{ flexGrow: Math.max(0, b.total - b.invested) }} />
                  <div className="bg-muted-foreground/30" style={{ flexGrow: b.invested }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-muted-foreground/30" /> {t("invested")}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm bg-primary/80" /> {t("interest")}
              </span>
            </div>
          </SettingsCard>
        )}

        {result.rows.length > 0 && (
          <SettingsCard title={t("table")}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm" data-testid="ci-table">
                <thead>
                  <tr className="text-muted-foreground">
                    <th className="py-1.5 pe-3 text-start font-normal">{t("year")}</th>
                    <th className="py-1.5 pe-3 text-end font-normal">{t("topUpsCol")}</th>
                    <th className="py-1.5 pe-3 text-end font-normal">{t("interest")}</th>
                    {result.totalTax > 0 && <th className="py-1.5 pe-3 text-end font-normal">{t("taxCol")}</th>}
                    <th className="py-1.5 text-end font-normal">{t("balance")}</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {result.rows.map((r) => (
                    <tr key={r.year} className="border-t border-border/50">
                      <td className="py-1.5 pe-3">{r.year}</td>
                      <td className="py-1.5 pe-3 text-end">{money(r.contributions)}</td>
                      <td className="py-1.5 pe-3 text-end">{money(r.interest)}</td>
                      {result.totalTax > 0 && <td className="py-1.5 pe-3 text-end">{money(r.tax)}</td>}
                      <td className="py-1.5 text-end font-medium">{money(r.endBalance)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SettingsCard>
        )}
        <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
      </div>
    </ToolShell>
  );
}
