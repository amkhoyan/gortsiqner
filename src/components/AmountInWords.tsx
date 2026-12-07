"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { ModePicker } from "@/components/shared/ModePicker";
import { OutputPanel } from "@/components/shared/OutputPanel";
import {
  MAX_AMOUNT,
  amountInWords,
  parseAmount,
  type CurrencyCode,
  type WordsLang,
} from "@/lib/calc/amount-in-words";

const SLUG = "amount-in-words";
const CURRENCIES: CurrencyCode[] = ["AMD", "USD", "EUR", "RUB", "none"];
const LANGS: WordsLang[] = ["hy", "ru", "en"];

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

export default function AmountInWords() {
  const t = useTranslations("Tools.AmountInWords");
  const tc = useTranslations("ToolsConfig");
  const [text, setText] = useState("1500.50");
  const [currency, setCurrency] = useState<CurrencyCode>("AMD");
  const [minorInWords, setMinorInWords] = useState(false);
  const [sayOne, setSayOne] = useState(false);
  const [capitalize, setCapitalize] = useState(true);
  const [withDigits, setWithDigits] = useState(false);

  const amount = parseAmount(text);
  const tooBig = amount !== null && amount > MAX_AMOUNT;

  const digits = useMemo(() => {
    if (amount === null || tooBig) return "";
    return currency === "none"
      ? Math.round(amount).toLocaleString("ru-RU")
      : amount.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }, [amount, currency, tooBig]);

  const results = useMemo(() => {
    if (amount === null || tooBig) return null;
    return LANGS.map((lang) => {
      const words = amountInWords(amount, { lang, currency, minorInWords, sayOne, capitalize });
      return { lang, text: withDigits ? `${digits} (${words})` : words };
    });
  }, [amount, tooBig, currency, minorInWords, sayOne, capitalize, withDigits, digits]);

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="space-y-6">
        <SettingsCard title={t("amount")} description={t("amountHint")}>
          <Input
            inputMode="decimal"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="1 500,50"
            aria-label={t("amount")}
            className="text-lg font-medium"
            dir="ltr"
          />
          {text.trim() !== "" && amount === null && <p className="mt-2 text-sm text-destructive">{t("invalid")}</p>}
          {tooBig && <p className="mt-2 text-sm text-destructive">{t("tooBig")}</p>}
        </SettingsCard>

        <SettingsCard title={t("currency")}>
          <ModePicker
            aria-label={t("currency")}
            value={currency}
            onChange={(v) => setCurrency(v as CurrencyCode)}
            options={CURRENCIES.map((c) => ({ value: c, label: t(`currencies.${c}`) }))}
          />
          {currency === "none" && <p className="mt-2 text-sm text-muted-foreground">{t("noCurrencyNote")}</p>}
        </SettingsCard>

        <SettingsCard title={t("options")}>
          <div className="space-y-3">
            {currency !== "none" && (
              <ToggleRow id="aiw-minor" label={t("minorInWords")} checked={minorInWords} onChange={setMinorInWords} />
            )}
            <ToggleRow id="aiw-one" label={t("sayOne")} checked={sayOne} onChange={setSayOne} />
            <ToggleRow id="aiw-cap" label={t("capitalize")} checked={capitalize} onChange={setCapitalize} />
            <ToggleRow id="aiw-digits" label={t("withDigits")} checked={withDigits} onChange={setWithDigits} />
          </div>
        </SettingsCard>

        {results ? (
          results.map((r) => (
            <OutputPanel key={r.lang} text={r.text} title={t(`lang.${r.lang}`)} copySuccessMessage={t("copied")}>
              <p className="p-3.5 text-base leading-relaxed" lang={r.lang} data-testid={`aiw-${r.lang}`}>
                {r.text}
              </p>
            </OutputPanel>
          ))
        ) : (
          <SettingsCard>
            <p className="py-2 text-center text-sm text-muted-foreground">{t("prompt")}</p>
          </SettingsCard>
        )}
      </div>
    </ToolShell>
  );
}
