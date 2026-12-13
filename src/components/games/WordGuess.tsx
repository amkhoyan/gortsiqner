"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Delete, RotateCcw, Share2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { StatStrip } from "@/components/shared/StatStrip";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { copyText } from "@/lib/clipboard";
import { assetPath } from "@/lib/build-target";
import { armenianFromKey } from "@/lib/games/hy-phonetic";
import {
  KEY_ROWS,
  MAX_GUESSES,
  WORD_LENGTH,
  answerFor,
  emptyStats,
  keyboardMarks,
  letters,
  loadData,
  parseWordList,
  puzzleNumber,
  randomAnswer,
  recordResult,
  saveData,
  scoreGuess,
  shareText,
  type Mark,
  type WordGuessData,
} from "@/lib/games/word-guess";

const SLUG = "armenian-word-guess";

type Mode = "daily" | "practice";

const TILE: Record<Mark | "empty" | "typed", string> = {
  correct: "bg-green-600 border-green-600 text-white",
  present: "bg-amber-500 border-amber-500 text-white",
  absent: "bg-zinc-500 border-zinc-500 text-white dark:bg-zinc-700 dark:border-zinc-700",
  typed: "border-foreground/50",
  empty: "border-border",
};

const KEY: Record<Mark | "none", string> = {
  correct: "bg-green-600 text-white",
  present: "bg-amber-500 text-white",
  absent: "bg-zinc-400 text-white dark:bg-zinc-700",
  none: "bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 dark:hover:bg-zinc-700",
};

export default function WordGuess() {
  const t = useTranslations("Tools.WordGuess");
  const tc = useTranslations("ToolsConfig");

  const [mode, setMode] = useState<Mode>("daily");
  const [data, setData] = useState<WordGuessData>({ stats: emptyStats(), daily: null });
  const [loaded, setLoaded] = useState(false);
  const [puzzle, setPuzzle] = useState(0);
  const [answer, setAnswer] = useState("");
  const [guesses, setGuesses] = useState<string[]>([]);
  const [current, setCurrent] = useState<string[]>([]);
  const [words, setWords] = useState<Set<string> | null>(null);
  const [shake, setShake] = useState(false);

  const won = guesses.length > 0 && guesses[guesses.length - 1] === answer;
  const done = won || guesses.length >= MAX_GUESSES;

  // Load saved state + today's puzzle on the client only (no hydration drift).
  useEffect(() => {
    const d = loadData();
    const p = puzzleNumber();
    setPuzzle(p);
    setAnswer(answerFor(p));
    if (d.daily && d.daily.puzzle === p) setGuesses(d.daily.guesses);
    setData(d);
    setLoaded(true);
  }, []);

  useEffect(() => {
    let alive = true;
    fetch(assetPath("/games/hy-words-5.txt"))
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status)))))
      .then((txt) => alive && setWords(parseWordList(txt)))
      .catch(() => alive && setWords(new Set()));
    return () => {
      alive = false;
    };
  }, []);

  const persist = useCallback((d: WordGuessData) => {
    setData(d);
    saveData(d);
  }, []);

  const switchMode = (m: Mode) => {
    setMode(m);
    setCurrent([]);
    if (m === "daily") {
      setAnswer(answerFor(puzzle));
      setGuesses(data.daily && data.daily.puzzle === puzzle ? data.daily.guesses : []);
    } else {
      setAnswer(randomAnswer(Math.random, answerFor(puzzle)));
      setGuesses([]);
    }
  };

  const newPractice = () => {
    setAnswer((a) => randomAnswer(Math.random, a));
    setGuesses([]);
    setCurrent([]);
  };

  const flash = (msg: string) => {
    toast(msg);
    setShake(true);
    window.setTimeout(() => setShake(false), 450);
  };

  const submit = useCallback(() => {
    if (done || !answer) return;
    if (current.length < WORD_LENGTH) {
      flash(t("tooShort"));
      return;
    }
    const word = current.join("");
    // An empty set means the list failed to load: accept any word then.
    if (words && words.size > 0 && !words.has(word)) {
      flash(t("notInList"));
      return;
    }
    const next = [...guesses, word];
    setGuesses(next);
    setCurrent([]);
    const isWin = word === answer;
    const isOver = isWin || next.length >= MAX_GUESSES;
    if (mode === "daily") {
      const daily = { puzzle, guesses: next, done: isOver, won: isWin };
      const stats = isOver ? recordResult(data.stats, puzzle, isWin, next.length) : data.stats;
      persist({ stats, daily });
    }
    if (isWin) toast.success(t(`praise${Math.min(next.length, 6)}` as "praise1"));
    else if (isOver) toast(t("answerWas", { word: answer.toLocaleUpperCase("hy") }));
     
  }, [current, guesses, answer, done, words, mode, puzzle, data, persist, t]);

  const typeLetter = useCallback(
    (ch: string) => {
      if (done) return;
      setCurrent((cur) => {
        // ո then ւ makes the single letter ու.
        if (ch === "ւ") {
          if (cur[cur.length - 1] === "ո") return [...cur.slice(0, -1), "ու"];
          return cur;
        }
        if (cur.length >= WORD_LENGTH) return cur;
        return [...cur, ch];
      });
    },
    [done],
  );

  const backspace = useCallback(() => setCurrent((c) => c.slice(0, -1)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      if (e.key === "Enter") {
        e.preventDefault();
        submit();
        return;
      }
      if (e.key === "Backspace") {
        e.preventDefault();
        backspace();
        return;
      }
      const ch = armenianFromKey(e);
      if (!ch) return;
      const lower = ch.toLocaleLowerCase("hy");
      if (lower === "ւ" || letters(lower).every((l) => KEY_ROWS.some((r) => r.includes(l)))) {
        e.preventDefault();
        typeLetter(lower);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [submit, backspace, typeLetter]);

  const kb = useMemo(() => (answer ? keyboardMarks(guesses, answer) : {}), [guesses, answer]);

  const share = async () => {
    const text = shareText({
      title: tc(`tools.${SLUG}.name`),
      puzzle: mode === "daily" ? puzzle : null,
      guesses,
      answer,
      won,
      url: typeof window !== "undefined" ? window.location.origin + window.location.pathname : undefined,
    });
    if (typeof navigator !== "undefined" && navigator.share && /Mobi|Android/i.test(navigator.userAgent)) {
      try {
        await navigator.share({ text });
        return;
      } catch {
        /* fall back to copy */
      }
    }
    if (await copyText(text)) toast.success(t("copied"));
  };

  const rows = Array.from({ length: MAX_GUESSES }, (_, r) => {
    if (r < guesses.length) {
      const g = letters(guesses[r]);
      const marks = scoreGuess(guesses[r], answer);
      return g.map((ch, i) => ({ ch, state: marks[i] as Mark | "typed" | "empty" }));
    }
    if (r === guesses.length && !done) {
      return Array.from({ length: WORD_LENGTH }, (_, i) => ({
        ch: current[i] ?? "",
        state: (current[i] ? "typed" : "empty") as Mark | "typed" | "empty",
      }));
    }
    return Array.from({ length: WORD_LENGTH }, () => ({ ch: "", state: "empty" as const }));
  });

  const s = data.stats;
  const maxDist = Math.max(1, ...s.dist);

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="max-w-md mx-auto space-y-5" data-testid="word-guess">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <ModePicker
            aria-label={t("mode")}
            options={[
              { value: "daily" as Mode, label: t("daily") },
              { value: "practice" as Mode, label: t("practice") },
            ]}
            value={mode}
            onChange={switchMode}
          />
          <span className="text-sm text-muted-foreground">
            {mode === "daily" && puzzle > 0 ? t("puzzleNo", { n: puzzle }) : t("practiceHint")}
          </span>
        </div>

        <div
          className={`grid gap-1.5 mx-auto w-full max-w-[330px] ${shake ? "animate-shake" : ""}`}
          style={{ gridTemplateRows: `repeat(${MAX_GUESSES}, 1fr)` }}
          role="grid"
          aria-label={t("board")}
        >
          {rows.map((row, r) => (
            <div key={r} className="grid grid-cols-5 gap-1.5" role="row">
              {row.map((cell, i) => (
                <div
                  key={i}
                  role="gridcell"
                  aria-label={cell.ch ? `${cell.ch} ${cell.state === "typed" || cell.state === "empty" ? "" : t(`mark.${cell.state}`)}` : undefined}
                  className={`aspect-square flex items-center justify-center rounded-md border-2 text-2xl font-bold select-none transition-colors duration-300 ${TILE[cell.state]}`}
                  style={cell.state !== "typed" && cell.state !== "empty" ? { transitionDelay: `${i * 90}ms` } : undefined}
                >
                  {cell.ch.toLocaleUpperCase("hy")}
                </div>
              ))}
            </div>
          ))}
        </div>

        {done && (
          <div className="rounded-xl border p-4 text-center space-y-3" data-testid="word-guess-result">
            <p className="font-semibold">
              {won ? t("youWon", { n: guesses.length }) : t("answerWas", { word: answer.toLocaleUpperCase("hy") })}
            </p>
            <div className="flex justify-center gap-2 flex-wrap">
              <Button onClick={share}>
                <Share2 className="w-4 h-4 me-1" />
                {t("share")}
              </Button>
              {mode === "practice" ? (
                <Button variant="outline" onClick={newPractice}>
                  <RotateCcw className="w-4 h-4 me-1" />
                  {t("newWord")}
                </Button>
              ) : (
                <Button variant="outline" onClick={() => switchMode("practice")}>
                  {t("playPractice")}
                </Button>
              )}
            </div>
            {mode === "daily" && <p className="text-xs text-muted-foreground">{t("comeBack")}</p>}
          </div>
        )}

        <div className="space-y-1.5 select-none" aria-label={t("keyboard")}>
          {KEY_ROWS.map((row, r) => (
            <div key={r} className="flex justify-center gap-1">
              {r === KEY_ROWS.length - 1 && (
                <button
                  type="button"
                  onClick={submit}
                  className="px-2 h-11 rounded-md bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800 text-xs font-semibold"
                  data-testid="word-guess-enter"
                >
                  {t("enter")}
                </button>
              )}
              {row.map((k) => (
                <button
                  type="button"
                  key={k}
                  onClick={() => typeLetter(k)}
                  className={`h-11 min-w-0 flex-1 max-w-[2.4rem] rounded-md text-base font-semibold transition-colors ${KEY[kb[k] ?? "none"]}`}
                >
                  {k}
                </button>
              ))}
              {r === KEY_ROWS.length - 1 && (
                <button
                  type="button"
                  onClick={backspace}
                  aria-label={t("backspace")}
                  className="px-2 h-11 rounded-md bg-zinc-200 hover:bg-zinc-300 dark:bg-zinc-800"
                >
                  <Delete className="w-5 h-5" />
                </button>
              )}
            </div>
          ))}
        </div>

        {loaded && (
          <SettingsCard title={t("stats")}>
            <StatStrip
              items={[
                { label: t("played"), value: s.played },
                { label: t("winRate"), value: s.played ? `${Math.round((s.wins / s.played) * 100)}%` : "–" },
                { label: t("streak"), value: s.streak },
                { label: t("maxStreak"), value: s.maxStreak },
              ]}
            />
            <div className="space-y-1">
              {s.dist.map((n, i) => (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="w-3 tabular-nums">{i + 1}</span>
                  <div
                    className="h-5 rounded bg-green-600/80 text-white px-1.5 flex items-center justify-end tabular-nums"
                    style={{ width: `${Math.max(8, (n / maxDist) * 100)}%` }}
                  >
                    {n}
                  </div>
                </div>
              ))}
            </div>
          </SettingsCard>
        )}

        <SettingsCard title={t("howTo")}>
          <ul className="text-sm text-muted-foreground list-disc ps-5 space-y-1">
            <li>{t("rule1")}</li>
            <li>{t("rule2")}</li>
            <li>{t("rule3")}</li>
            <li>{t("rule4")}</li>
          </ul>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
