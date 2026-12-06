"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { StatStrip } from "@/components/shared/StatStrip";
import { OutputPanel } from "@/components/shared/OutputPanel";
import { describe, fmtStat, histogram, parseNumbers, percentile } from "@/lib/calc/statistics";

const SLUG = "statistics-calculator";
const SAMPLE = "12, 15, 11, 18, 15, 14, 22, 15, 13, 40";

export default function StatisticsCalculator() {
  const t = useTranslations("Tools.StatisticsCalculator");
  const tc = useTranslations("ToolsConfig");
  const [text, setText] = useState(SAMPLE);
  const [pText, setPText] = useState("90");

  const { values, rejected } = useMemo(() => parseNumbers(text), [text]);
  const stats = useMemo(() => describe(values), [values]);
  const p = Math.min(100, Math.max(0, Number(pText) || 0));
  const bins = useMemo(() => (stats ? histogram(stats.sorted) : []), [stats]);
  const maxBin = Math.max(1, ...bins.map((b) => b.count));

  const rows: [string, string][] = stats
    ? [
        [t("count"), String(stats.count)],
        [t("sum"), fmtStat(stats.sum)],
        [t("mean"), fmtStat(stats.mean)],
        [t("median"), fmtStat(stats.median)],
        [t("mode"), stats.modes.length ? `${stats.modes.map((m) => fmtStat(m)).join(", ")} (×${stats.modeCount})` : t("noMode")],
        [t("min"), fmtStat(stats.min)],
        [t("max"), fmtStat(stats.max)],
        [t("range"), fmtStat(stats.range)],
        [t("q1"), fmtStat(stats.q1)],
        [t("q3"), fmtStat(stats.q3)],
        [t("iqr"), fmtStat(stats.iqr)],
        [t("sampleSD"), fmtStat(stats.sampleSD)],
        [t("populationSD"), fmtStat(stats.populationSD)],
        [t("sampleVariance"), fmtStat(stats.sampleVariance)],
        [t("populationVariance"), fmtStat(stats.populationVariance)],
        [t("standardError"), fmtStat(stats.standardError)],
        [t("cv"), Number.isFinite(stats.cv) ? `${fmtStat(stats.cv, 2)}%` : "—"],
        [t("geometricMean"), fmtStat(stats.geometricMean)],
        [t("harmonicMean"), fmtStat(stats.harmonicMean)],
        [t("percentileValue", { p }), fmtStat(percentile(stats.sorted, p))],
        [t("outliers"), stats.outliers.length ? stats.outliers.map((v) => fmtStat(v)).join(", ") : t("none")],
      ]
    : [];

  const summary = rows.map(([k, v]) => `${k}: ${v}`).join("\n");

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="space-y-6">
        <SettingsCard title={t("data")} description={t("dataHint")}>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} aria-label={t("data")} dir="ltr" className="font-mono" />
          {rejected.length > 0 && (
            <p className="mt-2 text-sm text-muted-foreground">
              {t("skipped", { n: rejected.length })} <span dir="ltr">{rejected.slice(0, 5).join(" ")}</span>
            </p>
          )}
          <div className="mt-4 max-w-xs">
            <OptionRow label={t("percentile")} htmlFor="st-p">
              <Input id="st-p" type="number" min={0} max={100} value={pText} onChange={(e) => setPText(e.target.value)} />
            </OptionRow>
          </div>
        </SettingsCard>

        {stats ? (
          <>
            <div dir="ltr">
              <StatStrip
                items={[
                  { label: t("mean"), value: fmtStat(stats.mean, 4) },
                  { label: t("median"), value: fmtStat(stats.median, 4) },
                  { label: t("sampleSD"), value: fmtStat(stats.sampleSD, 4) },
                  { label: t("count"), value: stats.count },
                ]}
              />
            </div>

            <OutputPanel text={summary} title={t("results")} copySuccessMessage={t("copied")} filename="statistics.txt">
              <table className="w-full text-sm" data-testid="stats-table">
                <tbody>
                  {rows.map(([k, v]) => (
                    <tr key={k} className="border-b border-border/50 last:border-0">
                      <th scope="row" className="py-1.5 pe-4 text-start font-normal text-muted-foreground">
                        {k}
                      </th>
                      <td className="py-1.5 text-end font-mono tabular-nums" dir="ltr">
                        {v}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </OutputPanel>

            {bins.length > 1 && (
              <SettingsCard title={t("histogram")}>
                <div className="flex h-40 items-end gap-1" dir="ltr" role="img" aria-label={t("histogram")}>
                  {bins.map((b, i) => (
                    <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1">
                      <span className="text-[10px] text-muted-foreground">{b.count || ""}</span>
                      <div
                        className="w-full rounded-t bg-primary/70"
                        style={{ height: `${(b.count / maxBin) * 100}%`, minHeight: b.count ? 2 : 0 }}
                        title={`${fmtStat(b.from, 3)} – ${fmtStat(b.to, 3)}: ${b.count}`}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-1 flex justify-between text-[11px] text-muted-foreground" dir="ltr">
                  <span>{fmtStat(stats.min, 3)}</span>
                  <span>{fmtStat(stats.max, 3)}</span>
                </div>
              </SettingsCard>
            )}

            <SettingsCard title={t("sorted")}>
              <p className="break-words font-mono text-sm" dir="ltr">
                {stats.sorted.map((v) => fmtStat(v)).join(", ")}
              </p>
            </SettingsCard>
          </>
        ) : (
          <SettingsCard>
            <p className="py-2 text-center text-sm text-muted-foreground">{t("prompt")}</p>
          </SettingsCard>
        )}
      </div>
    </ToolShell>
  );
}
