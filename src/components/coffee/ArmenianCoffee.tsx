"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Flame, Minus, Plus, RotateCcw, Waves, Coffee } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { StatStrip } from "@/components/shared/StatStrip";
import { ModePicker } from "@/components/shared/ModePicker";
import { playBeep } from "@/lib/time-format";
import { formatClock } from "@/lib/coffee/brew";
import {
  CUP_ML,
  DEFAULT_RISES,
  MAX_CUPS,
  SETTLE_SECONDS,
  firstRiseWindow,
  surjAmounts,
  type CupSize,
  type Strength,
  type Sweetness,
} from "@/lib/coffee/surj";
import { useStopwatch } from "@/lib/coffee/use-stopwatch";

const SLUG = "armenian-coffee";
const PREFS_KEY = "bt_coffee_surj";

type Phase = "idle" | "heating" | "pour" | "settle" | "ready";

interface Prefs {
  cups: number;
  size: CupSize;
  strength: Strength;
  sweetness: Sweetness;
  rises: 2 | 3;
}

const DEFAULT_PREFS: Prefs = { cups: 2, size: "standard", strength: "regular", sweetness: "medium", rises: DEFAULT_RISES };

const fmtNum = (n: number) => String(n).replace(".", ",");

export default function ArmenianCoffee() {
  const t = useTranslations("Tools.ArmenianCoffee");
  const tk = t as unknown as (key: string, values?: Record<string, string | number>) => string;
  const tc = useTranslations("ToolsConfig");
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const loaded = useRef(false);
  const sw = useStopwatch();
  const [phase, setPhase] = useState<Phase>("idle");
  const [rises, setRises] = useState<number[]>([]);
  const [settleLeft, setSettleLeft] = useState(SETTLE_SECONDS);

  useEffect(() => {
    try {
      const p = JSON.parse(localStorage.getItem(PREFS_KEY) || "null");
      if (p && typeof p === "object") setPrefs({ ...DEFAULT_PREFS, ...p });
    } catch {
      /* ignore */
    }
    loaded.current = true;
  }, []);
  useEffect(() => {
    if (!loaded.current) return;
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      /* ignore */
    }
  }, [prefs]);

  const set = <K extends keyof Prefs>(k: K, v: Prefs[K]) => setPrefs((p) => ({ ...p, [k]: v }));
  const a = surjAmounts(prefs.cups, prefs.size, prefs.strength, prefs.sweetness);
  const [winLo, winHi] = firstRiseWindow(a.waterMl);

  // Settle countdown after pouring.
  useEffect(() => {
    if (phase !== "settle") return;
    const end = Date.now() + SETTLE_SECONDS * 1000;
    const id = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setSettleLeft(left);
      if (left === 0) {
        window.clearInterval(id);
        setPhase("ready");
        playBeep(660, 300);
      }
    }, 250);
    return () => window.clearInterval(id);
  }, [phase]);

  // Nudge once when the first-rise window opens.
  const nudged = useRef(false);
  useEffect(() => {
    if (phase === "heating" && rises.length === 0 && !nudged.current && sw.elapsed >= winLo) {
      nudged.current = true;
      playBeep(880, 200);
    }
  }, [phase, rises.length, sw.elapsed, winLo]);

  const startHeating = () => {
    setRises([]);
    nudged.current = false;
    sw.reset();
    sw.start();
    setPhase("heating");
  };
  const foamRose = () => {
    const next = [...rises, sw.elapsed];
    setRises(next);
    playBeep(990, 150);
    if (next.length >= prefs.rises) {
      sw.pause();
      setPhase("pour");
    }
  };
  const poured = () => {
    setSettleLeft(SETTLE_SECONDS);
    setPhase("settle");
  };
  const resetAll = () => {
    sw.reset();
    setRises([]);
    setPhase("idle");
    setSettleLeft(SETTLE_SECONDS);
  };

  const sinceLastRise = rises.length ? sw.elapsed - rises[rises.length - 1] : 0;

  let status: string;
  if (phase === "idle") status = t("timerIdle");
  else if (phase === "heating" && rises.length === 0)
    status = sw.elapsed < winLo ? t("waitFirst", { from: formatClock(winLo), to: formatClock(winHi) }) : t("watchNow");
  else if (phase === "heating") status = sinceLastRise < 10 ? t("liftOff") : t("backOnHeat", { n: rises.length + 1 });
  else if (phase === "pour") status = t("pourNow");
  else if (phase === "settle") status = t("settling", { s: settleLeft });
  else status = t("ready");

  const stepKeys = [
    "water",
    ...(prefs.sweetness !== "none" ? ["sugar"] : []),
    "coffee",
    "heat",
    "rise1",
    ...(prefs.rises === 3 ? ["rise2", "rise3"] : ["rise2"]),
    "pour",
    "settle",
  ];

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="grid gap-6 md:grid-cols-2">
          <SettingsCard title={t("yourCoffee")}>
            <OptionRow label={t("cups")}>
              <div className="flex items-center gap-3">
                <Button variant="outline" size="icon" aria-label={t("fewerCups")} onClick={() => set("cups", Math.max(1, prefs.cups - 1))} disabled={prefs.cups <= 1}>
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="w-8 text-center text-2xl font-semibold tabular-nums" data-testid="surj-cups">{prefs.cups}</span>
                <Button variant="outline" size="icon" aria-label={t("moreCups")} onClick={() => set("cups", Math.min(MAX_CUPS, prefs.cups + 1))} disabled={prefs.cups >= MAX_CUPS}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </OptionRow>
            <OptionRow label={t("cupSize")}>
              <ModePicker
                aria-label={t("cupSize")}
                value={prefs.size}
                onChange={(v) => set("size", v)}
                options={(Object.keys(CUP_ML) as CupSize[]).map((k) => ({ value: k, label: tk(`sizes.${k}`, { ml: CUP_ML[k] }) }))}
              />
            </OptionRow>
            <OptionRow label={t("strength")}>
              <ModePicker
                aria-label={t("strength")}
                value={prefs.strength}
                onChange={(v) => set("strength", v)}
                options={(["mild", "regular", "strong"] as Strength[]).map((k) => ({ value: k, label: tk(`strengths.${k}`) }))}
              />
            </OptionRow>
            <OptionRow label={t("sugar")}>
              <ModePicker
                aria-label={t("sugar")}
                value={prefs.sweetness}
                onChange={(v) => set("sweetness", v)}
                options={(["none", "little", "medium", "sweet"] as Sweetness[]).map((k) => ({ value: k, label: tk(`sweetness.${k}`) }))}
              />
            </OptionRow>
            <OptionRow label={t("rises")} hint={t("risesHint")}>
              <ModePicker
                aria-label={t("rises")}
                value={String(prefs.rises)}
                onChange={(v) => set("rises", v === "3" ? 3 : 2)}
                options={[
                  { value: "2", label: "2" },
                  { value: "3", label: "3" },
                ]}
              />
            </OptionRow>
          </SettingsCard>

          <SettingsCard title={t("foamTimer")}>
            <div className="text-center space-y-3" data-testid="surj-timer">
              <div className="text-5xl font-semibold tabular-nums" dir="ltr">
                {phase === "settle" ? formatClock(settleLeft) : formatClock(sw.elapsed)}
              </div>
              <div className="flex justify-center gap-2" aria-hidden>
                {Array.from({ length: prefs.rises }, (_, i) => (
                  <span
                    key={i}
                    className={`h-3 w-3 rounded-full ${i < rises.length ? "bg-[var(--bt-cat-coffee-fg)]" : "bg-muted"}`}
                  />
                ))}
              </div>
              <p className="text-sm min-h-[3rem]" aria-live="polite" data-testid="surj-status">
                {status}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                {phase === "idle" && (
                  <Button onClick={startHeating} data-testid="surj-start">
                    <Flame className="h-4 w-4 me-1" /> {t("putOnHeat")}
                  </Button>
                )}
                {phase === "heating" && (
                  <Button onClick={foamRose} data-testid="surj-rise">
                    <Waves className="h-4 w-4 me-1" /> {t("foamRising", { n: rises.length + 1 })}
                  </Button>
                )}
                {phase === "pour" && (
                  <Button onClick={poured} data-testid="surj-poured">
                    <Coffee className="h-4 w-4 me-1" /> {t("poured")}
                  </Button>
                )}
                {phase !== "idle" && (
                  <Button variant="outline" onClick={resetAll}>
                    <RotateCcw className="h-4 w-4 me-1" /> {t("startOver")}
                  </Button>
                )}
              </div>
              {rises.length > 0 && (
                <ul className="text-xs text-muted-foreground space-y-0.5">
                  {rises.map((r, i) => (
                    <li key={i}>{t("riseAt", { n: i + 1, time: formatClock(r) })}</li>
                  ))}
                </ul>
              )}
            </div>
          </SettingsCard>
        </div>

        <StatStrip
          data-testid="surj-amounts"
          items={[
            { label: t("coldWater"), value: `${a.waterMl} ${t("ml")}`, sub: t("waterSub", { cups: prefs.cups }) },
            { label: t("groundCoffee"), value: `${fmtNum(a.coffeeG)} ${t("g")}`, sub: t("heapedTsp", { n: fmtNum(a.coffeeTsp) }) },
            { label: t("sugarLabel"), value: a.sugarTsp ? t("tsp", { n: fmtNum(a.sugarTsp) }) : t("noSugar") },
            { label: t("jazzve"), value: `${a.minJazzveMl}+ ${t("ml")}`, sub: t("jazzveSub") },
          ]}
        />

        <SettingsCard title={t("howTo")}>
          <ol className="space-y-2 list-decimal ps-5">
            {stepKeys.map((k) => (
              <li key={k} className="text-sm ps-1">
                {tk(`steps.${k}`)}
              </li>
            ))}
          </ol>
        </SettingsCard>

        <SettingsCard title={t("tipsTitle")}>
          <ul className="space-y-2 list-disc ps-5 text-sm">
            {["grind", "sand", "noBoil", "water", "cardamom"].map((k) => (
              <li key={k}>{tk(`tips.${k}`)}</li>
            ))}
          </ul>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
