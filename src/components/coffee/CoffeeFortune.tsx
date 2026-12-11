"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Copy, RotateCcw, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { TOPICS, newSeed, readCup, type Reading, type Topic } from "@/lib/coffee/fortune";

const SLUG = "coffee-fortune";
const COOL_SECONDS = 5;

function Cup({ reading, active, onPick }: { reading: Reading | null; active: number; onPick: (i: number) => void }) {
  return (
    <svg viewBox="0 0 100 100" className="w-full max-w-[320px] mx-auto h-auto drop-shadow-md" data-testid="fortune-cup">
      <defs>
        <radialGradient id="cupInside" cx="50%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#fdf8f0" />
          <stop offset="85%" stopColor="#efe4d2" />
          <stop offset="100%" stopColor="#d9c7aa" />
        </radialGradient>
      </defs>
      <circle cx={50} cy={50} r={49} fill="#fff" stroke="#d8cbb5" strokeWidth={0.8} />
      <circle cx={50} cy={50} r={45} fill="url(#cupInside)" />
      {reading &&
        reading.blobs.map((b, i) => <circle key={i} cx={b.x} cy={b.y} r={b.r} fill="#3b2412" opacity={b.o} />)}
      {reading &&
        reading.symbols.map((s, i) => (
          <g
            key={s.id}
            role="button"
            tabIndex={0}
            onClick={() => onPick(i)}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onPick(i)}
            className="cursor-pointer focus:outline-none"
          >
            <circle cx={s.x} cy={s.y} r={8} fill={active === i ? "rgba(224,160,48,0.35)" : "transparent"} />
            <text
              x={s.x}
              y={s.y}
              fontSize={11}
              textAnchor="middle"
              dominantBaseline="central"
              transform={`rotate(${s.rot} ${s.x} ${s.y})`}
              style={{ filter: "grayscale(1) sepia(1) brightness(0.32) contrast(1.4)", opacity: 0.9 }}
            >
              {s.emoji}
            </text>
          </g>
        ))}
      {!reading && (
        <text x={50} y={52} textAnchor="middle" dominantBaseline="central" fontSize={18}>
          ☕
        </text>
      )}
    </svg>
  );
}

export default function CoffeeFortune() {
  const t = useTranslations("Tools.CoffeeFortune");
  const tk = t as unknown as (key: string, values?: Record<string, string | number>) => string;
  const tc = useTranslations("ToolsConfig");
  const [name, setName] = useState("");
  const [topic, setTopic] = useState<Topic>("general");
  const [phase, setPhase] = useState<"idle" | "cooling" | "read">("idle");
  const [left, setLeft] = useState(COOL_SECONDS);
  const [reading, setReading] = useState<Reading | null>(null);
  const [active, setActive] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearInterval(timer.current);
  }, []);

  const flip = () => {
    setReading(null);
    setPhase("cooling");
    setLeft(COOL_SECONDS);
    const end = Date.now() + COOL_SECONDS * 1000;
    const seed = newSeed(name, topic);
    timer.current = window.setInterval(() => {
      const l = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setLeft(l);
      if (l === 0) {
        if (timer.current) window.clearInterval(timer.current);
        setReading(readCup(seed));
        setActive(0);
        setPhase("read");
      }
    }, 200);
  };

  const who = name.trim();
  const lines: string[] = reading
    ? [
        who ? t("introNamed", { name: who }) : t("intro"),
        tk(`moods.${reading.mood}`),
        ...reading.symbols.map((s) =>
          tk("symbolLine", { place: tk(`places.${s.place}`), symbol: tk(`symbols.${s.id}.name`), meaning: tk(`symbols.${s.id}.meaning`) }),
        ),
        tk(`topicLines.${topic}`),
        tk(`wish.${reading.wish}`),
        t("lucky", { number: reading.luckyNumber, day: tk(`weekdays.${reading.luckyDay}`) }),
      ]
    : [];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(`☕ ${tc(`tools.${SLUG}.name`)}\n\n${lines.join("\n\n")}`);
      toast.success(t("copied"));
    } catch {
      toast.error(t("copyFailed"));
    }
  };

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="grid gap-6 md:grid-cols-2 items-start">
          <SettingsCard title={t("before")}>
            <OptionRow label={t("name")} htmlFor="cf-name" hint={t("nameHint")}>
              <Input id="cf-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder={t("namePlaceholder")} />
            </OptionRow>
            <OptionRow label={t("topic")}>
              <div className="flex flex-wrap gap-2" role="group" aria-label={t("topic")}>
                {TOPICS.map((k) => (
                  <Button key={k} type="button" size="sm" variant={topic === k ? "default" : "outline"} aria-pressed={topic === k} onClick={() => setTopic(k)}>
                    {tk(`topics.${k}`)}
                  </Button>
                ))}
              </div>
            </OptionRow>
            <p className="text-sm text-muted-foreground">{t("howItWorks")}</p>
            <Button onClick={flip} disabled={phase === "cooling"} className="w-full" data-testid="fortune-flip">
              {phase === "read" ? <RotateCcw className="h-4 w-4 me-1" /> : <Sparkles className="h-4 w-4 me-1" />}
              {phase === "read" ? t("again") : t("flip")}
            </Button>
          </SettingsCard>

          <div className="space-y-3 text-center">
            <div
              className="transition-transform duration-700"
              style={{ transform: phase === "cooling" ? "rotate(180deg) scale(0.92)" : "none" }}
            >
              <Cup reading={phase === "read" ? reading : null} active={active} onPick={setActive} />
            </div>
            <p className="text-sm min-h-[1.5rem]" aria-live="polite">
              {phase === "cooling" ? t("cooling", { s: left }) : phase === "read" ? t("tapSymbol") : t("idle")}
            </p>
            {phase === "read" && reading && (
              <div className="rounded-lg bg-muted px-3 py-2 text-sm" data-testid="fortune-symbol">
                <span className="text-lg me-1">{reading.symbols[active].emoji}</span>
                <b>{tk(`symbols.${reading.symbols[active].id}.name`)}</b> · {tk(`symbols.${reading.symbols[active].id}.meaning`)}
              </div>
            )}
          </div>
        </div>

        {phase === "read" && reading && (
          <SettingsCard
            title={t("yourReading")}
            action={
              <Button variant="ghost" size="sm" onClick={copy}>
                <Copy className="h-4 w-4 me-1" /> {t("copy")}
              </Button>
            }
          >
            <div className="space-y-3 text-[15px] leading-relaxed" data-testid="fortune-reading">
              {lines.map((l, i) => (
                <p key={i}>{l}</p>
              ))}
            </div>
          </SettingsCard>
        )}

        <p className="text-xs text-muted-foreground text-center">{t("disclaimer")}</p>
      </div>
    </ToolShell>
  );
}
