"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Dices, Flag, Plus, Trash2, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { DieFace } from "@/components/games/DieFace";
import {
  KINDS_FOR,
  KIND_POINTS,
  TARGETS,
  addGame,
  headToHead,
  loadData,
  matchWinner,
  newMatch,
  rollDice,
  saveData,
  score,
  undoGame,
  type NardiData,
  type NardiMatch,
  type Variant,
  type WinKind,
} from "@/lib/games/nardi";

const SLUG = "nardi-score";

export default function NardiScore() {
  const t = useTranslations("Tools.NardiScore");
  const tc = useTranslations("ToolsConfig");

  const [data, setData] = useState<NardiData>({ matches: [], activeId: null });
  const [loaded, setLoaded] = useState(false);
  const [names, setNames] = useState<[string, string]>(["", ""]);
  const [variant, setVariant] = useState<Variant>("long");
  const [target, setTarget] = useState("5");
  const [dice, setDice] = useState<[number, number]>([6, 5]);
  const [rolling, setRolling] = useState(false);
  const [rolls, setRolls] = useState(0);

  useEffect(() => {
    const d = loadData();
    setData(d);
    const last = d.matches[d.matches.length - 1];
    if (last) setNames([last.players[0], last.players[1]]);
    setLoaded(true);
  }, []);

  const update = useCallback((fn: (d: NardiData) => NardiData) => {
    setData((d) => {
      const next = fn(d);
      saveData(next);
      return next;
    });
  }, []);

  const active = data.matches.find((m) => m.id === data.activeId) ?? null;

  const replaceMatch = (m: NardiMatch) =>
    update((d) => ({ ...d, matches: d.matches.map((x) => (x.id === m.id ? m : x)) }));

  const start = () => {
    const a = names[0].trim() || t("player1");
    const b = names[1].trim() || t("player2");
    const m = newMatch([a, b], variant, Number(target));
    update((d) => ({ matches: [...d.matches, m], activeId: m.id }));
  };

  const record = (winner: 0 | 1, kind: WinKind) => {
    if (!active) return;
    const next = addGame(active, winner, kind);
    replaceMatch(next);
    const w = matchWinner(next);
    if (next.finishedAt && w !== null) toast.success(t("matchWon", { name: next.players[w] }));
  };

  const finish = () => {
    if (!active) return;
    replaceMatch({ ...active, finishedAt: Date.now() });
  };

  const closeMatch = () => update((d) => ({ ...d, activeId: null }));

  const deleteMatch = (id: string) => {
    if (!confirm(t("confirmDelete"))) return;
    update((d) => ({ matches: d.matches.filter((m) => m.id !== id), activeId: d.activeId === id ? null : d.activeId }));
  };

  const roll = () => {
    setRolling(true);
    setRolls((r) => r + 1);
    setDice(rollDice());
    window.setTimeout(() => setRolling(false), 500);
  };

  const h2h = useMemo(() => headToHead(data.matches), [data.matches]);
  const past = useMemo(() => data.matches.filter((m) => m.id !== data.activeId).slice().reverse(), [data]);

  const kindLabel = (k: WinKind) => t(`kind.${k}`);

  const renderActive = (m: NardiMatch) => {
    const s = score(m);
    const w = matchWinner(m);
    const kinds = KINDS_FOR[m.variant];
    return (
      <div className="rounded-2xl border bg-card p-4 sm:p-6 space-y-5" data-testid="nardi-active">
        <div className="text-center text-xs text-muted-foreground">
          {t(`variant.${m.variant}`)} · {m.target > 0 ? t("toPoints", { n: m.target }) : t("openSeries")}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {[0, 1].map((i) => (
            <div
              key={i}
              className={`rounded-xl p-4 text-center ${w === i ? "bg-green-600/15 ring-2 ring-green-600" : "bg-muted/40"}`}
            >
              <div className="font-semibold truncate">{m.players[i]}</div>
              <div className="text-5xl font-bold tabular-nums my-2" data-testid={`nardi-score-${i}`}>
                {s[i]}
              </div>
              {!m.finishedAt && (
                <div className="flex flex-col gap-1.5">
                  {kinds.map((k) => (
                    <Button key={k} variant={k === "oyn" ? "default" : "outline"} size="sm" onClick={() => record(i as 0 | 1, k)}>
                      {kindLabel(k)} +{KIND_POINTS[k]}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        {m.finishedAt && (
          <p className="text-center font-semibold">
            {w !== null ? t("matchWon", { name: m.players[w] }) : t("draw")}
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => replaceMatch(undoGame(m))} disabled={m.games.length === 0}>
            <Undo2 className="w-4 h-4 me-1" />
            {t("undo")}
          </Button>
          {!m.finishedAt && (
            <Button variant="outline" size="sm" onClick={finish}>
              <Flag className="w-4 h-4 me-1" />
              {t("finish")}
            </Button>
          )}
          <Button variant={m.finishedAt ? "default" : "ghost"} size="sm" onClick={closeMatch}>
            <Plus className="w-4 h-4 me-1" />
            {t("newMatch")}
          </Button>
        </div>
        {m.games.length > 0 && (
          <ol className="text-sm space-y-1 max-h-48 overflow-auto">
            {m.games.map((g, i) => (
              <li key={i} className="flex justify-between border-b border-border/50 py-1">
                <span className="text-muted-foreground tabular-nums">{t("gameNo", { n: i + 1 })}</span>
                <span>
                  {m.players[g.winner]} · {kindLabel(g.kind)} (+{KIND_POINTS[g.kind]})
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    );
  };

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="max-w-2xl mx-auto space-y-6" data-testid="nardi">
        {active ? (
          renderActive(active)
        ) : (
          <SettingsCard title={t("setupTitle")}>
            <div className="grid sm:grid-cols-2 gap-3">
              {[0, 1].map((i) => (
                <div key={i} className="space-y-1.5">
                  <Label htmlFor={`nardi-p${i}`}>{i === 0 ? t("player1") : t("player2")}</Label>
                  <Input
                    id={`nardi-p${i}`}
                    value={names[i]}
                    maxLength={30}
                    placeholder={i === 0 ? t("player1Placeholder") : t("player2Placeholder")}
                    onChange={(e) => setNames((n) => (i === 0 ? [e.target.value, n[1]] : [n[0], e.target.value]))}
                  />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-4">
              <div className="space-y-1.5">
                <Label>{t("variantLabel")}</Label>
                <ModePicker
                  aria-label={t("variantLabel")}
                  options={[
                    { value: "long" as Variant, label: t("variant.long") },
                    { value: "short" as Variant, label: t("variant.short") },
                  ]}
                  value={variant}
                  onChange={setVariant}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("targetLabel")}</Label>
                <ModePicker
                  aria-label={t("targetLabel")}
                  options={TARGETS.map((n) => ({ value: String(n), label: n === 0 ? "∞" : String(n) }))}
                  value={target}
                  onChange={setTarget}
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">{t(`rules.${variant}`)}</p>
            <Button onClick={start} disabled={!loaded} data-testid="nardi-start">
              {t("startMatch")}
            </Button>
          </SettingsCard>
        )}

        <SettingsCard title={t("diceTitle")}>
          <div className="flex items-center justify-center gap-4 py-2">
            <div onClick={roll} className="flex gap-3 cursor-pointer" aria-hidden>
              <DieFace value={dice[0]} rolling={rolling} size={72} key={`a${rolls}`} />
              <DieFace value={dice[1]} rolling={rolling} size={72} key={`b${rolls}`} />
            </div>
          </div>
          <div className="flex items-center justify-center gap-3">
            <Button onClick={roll}>
              <Dices className="w-4 h-4 me-1" />
              {t("roll")}
            </Button>
            {rolls > 0 && !rolling && (
              <span className="text-sm font-medium" aria-live="polite">
                {dice[0] === dice[1] ? t("doubles", { n: dice[0] }) : `${dice[0]} + ${dice[1]}`}
              </span>
            )}
          </div>
        </SettingsCard>

        {h2h.length > 0 && (
          <SettingsCard title={t("h2hTitle")}>
            <div className="space-y-2">
              {h2h.map((h) => (
                <div key={h.players.join("|")} className="rounded-lg border p-3 text-sm">
                  <div className="flex justify-between font-semibold">
                    <span className="truncate">{h.players[0]}</span>
                    <span className="tabular-nums">
                      {h.matches[0]} : {h.matches[1]}
                    </span>
                    <span className="truncate text-end">{h.players[1]}</span>
                  </div>
                  <div className="text-xs text-muted-foreground text-center">
                    {t("h2hLine", { g0: h.games[0], g1: h.games[1], m0: h.mars[0], m1: h.mars[1] })}
                  </div>
                </div>
              ))}
            </div>
          </SettingsCard>
        )}

        {past.length > 0 && (
          <SettingsCard title={t("historyTitle")}>
            <ul className="space-y-1.5 text-sm">
              {past.map((m) => {
                const s = score(m);
                return (
                  <li key={m.id} className="flex items-center gap-2">
                    <span className="flex-1 truncate">
                      {m.players[0]} <b className="tabular-nums">{s[0]}:{s[1]}</b> {m.players[1]}
                    </span>
                    <span className="text-xs text-muted-foreground">{new Date(m.createdAt).toISOString().slice(0, 10)}</span>
                    {!m.finishedAt && (
                      <Button variant="ghost" size="sm" onClick={() => update((d) => ({ ...d, activeId: m.id }))}>
                        {t("resume")}
                      </Button>
                    )}
                    <Button variant="ghost" size="icon" className="w-8 h-8" aria-label={t("delete")} onClick={() => deleteMatch(m.id)}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </li>
                );
              })}
            </ul>
            <p className="text-xs text-muted-foreground">{t("storageNote")}</p>
          </SettingsCard>
        )}
      </div>
    </ToolShell>
  );
}
