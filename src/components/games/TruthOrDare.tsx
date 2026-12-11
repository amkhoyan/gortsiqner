"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Plus, Shuffle, Trash2, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { SettingsCard } from "@/components/shared/SettingsCard";
import type { CardLang } from "@/lib/games/party-words";
import {
  DECKS,
  drawIndex,
  loadData,
  saveData,
  type CardKind,
  type Level,
  type TodData,
} from "@/lib/games/truth-or-dare";

const SLUG = "truth-or-dare";

export default function TruthOrDare() {
  const t = useTranslations("Tools.TruthOrDare");
  const tc = useTranslations("ToolsConfig");
  const locale = useLocale();
  const defaultLang: CardLang = locale === "ru" ? "ru" : locale.startsWith("hy") ? "hy" : "en";

  const [data, setData] = useState<TodData>({ players: [], custom: [], level: "light", lang: null });
  const [playerInput, setPlayerInput] = useState("");
  const [customKind, setCustomKind] = useState<CardKind>("truth");
  const [customText, setCustomText] = useState("");
  const [turn, setTurn] = useState(0);
  const [card, setCard] = useState<{ kind: CardKind; text: string } | null>(null);
  const [flip, setFlip] = useState(0);
  const used = useRef<Record<string, Set<number>>>({});

  useEffect(() => setData(loadData()), []);

  const lang = data.lang ?? defaultLang;

  const update = useCallback((fn: (d: TodData) => TodData) => {
    setData((d) => {
      const n = fn(d);
      saveData(n);
      return n;
    });
  }, []);

  const addPlayer = () => {
    const names = playerInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (!names.length) return;
    update((d) => ({ ...d, players: [...d.players, ...names].slice(0, 20) }));
    setPlayerInput("");
  };

  const draw = (want: CardKind | "random") => {
    const kind: CardKind = want === "random" ? (Math.random() < 0.5 ? "truth" : "dare") : want;
    const pile = [...DECKS[lang][data.level][kind], ...data.custom.filter((c) => c.kind === kind).map((c) => c.text)];
    const key = `${lang}|${data.level}|${kind}|${data.custom.length}`;
    used.current[key] ??= new Set();
    const i = drawIndex(pile.length, used.current[key]);
    setCard({ kind, text: pile[i] });
    setFlip((f) => f + 1);
  };

  const nextPlayer = () => {
    setCard(null);
    if (data.players.length) setTurn((x) => (x + 1) % data.players.length);
  };

  const randomPlayer = () => {
    if (data.players.length < 2) return;
    let n = turn;
    while (n === turn) n = Math.floor(Math.random() * data.players.length);
    setTurn(n);
    setCard(null);
  };

  const who = data.players.length ? data.players[turn % data.players.length] : null;

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="max-w-xl mx-auto space-y-5" data-testid="truth-or-dare">
        <div className="flex flex-wrap gap-3 justify-between">
          <ModePicker
            aria-label={t("level")}
            options={[
              { value: "light" as Level, label: t("levelLight") },
              { value: "fun" as Level, label: t("levelFun") },
            ]}
            value={data.level}
            onChange={(v) => update((d) => ({ ...d, level: v }))}
          />
          <ModePicker
            aria-label={t("cardLang")}
            options={[
              { value: "hy" as CardLang, label: "Հայ" },
              { value: "en" as CardLang, label: "Eng" },
              { value: "ru" as CardLang, label: "Рус" },
            ]}
            value={lang}
            onChange={(v) => update((d) => ({ ...d, lang: v }))}
          />
        </div>

        <div className="rounded-2xl border bg-card p-5 space-y-4 text-center">
          {who && (
            <p className="text-sm inline-flex items-center gap-1 justify-center">
              <UserRound className="w-4 h-4" />
              {t("turnOf", { name: who })}
            </p>
          )}
          <div
            key={flip}
            className={`min-h-44 rounded-xl flex flex-col items-center justify-center gap-2 p-5 animate-in fade-in zoom-in-95 duration-300 ${
              card?.kind === "truth"
                ? "bg-sky-500/10 border border-sky-500/40"
                : card?.kind === "dare"
                  ? "bg-rose-500/10 border border-rose-500/40"
                  : "bg-muted/40"
            }`}
            data-testid="tod-card"
          >
            {card ? (
              <>
                <span className="text-xs font-semibold uppercase tracking-wider opacity-70">
                  {card.kind === "truth" ? t("truth") : t("dare")}
                </span>
                <span className="text-xl font-semibold" lang={lang}>
                  {card.text}
                </span>
              </>
            ) : (
              <span className="text-muted-foreground">{t("pick")}</span>
            )}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Button className="bg-sky-600 hover:bg-sky-700" onClick={() => draw("truth")} data-testid="tod-truth">
              {t("truth")}
            </Button>
            <Button variant="outline" onClick={() => draw("random")}>
              <Shuffle className="w-4 h-4 me-1" />
              {t("random")}
            </Button>
            <Button className="bg-rose-600 hover:bg-rose-700" onClick={() => draw("dare")} data-testid="tod-dare">
              {t("dare")}
            </Button>
          </div>
          {data.players.length > 1 && (
            <div className="flex justify-center gap-2">
              <Button variant="secondary" size="sm" onClick={nextPlayer}>
                {t("nextPlayer")}
              </Button>
              <Button variant="ghost" size="sm" onClick={randomPlayer}>
                {t("randomPlayer")}
              </Button>
            </div>
          )}
        </div>

        <SettingsCard title={t("players")} description={t("playersHint")}>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              addPlayer();
            }}
          >
            <Input
              value={playerInput}
              maxLength={60}
              placeholder={t("playerPlaceholder")}
              aria-label={t("playerPlaceholder")}
              onChange={(e) => setPlayerInput(e.target.value)}
            />
            <Button type="submit" variant="outline">
              <Plus className="w-4 h-4" />
            </Button>
          </form>
          {data.players.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {data.players.map((p, i) => (
                <span key={i} className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-sm ${i === turn ? "bg-primary/10 border-primary" : ""}`}>
                  {p}
                  <button
                    type="button"
                    aria-label={t("removePlayer", { name: p })}
                    onClick={() => {
                      update((d) => ({ ...d, players: d.players.filter((_, j) => j !== i) }));
                      setTurn(0);
                    }}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </SettingsCard>

        <SettingsCard title={t("customTitle")} description={t("customHint")}>
          <form
            className="flex flex-wrap gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              const text = customText.trim();
              if (!text) return;
              update((d) => ({ ...d, custom: [...d.custom, { id: Date.now().toString(36), kind: customKind, text }] }));
              setCustomText("");
            }}
          >
            <ModePicker
              aria-label={t("customKind")}
              options={[
                { value: "truth" as CardKind, label: t("truth") },
                { value: "dare" as CardKind, label: t("dare") },
              ]}
              value={customKind}
              onChange={setCustomKind}
            />
            <Input
              className="flex-1 min-w-48"
              value={customText}
              maxLength={200}
              placeholder={t("customPlaceholder")}
              aria-label={t("customPlaceholder")}
              onChange={(e) => setCustomText(e.target.value)}
            />
            <Button type="submit" variant="outline">
              {t("add")}
            </Button>
          </form>
          {data.custom.length > 0 && (
            <ul className="text-sm space-y-1">
              {data.custom.map((c) => (
                <li key={c.id} className="flex items-center gap-2">
                  <span className={`text-xs rounded px-1.5 ${c.kind === "truth" ? "bg-sky-500/15" : "bg-rose-500/15"}`}>
                    {c.kind === "truth" ? t("truth") : t("dare")}
                  </span>
                  <span className="flex-1">{c.text}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-7 h-7"
                    aria-label={t("delete")}
                    onClick={() => update((d) => ({ ...d, custom: d.custom.filter((x) => x.id !== c.id) }))}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
