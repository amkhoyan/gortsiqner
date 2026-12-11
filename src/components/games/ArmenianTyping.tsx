"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { StatStrip } from "@/components/shared/StatStrip";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { KEY_FOR_CHAR, LAYOUT_ROWS, PHONETIC, armenianFromKey } from "@/lib/games/hy-phonetic";
import {
  buildTarget,
  charMatches,
  loadBest,
  saveBest,
  scoreRun,
  type TypingBest,
  type TypingMode,
} from "@/lib/games/typing-hy";

const SLUG = "armenian-typing-test";
const DURATIONS = ["30", "60", "120"] as const;
type Duration = (typeof DURATIONS)[number];

export default function ArmenianTyping() {
  const t = useTranslations("Tools.ArmenianTyping");
  const tc = useTranslations("ToolsConfig");

  const [mode, setMode] = useState<TypingMode>("text");
  const [duration, setDuration] = useState<Duration>("60");
  const [target, setTarget] = useState("");
  const [typed, setTyped] = useState("");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [finished, setFinished] = useState(false);
  const [keystrokes, setKeystrokes] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [best, setBest] = useState<TypingBest>({});
  const [newBest, setNewBest] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(true);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const caretRef = useRef<HTMLSpanElement>(null);
  const typedRef = useRef("");

  const reset = useCallback((m: TypingMode = mode) => {
    setTarget(buildTarget(m));
    setTyped("");
    typedRef.current = "";
    setStartedAt(null);
    setFinished(false);
    setKeystrokes(0);
    setMistakes(0);
    setNewBest(false);
    setTimeout(() => inputRef.current?.focus(), 0);
  }, [mode]);

  useEffect(() => {
    setBest(loadBest());
    setTarget(buildTarget("text"));
  }, []);

  const limitMs = Number(duration) * 1000;
  const elapsed = startedAt ? Math.min(now - startedAt, limitMs) : 0;
  const remaining = Math.max(0, Math.ceil((limitMs - elapsed) / 1000));

  useEffect(() => {
    if (!startedAt || finished) return;
    const id = window.setInterval(() => setNow(Date.now()), 200);
    return () => window.clearInterval(id);
  }, [startedAt, finished]);

  const result = useMemo(
    () => scoreRun(target, typed, startedAt ? elapsed : 0, keystrokes, mistakes),
    [target, typed, elapsed, startedAt, keystrokes, mistakes],
  );

  // Time up.
  useEffect(() => {
    if (!startedAt || finished || elapsed < limitMs) return;
    setFinished(true);
    const r = scoreRun(target, typed, limitMs, keystrokes, mistakes);
    const prev = best[duration];
    if (r.correct > 0 && (!prev || r.wpm > prev.wpm)) {
      const next = { ...best, [duration]: { wpm: r.wpm, cpm: r.cpm, accuracy: r.accuracy, date: new Date().toISOString().slice(0, 10) } };
      setBest(next);
      saveBest(next);
      setNewBest(true);
    }
  }, [elapsed, limitMs, startedAt, finished, target, typed, keystrokes, mistakes, best, duration]);

  const addChar = useCallback(
    (ch: string) => {
      if (finished || !target) return;
      if (!startedAt) {
        const t0 = Date.now();
        setStartedAt(t0);
        setNow(t0);
      }
      const cur = typedRef.current;
      if (cur.length >= target.length) return;
      setKeystrokes((k) => k + 1);
      if (!charMatches(target[cur.length], ch)) setMistakes((m) => m + 1);
      const next = cur + ch;
      typedRef.current = next;
      setTyped(next);
      if (next.length >= target.length - 1) setTarget((tg) => tg + " " + buildTarget(mode));
    },
    [finished, target, startedAt, mode],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Backspace") {
      e.preventDefault();
      if (!finished) {
        typedRef.current = typedRef.current.slice(0, -1);
        setTyped(typedRef.current);
      }
      return;
    }
    if (e.key === "Tab" || e.key === "Escape") {
      e.preventDefault();
      reset();
      return;
    }
    if (e.key.length !== 1) return; // Mobile "Unidentified" goes through onInput.
    e.preventDefault();
    const ch = e.key === " " ? " " : armenianFromKey(e.nativeEvent);
    if (ch) addChar(ch);
  };

  // Phone keyboards don't send usable keydowns: take the inserted text instead.
  const onInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget;
    const v = el.value;
    el.value = "";
    for (const ch of v) addChar(ch);
  };

  useEffect(() => {
    caretRef.current?.scrollIntoView({ block: "nearest" });
  }, [typed.length]);

  const nextChar = target[typed.length] ?? "";
  const nextKey = KEY_FOR_CHAR[nextChar] ?? (nextChar === " " ? ["Space", false] : undefined);

  const chars = useMemo(() => Array.from(target), [target]);

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="max-w-3xl mx-auto space-y-5" data-testid="armenian-typing">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="flex flex-wrap gap-3">
            <ModePicker
              aria-label={t("mode")}
              options={[
                { value: "text" as TypingMode, label: t("modeText") },
                { value: "words" as TypingMode, label: t("modeWords") },
              ]}
              value={mode}
              onChange={(m) => {
                setMode(m);
                reset(m);
              }}
            />
            <ModePicker
              aria-label={t("duration")}
              options={DURATIONS.map((d) => ({ value: d, label: t("seconds", { n: d }) }))}
              value={duration}
              onChange={(d) => {
                setDuration(d);
                reset();
              }}
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => reset()}>
            <RotateCcw className="w-4 h-4 me-1" />
            {t("restart")}
          </Button>
        </div>

        <StatStrip
          items={[
            { label: t("timeLeft"), value: `${remaining}` },
            { label: t("wpm"), value: result.wpm },
            { label: t("cpm"), value: result.cpm },
            { label: t("accuracy"), value: `${result.accuracy}%` },
          ]}
        />

        <div
          className="relative rounded-xl border bg-card p-5 cursor-text"
          onClick={() => inputRef.current?.focus()}
        >
          <div
            className="text-xl leading-relaxed max-h-[9.5rem] overflow-hidden break-words font-[450]"
            lang="hy"
            data-testid="typing-text"
          >
            {chars.map((c, i) => {
              let cls = "text-muted-foreground";
              if (i < typed.length) {
                cls = charMatches(c, typed[i]) ? "text-foreground" : "text-red-600 bg-red-500/15 rounded-sm";
              }
              const isCaret = i === typed.length;
              return (
                <span
                  key={i}
                  ref={isCaret ? caretRef : undefined}
                  className={`${cls} ${isCaret && !finished ? "border-s-2 border-primary animate-pulse" : ""}`}
                >
                  {c}
                </span>
              );
            })}
          </div>
          <textarea
            ref={inputRef}
            aria-label={t("inputLabel")}
            className="absolute inset-0 opacity-0 resize-none cursor-text"
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            lang="hy"
            onKeyDown={onKeyDown}
            onInput={onInput}
            data-testid="typing-input"
          />
          {!startedAt && !finished && (
            <p className="mt-3 text-sm text-muted-foreground">{t("startHint")}</p>
          )}
        </div>

        {finished && (
          <div className="rounded-xl border p-5 text-center space-y-2" data-testid="typing-result">
            <p className="text-lg font-semibold">
              {t("resultLine", { wpm: result.wpm, cpm: result.cpm, accuracy: result.accuracy })}
            </p>
            {newBest && (
              <p className="text-sm text-amber-600 inline-flex items-center gap-1">
                <Trophy className="w-4 h-4" />
                {t("newBest")}
              </p>
            )}
            <div>
              <Button onClick={() => reset()}>{t("tryAgain")}</Button>
            </div>
          </div>
        )}

        <SettingsCard
          title={t("keyboardTitle")}
          action={
            <Button variant="ghost" size="sm" onClick={() => setShowKeyboard((v) => !v)}>
              {showKeyboard ? t("hide") : t("show")}
            </Button>
          }
          description={t("keyboardHint")}
        >
          {showKeyboard && (
            <div className="space-y-1 overflow-x-auto" dir="ltr">
              {LAYOUT_ROWS.map((row, r) => (
                <div key={r} className="flex gap-1" style={{ paddingInlineStart: `${r * 0.9}rem` }}>
                  {row.map((code) => {
                    const [lo, up] = PHONETIC[code];
                    const active = nextKey?.[0] === code;
                    const latin = code.startsWith("Key") ? code.slice(3) : code.startsWith("Digit") ? code.slice(5) : "";
                    return (
                      <div
                        key={code}
                        className={`relative w-10 h-11 shrink-0 rounded-md border flex items-center justify-center text-lg ${
                          active ? "bg-primary text-primary-foreground border-primary" : "bg-muted/40"
                        }`}
                      >
                        <span>{lo}</span>
                        {up !== lo && up.toLocaleLowerCase("hy") !== lo && (
                          <span className="absolute top-0.5 end-1 text-[10px] opacity-70">{up}</span>
                        )}
                        {latin && <span className="absolute bottom-0.5 start-1 text-[9px] opacity-50">{latin}</span>}
                      </div>
                    );
                  })}
                </div>
              ))}
              <div className="flex gap-1 items-center">
                <div
                  className={`h-9 w-28 rounded-md border text-xs flex items-center justify-center ${nextKey?.[1] ? "bg-primary text-primary-foreground" : "bg-muted/40"}`}
                >
                  Shift
                </div>
                <div
                  className={`h-9 flex-1 max-w-sm rounded-md border ${nextKey?.[0] === "Space" ? "bg-primary" : "bg-muted/40"}`}
                />
              </div>
            </div>
          )}
        </SettingsCard>

        <SettingsCard title={t("bestTitle")}>
          <div className="grid grid-cols-3 gap-2 text-sm">
            {DURATIONS.map((d) => {
              const b = best[d];
              return (
                <div key={d} className="rounded-lg border p-3">
                  <div className="text-xs text-muted-foreground">{t("seconds", { n: d })}</div>
                  <div className="font-semibold tabular-nums">{b ? `${b.wpm} ${t("wpm")}` : "–"}</div>
                  {b && <div className="text-xs text-muted-foreground tabular-nums">{b.accuracy}% · {b.date}</div>}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">{t("wpmNote")}</p>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
