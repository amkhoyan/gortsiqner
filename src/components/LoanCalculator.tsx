"use client";

import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { StatStrip } from "@/components/shared/StatStrip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LOAN_CURRENCIES,
  calculateLoan,
  defaultCurrency,
  formatMoney,
  termToMonths,
  type LoanCurrency,
  type LoanMethod,
  type TermUnit,
} from "@/lib/calc/loan";

const CURRENCY_KEY = "bt_loan_currency";

export default function LoanCalculator() {
  const t = useTranslations("Tools.LoanCalculator");
  const tc = useTranslations("ToolsConfig");
  const locale = useLocale();
  const [currency, setCurrencyState] = useState<LoanCurrency>(() => defaultCurrency(locale));
  const [principal, setPrincipal] = useState(() => (defaultCurrency(locale) === "AMD" ? "1000000" : "10000"));
  const [rate, setRate] = useState("12");
  const [term, setTerm] = useState("12");
  const [unit, setUnit] = useState<TermUnit>("months");
  const [method, setMethod] = useState<LoanMethod>("annuity");
  const [showSchedule, setShowSchedule] = useState(false);

  // Remember the visitor's currency choice (read after mount to keep SSR stable).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(CURRENCY_KEY) as LoanCurrency | null;
      if (saved && LOAN_CURRENCIES.includes(saved)) setCurrencyState(saved);
    } catch {
      /* storage blocked */
    }
  }, []);
  const setCurrency = (c: LoanCurrency) => {
    setCurrencyState(c);
    try {
      localStorage.setItem(CURRENCY_KEY, c);
    } catch {
      /* storage blocked */
    }
  };
  const formatCurrency = (v: number) => formatMoney(v, currency);

  // Switching the unit converts the typed value so the loan stays the same.
  const changeUnit = (next: TermUnit) => {
    if (next === unit) return;
    const v = parseFloat(term);
    if (Number.isFinite(v) && v > 0) {
      const converted = next === "years" ? v / 12 : v * 12;
      setTerm(String(Math.round(converted * 100) / 100));
    }
    setUnit(next);
  };

  const months = termToMonths(parseFloat(term), unit);
  const result = useMemo(
    () => calculateLoan(parseFloat(principal), parseFloat(rate), months, method),
    [principal, rate, months, method]
  );

  const principalPct = result
    ? ((parseFloat(principal) / result.totalPayment) * 100).toFixed(1)
    : "0";
  const interestPct = result
    ? ((result.totalInterest / result.totalPayment) * 100).toFixed(1)
    : "0";

  return (
    <ToolShell
      slug="loan-calculator"
      title={tc("tools.loan-calculator.name")}
      sub={tc("tools.loan-calculator.description")}
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <SettingsCard title={t("loanDetails")}>
            <OptionRow label={t("loanAmount")} htmlFor="loan-amount">
              <Input
                id="loan-amount"
                type="number"
                min="0"
                value={principal}
                onChange={(e) => setPrincipal(e.target.value)}
                placeholder="10000"
                dir="ltr"
              />
            </OptionRow>
            <OptionRow label={t("annualInterestRate")} htmlFor="loan-rate">
              <Input
                id="loan-rate"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={rate}
                onChange={(e) => setRate(e.target.value)}
                placeholder="5"
                dir="ltr"
              />
            </OptionRow>
            <OptionRow label={t("loanTerm")} htmlFor="loan-term">
              <div className="flex gap-2">
                <Input
                  id="loan-term"
                  type="number"
                  min="1"
                  max={unit === "years" ? "50" : "600"}
                  step={unit === "years" ? "0.5" : "1"}
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  placeholder="12"
                  dir="ltr"
                  className="flex-1"
                />
                <Select value={unit} onValueChange={(v) => changeUnit(v as TermUnit)}>
                  <SelectTrigger className="w-32" aria-label={t("termUnit")} data-testid="loan-term-unit">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="months">{t("unitMonths")}</SelectItem>
                    <SelectItem value="years">{t("unitYears")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </OptionRow>
            <OptionRow label={t("currency")} htmlFor="loan-currency">
              <Select value={currency} onValueChange={(v) => setCurrency(v as LoanCurrency)}>
                <SelectTrigger id="loan-currency" data-testid="loan-currency">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {LOAN_CURRENCIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {t(`currency${c}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </OptionRow>
            <OptionRow label={t("method")} htmlFor="loan-method">
              <Select value={method} onValueChange={(v) => setMethod(v as LoanMethod)}>
                <SelectTrigger id="loan-method">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="annuity">{t("methodAnnuity")}</SelectItem>
                  <SelectItem value="differentiated">{t("methodDifferentiated")}</SelectItem>
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-muted-foreground">
                {method === "annuity" ? t("methodAnnuityHint") : t("methodDifferentiatedHint")}
              </p>
            </OptionRow>
          </SettingsCard>

          <div className="space-y-4">
            {result ? (
              <>
                {/* Hero readout stays a bespoke colored surface (bg-primary) —
                    it's a deliberate visual emphasis for the single headline
                    number, not a generic stat tile. */}
                <Card className="bg-primary text-primary-foreground">
                  <CardContent className="pt-6">
                    <div className="text-sm opacity-80 mb-1">
                      {method === "differentiated" ? t("firstPayment") : t("monthlyPayment")}
                    </div>
                    <div className="text-4xl font-bold" dir="ltr" data-testid="loan-monthly">
                      {formatCurrency(result.firstPayment)}
                    </div>
                    {method === "differentiated" && (
                      <div className="mt-1 text-sm opacity-80">
                        {t("lastPayment")}: <span dir="ltr">{formatCurrency(result.lastPayment)}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <StatStrip
                  items={[
                    { label: t("totalPayment"), value: <span dir="ltr">{formatCurrency(result.totalPayment)}</span> },
                    // content value: orange highlights the interest-vs-principal
                    // split; no --bt token distinguishes "interest" from other
                    // numeric results, so the literal stays.
                    { label: t("totalInterest"), value: <span className="text-orange-500" dir="ltr">{formatCurrency(result.totalInterest)}</span> },
                    { label: t("principal"), value: <span dir="ltr">{principalPct}%</span> },
                    { label: t("interestRatio"), value: <span className="text-orange-500" dir="ltr">{interestPct}%</span> },
                  ]}
                />

                {/* Visual breakdown bar: embedded proportional visualization,
                    stays bespoke — no molecule fits a progress/split bar. */}
                <div className="space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground" dir="ltr">
                    <span>{t("principal")} {principalPct}%</span>
                    <span>{t("interest")} {interestPct}%</span>
                  </div>
                  <div className="h-3 rounded-full overflow-hidden bg-muted flex">
                    <div
                      className="bg-primary h-full transition-[width]"
                      style={{ width: `${principalPct}%` }}
                    />
                    <div
                      className="bg-orange-400 h-full transition-[width]"
                      style={{ width: `${interestPct}%` }}
                    />
                  </div>
                </div>
              </>
            ) : (
              <Card>
                <CardContent className="pt-6 text-center text-muted-foreground">
                  {t("enterDetails")}
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        {result && result.schedule.length > 0 && (
          <div>
            <button
              onClick={() => setShowSchedule(!showSchedule)}
              className="text-sm text-primary underline underline-offset-4 hover:opacity-80"
            >
              {showSchedule ? t("hideSchedule") : t("showSchedule")} ({months} {t("payments")})
            </button>

            {/* Amortization table: data table with per-row values, stays
                bespoke — no molecule fits a scrollable data table. */}
            {showSchedule && (
              <Card className="mt-3 overflow-hidden">
                <div className="overflow-x-auto max-h-96 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="sticky top-0 bg-muted">
                      <tr>
                        {[t("month"), t("payment"), t("principal"), t("interest"), t("balance")].map((h) => (
                          <th key={h} className="px-4 py-2 text-start font-medium text-muted-foreground">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {result.schedule.map((row) => (
                        <tr key={row.month} className="hover:bg-muted/50">
                          <td className="px-4 py-2">{row.month}</td>
                          <td className="px-4 py-2">{formatCurrency(row.payment)}</td>
                          <td className="px-4 py-2 text-primary">{formatCurrency(row.principal)}</td>
                          <td className="px-4 py-2 text-orange-500">{formatCurrency(row.interest)}</td>
                          <td className="px-4 py-2">{formatCurrency(row.balance)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </ToolShell>
  );
}
