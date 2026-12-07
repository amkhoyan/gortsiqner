"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { ModePicker } from "@/components/shared/ModePicker";
import { OutputPanel } from "@/components/shared/OutputPanel";
import { hyToLatin, latinToHy, looksArmenian, type HyLatinScheme } from "@/lib/calc/hy-translit";

const SLUG = "armenian-transliterator";
type Direction = "toLatin" | "toArmenian";

export default function ArmenianTransliterator() {
  const t = useTranslations("Tools.ArmenianTransliterator");
  const tc = useTranslations("ToolsConfig");
  const [direction, setDirection] = useState<Direction>("toLatin");
  const [scheme, setScheme] = useState<HyLatinScheme>("simple");
  const [input, setInput] = useState("Բարև, Երևան։ Ոսկան Խաչատրյան");

  const output = useMemo(
    () => (direction === "toLatin" ? hyToLatin(input, scheme) : latinToHy(input)),
    [input, direction, scheme],
  );

  // Hint when the text looks like it is in the other script.
  const mismatch = input.trim().length > 3 && (direction === "toLatin") !== looksArmenian(input);

  const swap = () => {
    setInput(output);
    setDirection((d) => (d === "toLatin" ? "toArmenian" : "toLatin"));
  };

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="space-y-6">
        <SettingsCard title={t("direction")}>
          <div className="flex flex-wrap items-center gap-3">
            <ModePicker
              aria-label={t("direction")}
              value={direction}
              onChange={(v) => setDirection(v as Direction)}
              options={[
                { value: "toLatin", label: t("toLatin") },
                { value: "toArmenian", label: t("toArmenian") },
              ]}
            />
            <Button variant="outline" size="sm" onClick={swap}>
              <ArrowLeftRight className="me-1.5 h-4 w-4" />
              {t("swap")}
            </Button>
          </div>
          {direction === "toLatin" ? (
            <div className="mt-4 space-y-2">
              <ModePicker
                aria-label={t("scheme")}
                value={scheme}
                onChange={(v) => setScheme(v as HyLatinScheme)}
                options={[
                  { value: "simple", label: t("schemeSimple") },
                  { value: "iso", label: t("schemeIso") },
                ]}
              />
              <p className="text-sm text-muted-foreground">{scheme === "simple" ? t("schemeSimpleHint") : t("schemeIsoHint")}</p>
            </div>
          ) : (
            <p className="mt-3 text-sm text-muted-foreground">{t("toArmenianHint")}</p>
          )}
        </SettingsCard>

        <SettingsCard title={t("input")}>
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={6}
            aria-label={t("input")}
            placeholder={direction === "toLatin" ? "Բարև ձեզ" : "barev dzez"}
          />
          {mismatch && (
            <p className="mt-2 text-sm text-muted-foreground">
              {t("mismatch")}{" "}
              <button type="button" className="underline" onClick={() => setDirection(direction === "toLatin" ? "toArmenian" : "toLatin")}>
                {t("switchDirection")}
              </button>
            </p>
          )}
        </SettingsCard>

        <OutputPanel text={output} title={t("output")} copySuccessMessage={t("copied")} filename="transliteration.txt">
          <p className="whitespace-pre-wrap break-words p-3.5 text-base leading-relaxed" data-testid="translit-output">
            {output || <span className="text-muted-foreground">{t("empty")}</span>}
          </p>
        </OutputPanel>
      </div>
    </ToolShell>
  );
}
