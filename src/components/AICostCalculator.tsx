"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { StatStrip } from "@/components/shared/StatStrip";
import { AI_MODELS, AI_PRICES_CHECKED } from "@/lib/ai-models";
import { useLiteral } from "@/lib/use-literal";

export default function AICostCalculator() {
  const t = useTranslations("Tools.AICostCalculator");
  const tc = useTranslations("ToolsConfig");
  const [modelId, setModelId] = useState("gpt-4o");
  const [inputTokens, setInputTokens] = useState<string>("1000");
  const [outputTokens, setOutputTokens] = useState<string>("500");
  const [requests, setRequests] = useState<string>("1");
  const L = useLiteral();
  // Prices start from the built-in list but can be overwritten, since providers change them often.
  const [priceOverride, setPriceOverride] = useState<{ id: string; input: string; output: string } | null>(null);

  const model = AI_MODELS.find((m) => m.id === modelId) ?? AI_MODELS[0];
  const inp = parseInt(inputTokens) || 0;
  const out = parseInt(outputTokens) || 0;
  const reqs = parseInt(requests) || 1;

  const override = priceOverride?.id === model.id ? priceOverride : null;
  const inPriceText = override?.input ?? String(model.inputPricePer1M);
  const outPriceText = override?.output ?? String(model.outputPricePer1M);
  const inPrice = parseFloat(inPriceText) || 0;
  const outPrice = parseFloat(outPriceText) || 0;
  const setPrice = (which: "input" | "output", value: string) =>
    setPriceOverride({ id: model.id, input: inPriceText, output: outPriceText, [which]: value });

  const inputCostPerReq = (inp / 1_000_000) * inPrice;
  const outputCostPerReq = (out / 1_000_000) * outPrice;
  const totalPerReq = inputCostPerReq + outputCostPerReq;
  const totalAll = totalPerReq * reqs;

  const fmt = (n: number) => {
    if (n === 0) return "$0.000000";
    if (n < 0.000001) return `$${n.toExponential(3)}`;
    if (n < 0.01) return `$${n.toFixed(6)}`;
    if (n < 1) return `$${n.toFixed(4)}`;
    return `$${n.toFixed(2)}`;
  };

  const handleReset = () => {
    setInputTokens("1000");
    setOutputTokens("500");
    setRequests("1");
    setModelId("gpt-4o");
    setPriceOverride(null);
  };

  return (
    <ToolShell
      slug="ai-cost-calculator"
      title={tc("tools.ai-cost-calculator.name")}
      sub={tc("tools.ai-cost-calculator.description")}
      controls={
        <Button variant="outline" size="sm" onClick={handleReset}>
          {t("resetAll")}
        </Button>
      }
    >
      <div className="space-y-4">
        <SettingsCard>
          <OptionRow label={t("modelLabel")} htmlFor="cost-model">
            <Select value={modelId} onValueChange={setModelId}>
              <SelectTrigger id="cost-model">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AI_MODELS.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name} — {m.provider}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </OptionRow>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <OptionRow label={`${t("inputPrice")} ($ ${t("per1MTokens")})`} htmlFor="cost-input-price">
              <Input
                id="cost-input-price"
                type="number"
                min="0"
                step="0.01"
                value={inPriceText}
                onChange={(e) => setPrice("input", e.target.value)}
              />
            </OptionRow>
            <OptionRow label={`${t("outputPrice")} ($ ${t("per1MTokens")})`} htmlFor="cost-output-price">
              <Input
                id="cost-output-price"
                type="number"
                min="0"
                step="0.01"
                value={outPriceText}
                onChange={(e) => setPrice("output", e.target.value)}
              />
            </OptionRow>
          </div>
          <p className="text-xs text-muted-foreground" data-testid="prices-checked">
            {L("Prices as of")} {AI_PRICES_CHECKED}. {L("Providers change prices often. Check their pricing page and type the current price above if it differs.")}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <OptionRow label={t("inputTokensLabel")} htmlFor="cost-input-tokens">
              <Input
                id="cost-input-tokens"
                dir="auto"
                type="number"
                min="0"
                value={inputTokens}
                onChange={(e) => setInputTokens(e.target.value)}
                placeholder="0"
              />
            </OptionRow>
            <OptionRow label={t("outputTokensLabel")} htmlFor="cost-output-tokens">
              <Input
                id="cost-output-tokens"
                dir="auto"
                type="number"
                min="0"
                value={outputTokens}
                onChange={(e) => setOutputTokens(e.target.value)}
                placeholder="0"
              />
            </OptionRow>
            <OptionRow label={t("requestsLabel")} htmlFor="cost-requests">
              <Input
                id="cost-requests"
                dir="auto"
                type="number"
                min="1"
                value={requests}
                onChange={(e) => setRequests(e.target.value)}
                placeholder="1"
              />
            </OptionRow>
          </div>
        </SettingsCard>

        <StatStrip
          items={[
            { label: t("inputCost"), value: fmt(inputCostPerReq), sub: t("perRequest") },
            { label: t("outputCost"), value: fmt(outputCostPerReq), sub: t("perRequest") },
            { label: t("totalCost"), value: fmt(totalPerReq), sub: t("perRequest") },
            ...(reqs > 1
              ? [
                  {
                    label: t("totalCost"),
                    value: fmt(totalAll),
                    sub: `${t("totalForRequests")} (×${reqs.toLocaleString()})`,
                  },
                ]
              : []),
          ]}
        />
      </div>
    </ToolShell>
  );
}
