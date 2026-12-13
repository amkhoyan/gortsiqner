"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Dices, Minus, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { StatStrip } from "@/components/shared/StatStrip";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { SpinWheel } from "@/components/shared/SpinWheel";
import { DieFace } from "@/components/games/DieFace";
import {
  SIDES,
  addFlip,
  flip,
  loadData,
  makeRecord,
  notation,
  parseOptions,
  randInt,
  roll,
  saveData,
  streak,
  type CoinSide,
  type DiceKitData,
  type RollRecord,
} from "@/lib/games/dice";

const SLUG = "dice-coin-wheel";
type Tab = "dice" | "coin" | "wheel";
const PRESETS = ["yesNo", "food", "whoPays", "weekend"] as const;

function Stepper({ value, min, max, onChange, label }: { value: number; min: number; max: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={label}>
      <Button variant="outline" size="icon" className="w-8 h-8" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label="-">
        <Minus className="w-3.5 h-3.5" />
      </Button>
      <span className="w-10 text-center tabular-nums font-semibold" dir="ltr">
        {value > 0 && min < 0 ? `+${value}` : value}
      </span>
      <Button variant="outline" size="icon" className="w-8 h-8" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="+">
        <Plus className="w-3.5 h-3.5" />
      </Button>
    </div>
  );
}

export default function DiceKit() {
  const t = useTranslations("Tools.DiceKit");
  const tc = useTranslations("ToolsConfig");

  const [tab, setTab] = useState<Tab>("dice");
  const [data, setData] = useState<DiceKitData>({ wheelText: null, history: [], coin: { heads: 0, tails: 0, last: [] } });
  const [count, setCount] = useState(2);
  const [sides, setSides] = useState("6");
  const [modifier, setModifier] = useState(0);
  const [last, setLast] = useState<RollRecord | null>(null);
  const [rollKey, setRollKey] = useState(0);
  const [coin, setCoin] = useState<CoinSide | null>(null);
  const [coinSpin, setCoinSpin] = useState(0);
  const [coinBusy, setCoinBusy] = useState(false);
  const [wheelResult, setWheelResult] = useState<string | null>(null);

  useEffect(() => setData(loadData()), []);

  const update = useCallback((fn: (d: DiceKitData) => DiceKitData) => {
    setData((d) => {
      const n = fn(d);
      saveData(n);
      return n;
    });
  }, []);

  const doRoll = () => {
    const s = Number(sides);
    const rec = makeRecord(roll(count, s), s, modifier);
    setLast(rec);
    setRollKey((k) => k + 1);
    update((d) => ({ ...d, history: [rec, ...d.history].slice(0, 20) }));
  };

  const doFlip = () => {
    if (coinBusy) return;
    const side = flip();
    setCoinBusy(true);
    // Spin a whole number of half turns so the right face ends up on top.
    setCoinSpin((r) => {
      const base = r + 1800;
      const wantOdd = side === "tails";
      const half = Math.round(base / 180);
      return (half % 2 === 1) === wantOdd ? half * 180 : (half + 1) * 180;
    });
    window.setTimeout(() => {
      setCoin(side);
      setCoinBusy(false);
      update((d) => ({ ...d, coin: addFlip(d.coin, side) }));
    }, 1000);
  };

  const wheelText = data.wheelText ?? t("presetItems.yesNo");
  const options = parseOptions(wheelText);

  const sideLabel = (s: CoinSide) => (s === "heads" ? t("heads") : t("tails"));

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="max-w-xl mx-auto space-y-5" data-testid="dice-kit">
        <ModePicker
          aria-label={t("mode")}
          options={[
            { value: "dice" as Tab, label: t("tabDice") },
            { value: "coin" as Tab, label: t("tabCoin") },
            { value: "wheel" as Tab, label: t("tabWheel") },
          ]}
          value={tab}
          onChange={setTab}
        />

        {tab === "dice" && (
          <>
            <div className="rounded-2xl border bg-card p-5 space-y-4">
              <div className="flex flex-wrap gap-4 items-end">
                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">{t("count")}</div>
                  <Stepper value={count} min={1} max={10} onChange={setCount} label={t("count")} />
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">{t("sides")}</div>
                  <ModePicker
                    aria-label={t("sides")}
                    options={SIDES.map((s) => ({ value: String(s), label: `d${s}` }))}
                    value={sides}
                    onChange={setSides}
                  />
                </div>
                <div className="space-y-1">
                  <div className="text-xs text-muted-foreground">{t("modifier")}</div>
                  <Stepper value={modifier} min={-20} max={20} onChange={setModifier} label={t("modifier")} />
                </div>
              </div>
              <div className="min-h-28 flex flex-wrap items-center justify-center gap-3" aria-live="polite" data-testid="dice-result">
                {last ? (
                  last.dice.map((v, i) =>
                    last.sides === 6 ? (
                      <DieFace key={`${rollKey}-${i}`} value={v} size={64} rolling />
                    ) : (
                      <div
                        key={`${rollKey}-${i}`}
                        className="w-16 h-16 rounded-xl bg-primary text-primary-foreground flex flex-col items-center justify-center animate-in zoom-in-50 duration-300"
                      >
                        <span className="text-2xl font-bold tabular-nums leading-none">{v}</span>
                        <span className="text-[10px] opacity-70">d{last.sides}</span>
                      </div>
                    ),
                  )
                ) : (
                  <span className="text-muted-foreground text-sm">{t("rollHint")}</span>
                )}
              </div>
              {last && (
                <p className="text-center text-lg">
                  {t("total")}: <b className="tabular-nums text-2xl">{last.total}</b>
                  {last.dice.length === 2 && last.sides === 6 && last.dice[0] === last.dice[1] && (
                    <span className="ms-2 text-sm text-amber-600">{t("doubles")}</span>
                  )}
                </p>
              )}
              <Button size="lg" className="w-full" onClick={doRoll} data-testid="dice-roll">
                <Dices className="w-5 h-5 me-1" />
                {t("roll", { n: notation(count, Number(sides), modifier) })}
              </Button>
            </div>
            {data.history.length > 0 && (
              <SettingsCard
                title={t("history")}
                action={
                  <Button variant="ghost" size="sm" onClick={() => update((d) => ({ ...d, history: [] }))}>
                    {t("clear")}
                  </Button>
                }
              >
                <ul className="text-sm space-y-1">
                  {data.history.map((h, i) => (
                    <li key={i} className="flex justify-between gap-2 tabular-nums" dir="ltr">
                      <span className="text-muted-foreground">{notation(h.dice.length, h.sides, h.modifier)}</span>
                      <span className="truncate">{h.dice.join(" + ")}{h.modifier ? ` ${h.modifier > 0 ? "+" : "−"} ${Math.abs(h.modifier)}` : ""}</span>
                      <b>{h.total}</b>
                    </li>
                  ))}
                </ul>
              </SettingsCard>
            )}
          </>
        )}

        {tab === "coin" && (
          <div className="rounded-2xl border bg-card p-5 space-y-5 text-center">
            <button
              type="button"
              onClick={doFlip}
              className="mx-auto block w-40 h-40 [perspective:800px]"
              aria-label={t("flip")}
              data-testid="coin"
            >
              <div
                className="relative w-full h-full [transform-style:preserve-3d] transition-transform duration-1000 ease-out"
                style={{ transform: `rotateY(${coinSpin}deg)` }}
              >
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-amber-300 to-amber-600 border-4 border-amber-700/40 flex items-center justify-center text-amber-950 font-bold text-lg [backface-visibility:hidden] shadow-md">
                  {t("heads")}
                </div>
                <div className="absolute inset-0 rounded-full bg-gradient-to-br from-zinc-200 to-zinc-500 border-4 border-zinc-600/40 flex items-center justify-center text-zinc-900 font-bold text-lg [backface-visibility:hidden] [transform:rotateY(180deg)] shadow-md">
                  {t("tails")}
                </div>
              </div>
            </button>
            <p className="text-xl font-semibold min-h-7" aria-live="polite">
              {coin && !coinBusy ? sideLabel(coin) : coinBusy ? "…" : ""}
            </p>
            <Button size="lg" onClick={doFlip} disabled={coinBusy} data-testid="coin-flip">
              {t("flip")}
            </Button>
            <StatStrip
              items={[
                { label: t("heads"), value: data.coin.heads },
                { label: t("tails"), value: data.coin.tails },
                { label: t("streak"), value: data.coin.last.length ? `${streak(data.coin.last)} × ${sideLabel(data.coin.last[0])}` : "–" },
              ]}
            />
            {data.coin.heads + data.coin.tails > 0 && (
              <Button variant="ghost" size="sm" onClick={() => update((d) => ({ ...d, coin: { heads: 0, tails: 0, last: [] } }))}>
                <RotateCcw className="w-4 h-4 me-1" />
                {t("resetStats")}
              </Button>
            )}
          </div>
        )}

        {tab === "wheel" && (
          <>
            <div className="rounded-2xl border bg-card p-5 flex flex-col items-center gap-3">
              {options.length >= 2 ? (
                <SpinWheel
                  labels={options}
                  onResult={(i) => setWheelResult(options[i])}
                  onSpinStart={() => setWheelResult(null)}
                  rng={() => randInt(1_000_000) / 1_000_000}
                  spinLabel={t("spin")}
                  size={300}
                />
              ) : (
                <p className="text-sm text-muted-foreground py-10">{t("needTwo")}</p>
              )}
              <p className="text-2xl font-bold min-h-8 text-center" aria-live="polite" data-testid="wheel-result">
                {wheelResult}
              </p>
            </div>
            <SettingsCard title={t("options")} description={t("optionsHint")}>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <Button
                    key={p}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setWheelResult(null);
                      update((d) => ({ ...d, wheelText: t(`presetItems.${p}`) }));
                    }}
                  >
                    {t(`presets.${p}`)}
                  </Button>
                ))}
              </div>
              <Textarea
                rows={6}
                value={wheelText}
                aria-label={t("options")}
                onChange={(e) => update((d) => ({ ...d, wheelText: e.target.value }))}
              />
            </SettingsCard>
          </>
        )}
      </div>
    </ToolShell>
  );
}
