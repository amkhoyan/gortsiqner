"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, Minus, Plus, Shuffle, SkipForward, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { splitGroups } from "@/lib/groups";
import { PARTY_WORDS, type CardLang } from "@/lib/games/party-words";
import { beep } from "@/lib/games/sound";

const SLUG = "word-explain-game";
const STORAGE_KEY = "bt_games_word_explain";

type Phase = "setup" | "ready" | "playing" | "review" | "over";

interface Team {
  name: string;
  members: string[];
  score: number;
  /** Rotates who explains. */
  turn: number;
}

interface Settings {
  teamNames: string[];
  players: string;
  seconds: string;
  lang: CardLang;
  target: string;
  skipPenalty: boolean;
  sound: boolean;
}

function shuffled<T>(a: readonly T[]): T[] {
  const r = a.slice();
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export default function WordExplainGame() {
  const t = useTranslations("Tools.WordExplain");
  const tc = useTranslations("ToolsConfig");
  const locale = useLocale();
  const defaultLang: CardLang = locale === "ru" ? "ru" : locale.startsWith("hy") ? "hy" : "en";

  const [settings, setSettings] = useState<Settings>({
    teamNames: ["", ""],
    players: "",
    seconds: "60",
    lang: defaultLang,
    target: "30",
    skipPenalty: true,
    sound: true,
  });
  const [phase, setPhase] = useState<Phase>("setup");
  const [teams, setTeams] = useState<Team[]>([]);
  const [current, setCurrent] = useState(0);
  const [deck, setDeck] = useState<string[]>([]);
  const [word, setWord] = useState("");
  const [roundWords, setRoundWords] = useState<{ word: string; ok: boolean; timeout?: boolean }[]>([]);
  const [endsAt, setEndsAt] = useState(0);
  const [now, setNow] = useState(0);
  const [split, setSplit] = useState<string[][] | null>(null);
  const lastTick = useRef(-1);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setSettings((s) => ({ ...s, ...JSON.parse(raw) }));
    } catch {
      /* ignore */
    }
  }, []);

  const saveSettings = (s: Settings) => {
    setSettings(s);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
    } catch {
      /* ignore */
    }
  };

  const playerList = settings.players
    .split(/[\n,]/)
    .map((p) => p.trim())
    .filter(Boolean);

  const doSplit = () => {
    const groups = splitGroups(playerList, { kind: "count", n: settings.teamNames.length });
    setSplit(groups);
  };

  const teamName = (i: number) => settings.teamNames[i]?.trim() || t("teamN", { n: i + 1 });

  const nextWord = useCallback(
    (d: string[]): [string, string[]] => {
      let pile = d;
      if (pile.length === 0) pile = shuffled(PARTY_WORDS[settings.lang]);
      return [pile[0], pile.slice(1)];
    },
    [settings.lang],
  );

  const startGame = () => {
    const groups = split && split.length === settings.teamNames.length ? split : settings.teamNames.map(() => []);
    setTeams(settings.teamNames.map((_, i) => ({ name: teamName(i), members: groups[i] ?? [], score: 0, turn: 0 })));
    setCurrent(0);
    setDeck(shuffled(PARTY_WORDS[settings.lang]));
    setPhase("ready");
  };

  const startRound = () => {
    const [w, rest] = nextWord(deck);
    setWord(w);
    setDeck(rest);
    setRoundWords([]);
    const t0 = Date.now();
    setNow(t0);
    setEndsAt(t0 + Number(settings.seconds) * 1000);
    lastTick.current = -1;
    setPhase("playing");
  };

  const answer = (ok: boolean) => {
    setRoundWords((r) => [...r, { word, ok }]);
    const [w, rest] = nextWord(deck);
    setWord(w);
    setDeck(rest);
  };

  useEffect(() => {
    if (phase !== "playing") return;
    const id = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(id);
  }, [phase]);

  const left = Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    if (phase !== "playing") return;
    if (left <= 5 && left > 0 && lastTick.current !== left) {
      lastTick.current = left;
      if (settings.sound) beep(880, 0.08);
    }
    if (left === 0) {
      if (settings.sound) beep(440, 0.6);
      // The word on screen when time ran out can still be counted in review.
      setRoundWords((r) => [...r, { word, ok: false, timeout: true }]);
      setPhase("review");
    }
  }, [left, phase, word, settings.sound]);

  const roundPoints = roundWords.reduce((s, w) => s + (w.ok ? 1 : settings.skipPenalty && !w.timeout ? -1 : 0), 0);

  const confirmRound = () => {
    const target = Number(settings.target);
    const nextTeams = teams.map((tm, i) =>
      i === current ? { ...tm, score: tm.score + roundPoints, turn: tm.turn + 1 } : tm,
    );
    setTeams(nextTeams);
    // Finish when a full cycle ends with someone at or past the target, so every team gets the same number of turns.
    const cycleDone = current === nextTeams.length - 1;
    if (cycleDone && nextTeams.some((tm) => tm.score >= target)) {
      setPhase("over");
      return;
    }
    setCurrent((c) => (c + 1) % nextTeams.length);
    setPhase("ready");
  };

  const team = teams[current];
  const explainer = team && team.members.length ? team.members[team.turn % team.members.length] : null;
  const best = teams.length ? Math.max(...teams.map((x) => x.score)) : 0;
  const winners = teams.filter((x) => x.score === best);

  const scoreboard = (
    <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.max(teams.length, 1)}, minmax(0, 1fr))` }}>
      {teams.map((tm, i) => (
        <div
          key={i}
          className={`rounded-lg p-2 text-center ${i === current && phase !== "over" ? "bg-primary/10 ring-2 ring-primary" : "bg-muted/40"}`}
        >
          <div className="text-xs truncate">{tm.name}</div>
          <div className="text-2xl font-bold tabular-nums">{tm.score}</div>
        </div>
      ))}
    </div>
  );

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="max-w-xl mx-auto space-y-5" data-testid="word-explain">
        {phase === "setup" && (
          <>
            <SettingsCard title={t("teams")}>
              <div className="space-y-2">
                {settings.teamNames.map((n, i) => (
                  <div key={i} className="flex gap-2">
                    <Input
                      value={n}
                      maxLength={24}
                      placeholder={t("teamN", { n: i + 1 })}
                      aria-label={t("teamN", { n: i + 1 })}
                      onChange={(e) => {
                        const names = settings.teamNames.slice();
                        names[i] = e.target.value;
                        saveSettings({ ...settings, teamNames: names });
                      }}
                    />
                  </div>
                ))}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={settings.teamNames.length >= 4}
                    onClick={() => {
                      saveSettings({ ...settings, teamNames: [...settings.teamNames, ""] });
                      setSplit(null);
                    }}
                  >
                    <Plus className="w-4 h-4 me-1" />
                    {t("addTeam")}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={settings.teamNames.length <= 2}
                    onClick={() => {
                      saveSettings({ ...settings, teamNames: settings.teamNames.slice(0, -1) });
                      setSplit(null);
                    }}
                  >
                    <Minus className="w-4 h-4 me-1" />
                    {t("removeTeam")}
                  </Button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="we-players">{t("players")}</Label>
                <Textarea
                  id="we-players"
                  rows={3}
                  value={settings.players}
                  placeholder={t("playersPlaceholder")}
                  onChange={(e) => {
                    saveSettings({ ...settings, players: e.target.value });
                    setSplit(null);
                  }}
                />
                <Button variant="outline" size="sm" onClick={doSplit} disabled={playerList.length < settings.teamNames.length}>
                  <Shuffle className="w-4 h-4 me-1" />
                  {t("splitTeams")}
                </Button>
                {split && (
                  <div className="grid sm:grid-cols-2 gap-2 pt-1" data-testid="we-split">
                    {split.map((g, i) => (
                      <div key={i} className="rounded-lg border p-2 text-sm">
                        <div className="font-semibold">{teamName(i)}</div>
                        <div className="text-muted-foreground">{g.join(", ")}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </SettingsCard>
            <SettingsCard title={t("settings")}>
              <div className="flex flex-wrap gap-4">
                <div className="space-y-1.5">
                  <Label>{t("roundTime")}</Label>
                  <ModePicker
                    aria-label={t("roundTime")}
                    options={["30", "60", "90"].map((s) => ({ value: s, label: t("secondsShort", { n: s }) }))}
                    value={settings.seconds}
                    onChange={(v) => saveSettings({ ...settings, seconds: v })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("target")}</Label>
                  <ModePicker
                    aria-label={t("target")}
                    options={["20", "30", "50"].map((s) => ({ value: s, label: s }))}
                    value={settings.target}
                    onChange={(v) => saveSettings({ ...settings, target: v })}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("cardLang")}</Label>
                  <ModePicker
                    aria-label={t("cardLang")}
                    options={[
                      { value: "hy" as CardLang, label: "Հայ" },
                      { value: "en" as CardLang, label: "Eng" },
                      { value: "ru" as CardLang, label: "Рус" },
                    ]}
                    value={settings.lang}
                    onChange={(v) => saveSettings({ ...settings, lang: v })}
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.skipPenalty}
                  onChange={(e) => saveSettings({ ...settings, skipPenalty: e.target.checked })}
                />
                {t("skipPenalty")}
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={settings.sound}
                  onChange={(e) => saveSettings({ ...settings, sound: e.target.checked })}
                />
                {t("sound")}
              </label>
              <p className="text-xs text-muted-foreground">{t("rules")}</p>
            </SettingsCard>
            <Button size="lg" className="w-full" onClick={startGame} data-testid="we-start">
              {t("startGame")}
            </Button>
          </>
        )}

        {phase === "ready" && team && (
          <div className="space-y-4">
            {scoreboard}
            <div className="rounded-2xl border p-6 text-center space-y-3">
              <p className="text-sm text-muted-foreground">{t("turnOf")}</p>
              <p className="text-2xl font-bold">{team.name}</p>
              {explainer && <p className="text-sm">{t("explainer", { name: explainer })}</p>}
              <p className="text-xs text-muted-foreground">{t("readyHint")}</p>
              <Button size="lg" onClick={startRound} data-testid="we-round">
                {t("startRound")}
              </Button>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setPhase("over")}>
              {t("endGame")}
            </Button>
          </div>
        )}

        {phase === "playing" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold">{team?.name}</span>
              <span className="tabular-nums">
                {t("roundScore")}: {roundPoints}
              </span>
            </div>
            <div className={`text-center text-5xl font-bold tabular-nums ${left <= 5 ? "text-red-600" : ""}`} aria-live="off">
              {left}
            </div>
            <div className="rounded-2xl border-2 border-primary/40 bg-card min-h-40 flex items-center justify-center p-6">
              <span className="text-4xl font-bold text-center break-words" lang={settings.lang} data-testid="we-word">
                {word}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Button size="lg" variant="outline" className="h-16 text-lg" onClick={() => answer(false)}>
                <SkipForward className="w-5 h-5 me-1" />
                {t("skip")}
              </Button>
              <Button size="lg" className="h-16 text-lg bg-green-600 hover:bg-green-700" onClick={() => answer(true)} data-testid="we-got">
                <Check className="w-5 h-5 me-1" />
                {t("gotIt")}
              </Button>
            </div>
          </div>
        )}

        {phase === "review" && (
          <div className="space-y-4">
            <p className="text-center font-semibold">{t("timeUp")}</p>
            <p className="text-center text-sm text-muted-foreground">{t("reviewHint")}</p>
            <ul className="space-y-1">
              {roundWords.map((w, i) => (
                <li key={i}>
                  <button
                    type="button"
                    className={`w-full flex items-center justify-between rounded-lg border px-3 py-2 ${w.ok ? "border-green-600/50 bg-green-600/10" : "opacity-70"}`}
                    onClick={() => setRoundWords((r) => r.map((x, j) => (j === i ? { ...x, ok: !x.ok } : x)))}
                  >
                    <span lang={settings.lang}>{w.word}</span>
                    {w.ok ? <Check className="w-4 h-4 text-green-600" /> : <X className="w-4 h-4" />}
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-center text-lg font-semibold tabular-nums">
              {t("roundScore")}: {roundPoints > 0 ? `+${roundPoints}` : roundPoints}
            </p>
            <Button className="w-full" onClick={confirmRound} data-testid="we-confirm">
              {t("confirm")}
            </Button>
          </div>
        )}

        {phase === "over" && (
          <div className="space-y-4">
            {scoreboard}
            <div className="rounded-2xl border p-6 text-center space-y-3" data-testid="we-over">
              <Trophy className="w-10 h-10 text-amber-500 mx-auto" />
              <p className="text-2xl font-bold">
                {winners.length === 1 ? t("winner", { name: winners[0].name }) : t("tie")}
              </p>
              <div className="flex justify-center gap-2">
                <Button onClick={startGame}>{t("playAgain")}</Button>
                <Button variant="outline" onClick={() => setPhase("setup")}>
                  {t("changeSetup")}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
