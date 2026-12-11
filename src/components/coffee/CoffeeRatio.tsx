"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { StatStrip } from "@/components/shared/StatStrip";
import { ModePicker } from "@/components/shared/ModePicker";
import { SliderRow } from "@/components/shared/SliderRow";
import { playBeep } from "@/lib/time-format";
import {
  BREW_METHODS,
  METHODS,
  beverageFor,
  coffeeFor,
  currentStepIndex,
  formatClock,
  recipe,
  round1,
  waterFor,
  type BrewMethod,
} from "@/lib/coffee/brew";
import { useStopwatch } from "@/lib/coffee/use-stopwatch";
import { NumField } from "./NumField";

const SLUG = "coffee-ratio-calculator";
const PREFS_KEY = "bt_coffee_ratio";

interface Prefs {
  method: BrewMethod;
  coffee: Record<BrewMethod, number>;
  ratio: Record<BrewMethod, number>;
}

const defaultPrefs = (): Prefs => ({
  method: "v60",
  coffee: Object.fromEntries(BREW_METHODS.map((m) => [m, METHODS[m].dose])) as Record<BrewMethod, number>,
  ratio: Object.fromEntries(BREW_METHODS.map((m) => [m, METHODS[m].ratio])) as Record<BrewMethod, number>,
});

export default function CoffeeRatio() {
  const t = useTranslations("Tools.CoffeeRatio");
  const tk = t as unknown as (key: string, values?: Record<string, string | number>) => string;
  const tc = useTranslations("ToolsConfig");
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const loaded = useRef(false);
  const sw = useStopwatch();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        const d = defaultPrefs();
        if (BREW_METHODS.includes(p.method)) d.method = p.method;
        for (const m of BREW_METHODS) {
          if (p.coffee?.[m] > 0) d.coffee[m] = p.coffee[m];
          if (p.ratio?.[m] >= METHODS[m].minRatio && p.ratio?.[m] <= METHODS[m].maxRatio) d.ratio[m] = p.ratio[m];
        }
        setPrefs(d);
      }
    } catch {
      /* storage blocked */
    }
    loaded.current = true;
  }, []);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* storage blocked */
    }
  }, [prefs]);

  const method = prefs.method;
  const spec = METHODS[method];
  const coffee = prefs.coffee[method];
  const ratio = prefs.ratio[method];
  const water = waterFor(coffee, ratio);
  const isEspresso = method === "espresso";
  const steps = useMemo(() => recipe(method, coffee, water), [method, coffee, water]);
  const total = steps[steps.length - 1].at;
  const stepIdx = currentStepIndex(steps, sw.elapsed);
  const done = sw.elapsed >= total && sw.elapsed > 0;

  // Beep when a new step starts (and once at the end).
  const lastBeep = useRef(-1);
  useEffect(() => {
    if (!sw.running) return;
    if (stepIdx > lastBeep.current && stepIdx > 0) {
      playBeep(stepIdx === steps.length - 1 ? 660 : 880, 250);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(150);
    }
    lastBeep.current = stepIdx;
  }, [stepIdx, sw.running, steps.length]);

  const setMethod = (m: BrewMethod) => {
    sw.reset();
    lastBeep.current = -1;
    setPrefs((p) => ({ ...p, method: m }));
  };
  const setCoffee = (v: number) => setPrefs((p) => ({ ...p, coffee: { ...p.coffee, [method]: round1(v) } }));
  const setWater = (v: number) => {
    const c = coffeeFor(v, ratio);
    if (c > 0) setCoffee(c);
  };
  const setRatio = (v: number) => setPrefs((p) => ({ ...p, ratio: { ...p.ratio, [method]: v } }));
  const resetTimer = () => {
    sw.reset();
    lastBeep.current = -1;
  };

  const nextStep = steps[stepIdx + 1];

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="max-w-3xl mx-auto space-y-6">
        <ModePicker
          aria-label={t("method")}
          value={method}
          onChange={setMethod}
          options={BREW_METHODS.map((m) => ({ value: m, label: tk(`methods.${m}`) }))}
          data-testid="brew-method"
        />

        <div className="grid gap-6 md:grid-cols-2">
          <SettingsCard title={t("amounts")}>
            <OptionRow label={t("coffee")} htmlFor="brew-coffee">
              <NumField id="brew-coffee" value={coffee} onCommit={setCoffee} step={0.5} suffix={t("g")} data-testid="brew-coffee" />
            </OptionRow>
            <OptionRow label={isEspresso ? t("yield") : t("water")} htmlFor="brew-water" hint={isEspresso ? t("yieldHint") : t("waterHint")}>
              <NumField id="brew-water" value={water} onCommit={setWater} step={isEspresso ? 1 : 10} suffix={t("g")} data-testid="brew-water" />
            </OptionRow>
            <SliderRow
              label={t("ratio")}
              value={ratio}
              display={`1:${ratio}`}
              min={spec.minRatio}
              max={spec.maxRatio}
              step={isEspresso ? 0.1 : 0.5}
              onChange={(v) => setRatio(Math.round(v * 10) / 10)}
              data-testid="brew-ratio"
            />
            <p className="text-xs text-muted-foreground">{tk(`ratioHint.${method}`)}</p>
          </SettingsCard>

          <SettingsCard title={t("timer")}>
            <div className="text-center space-y-3" data-testid="brew-timer">
              <div className="text-5xl font-semibold tabular-nums" dir="ltr">
                {formatClock(sw.elapsed)}
              </div>
              <div className="text-sm text-muted-foreground" dir="ltr">
                / {formatClock(total)}
              </div>
              <div className="flex justify-center gap-2">
                {sw.running ? (
                  <Button onClick={sw.pause} variant="secondary">
                    <Pause className="h-4 w-4 me-1" /> {t("pause")}
                  </Button>
                ) : (
                  <Button onClick={sw.start} data-testid="brew-start">
                    <Play className="h-4 w-4 me-1" /> {sw.elapsed > 0 ? t("resume") : t("start")}
                  </Button>
                )}
                <Button onClick={resetTimer} variant="outline" disabled={sw.elapsed === 0}>
                  <RotateCcw className="h-4 w-4 me-1" /> {t("reset")}
                </Button>
              </div>
              <p className="text-sm min-h-[3.5rem]" aria-live="polite">
                {done
                  ? t("enjoy")
                  : nextStep && sw.elapsed > 0
                    ? (
                        <>
                          <span className="font-medium" dir="auto">{t("nextIn", { time: formatClock(nextStep.at - sw.elapsed) })}</span>
                          <br />
                          <span className="text-muted-foreground">{tk(`steps.${nextStep.key}`, { water: nextStep.water ?? 0 })}</span>
                        </>
                      )
                    : t("timerHint")}
              </p>
            </div>
          </SettingsCard>
        </div>

        <StatStrip
          items={[
            { label: t("grind"), value: tk(`grinds.${spec.grind}`) },
            { label: t("temperature"), value: `${spec.tempC[0]}–${spec.tempC[1]} °C` },
            { label: t("brewTime"), value: formatClock(total) },
            { label: isEspresso ? t("inCup") : t("inCupApprox"), value: `${beverageFor(method, coffee, water)} ${t("ml")}` },
          ]}
        />

        <SettingsCard title={t("recipe")}>
          <ol className="space-y-2" data-testid="brew-steps">
            {steps.map((s, i) => {
              const active = sw.elapsed > 0 && i === stepIdx && !done;
              const past = sw.elapsed > 0 && (i < stepIdx || done);
              return (
                <li
                  key={i}
                  className={`flex gap-3 rounded-lg px-3 py-2 transition-colors ${
                    active ? "bg-primary/10 ring-1 ring-primary/40" : past ? "opacity-60" : ""
                  }`}
                >
                  <span className="w-12 shrink-0 font-mono text-sm tabular-nums text-muted-foreground" dir="ltr">
                    {formatClock(s.at)}
                  </span>
                  <span className="text-sm">{tk(`steps.${s.key}`, { water: s.water ?? 0 })}</span>
                </li>
              );
            })}
          </ol>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
