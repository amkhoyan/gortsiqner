"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ImagePlus, RotateCcw, Trophy, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { StatStrip } from "@/components/shared/StatStrip";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { cutTiles, loadImage } from "@/lib/games/photo";
import {
  EMOJI_FACES,
  GRIDS,
  buildDeck,
  loadBest,
  pairsFor,
  saveBest,
  tilesPerPhoto,
  type GridKey,
  type MemoryBest,
  type MemoryCard,
} from "@/lib/games/memory";
import { formatTime } from "@/lib/games/sliding";

const SLUG = "photo-memory-game";
const MAX_PHOTOS = 15;

export default function PhotoMemory() {
  const t = useTranslations("Tools.PhotoMemory");
  const tc = useTranslations("ToolsConfig");

  const [grid, setGrid] = useState<GridKey>("4x4");
  const [players, setPlayers] = useState<"1" | "2">("1");
  const [photos, setPhotos] = useState<HTMLImageElement[]>([]);
  const [faces, setFaces] = useState<string[] | null>(null);
  const [deck, setDeck] = useState<MemoryCard[]>([]);
  const [open, setOpen] = useState<number[]>([]);
  const [matched, setMatched] = useState<Set<number>>(new Set());
  const [moves, setMoves] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [doneAt, setDoneAt] = useState<number | null>(null);
  const [turn, setTurn] = useState<0 | 1>(0);
  const [scores, setScores] = useState<[number, number]>([0, 0]);
  const [best, setBest] = useState<MemoryBest>({});
  const [newBest, setNewBest] = useState(false);
  const lock = useRef(false);

  const pairs = pairsFor(grid);
  const { cols } = GRIDS[grid];

  const newGame = useCallback(
    (g: GridKey = grid, imgs: HTMLImageElement[] = photos) => {
      const p = pairsFor(g);
      let f: string[] | null = null;
      if (imgs.length > 0) {
        const n = tilesPerPhoto(imgs.length, p);
        const all = imgs.flatMap((img) => cutTiles(img, n, n));
        // Spread picks across photos so each photo shows up.
        const step = all.length / p;
        f = Array.from({ length: p }, (_, i) => all[Math.floor(i * step)]);
      }
      setFaces(f);
      setDeck(buildDeck(p));
      setOpen([]);
      setMatched(new Set());
      setMoves(0);
      setStartedAt(null);
      setDoneAt(null);
      setTurn(0);
      setScores([0, 0]);
      setNewBest(false);
      lock.current = false;
    },
    [grid, photos],
  );

  useEffect(() => {
    setBest(loadBest());
    newGame("4x4", []);
     
  }, []);

  useEffect(() => {
    if (!startedAt || doneAt) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [startedAt, doneAt]);

  const onFiles = async (files: File[]) => {
    const room = MAX_PHOTOS - photos.length;
    const take = files.filter((f) => f.type.startsWith("image/")).slice(0, room);
    if (files.length > room) toast(t("maxPhotos", { n: MAX_PHOTOS }));
    try {
      const imgs = await Promise.all(take.map(loadImage));
      const next = [...photos, ...imgs];
      setPhotos(next);
      newGame(grid, next);
    } catch {
      toast.error(t("loadFailed"));
    }
  };

  const flipCard = (idx: number) => {
    if (lock.current || doneAt) return;
    const card = deck[idx];
    if (matched.has(card.face) || open.includes(idx)) return;
    if (!startedAt) {
      const t0 = Date.now();
      setStartedAt(t0);
      setNow(t0);
    }
    const nextOpen = [...open, idx];
    setOpen(nextOpen);
    if (nextOpen.length < 2) return;
    setMoves((m) => m + 1);
    const [a, b] = nextOpen.map((i) => deck[i]);
    if (a.face === b.face) {
      const m = new Set(matched);
      m.add(a.face);
      setMatched(m);
      setOpen([]);
      if (players === "2") setScores((s) => (turn === 0 ? [s[0] + 1, s[1]] : [s[0], s[1] + 1]));
      if (m.size === pairs) finish(moves + 1);
    } else {
      lock.current = true;
      window.setTimeout(() => {
        setOpen([]);
        if (players === "2") setTurn((x) => (x === 0 ? 1 : 0));
        lock.current = false;
      }, 900);
    }
  };

  const finish = (totalMoves: number) => {
    const end = Date.now();
    setDoneAt(end);
    setNow(end);
    if (players !== "1") return;
    const seconds = Math.round((end - (startedAt ?? end)) / 1000);
    const prev = best[grid];
    if (!prev || totalMoves < prev.moves || (totalMoves === prev.moves && seconds < prev.seconds)) {
      const next = { ...best, [grid]: { moves: totalMoves, seconds } };
      setBest(next);
      saveBest(next);
      setNewBest(true);
    }
  };

  const elapsed = startedAt ? Math.round(((doneAt ?? now) - startedAt) / 1000) : 0;

  const face = (f: number) =>
    faces ? (
       
      <img src={faces[f]} alt="" className="w-full h-full object-cover rounded-[inherit]" draggable={false} />
    ) : (
      <span className="text-3xl sm:text-4xl">{EMOJI_FACES[f]}</span>
    );

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="max-w-3xl mx-auto space-y-5" data-testid="photo-memory">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-3">
            <ModePicker
              aria-label={t("grid")}
              options={(Object.keys(GRIDS) as GridKey[]).map((g) => ({ value: g, label: g.replace("x", "×") }))}
              value={grid}
              onChange={(g) => {
                setGrid(g);
                newGame(g);
              }}
            />
            <ModePicker
              aria-label={t("players")}
              options={[
                { value: "1" as const, label: t("solo") },
                { value: "2" as const, label: t("twoPlayers") },
              ]}
              value={players}
              onChange={(p) => {
                setPlayers(p);
                newGame();
              }}
            />
          </div>
          <Button variant="outline" size="sm" onClick={() => newGame()}>
            <RotateCcw className="w-4 h-4 me-1" />
            {t("newGame")}
          </Button>
        </div>

        {players === "1" ? (
          <StatStrip
            items={[
              { label: t("moves"), value: moves },
              { label: t("time"), value: formatTime(elapsed) },
              { label: t("pairs"), value: `${matched.size}/${pairs}` },
              { label: t("best"), value: best[grid] ? t("bestValue", { moves: best[grid]!.moves }) : "–" },
            ]}
          />
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {[0, 1].map((i) => (
              <div key={i} className={`rounded-lg p-2 text-center ${turn === i && !doneAt ? "bg-primary/10 ring-2 ring-primary" : "bg-muted/40"}`}>
                <div className="text-xs">{t("playerN", { n: i + 1 })}</div>
                <div className="text-2xl font-bold tabular-nums">{scores[i]}</div>
              </div>
            ))}
          </div>
        )}

        <div className="grid gap-2 mx-auto" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, maxWidth: cols * 120 }}>
          {deck.map((card, i) => {
            const shown = open.includes(i) || matched.has(card.face);
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => flipCard(i)}
                aria-label={shown ? t("cardOpen") : t("cardClosed", { n: i + 1 })}
                className="aspect-square [perspective:600px]"
                data-testid="memory-card"
              >
                <div
                  className={`relative w-full h-full transition-transform duration-300 [transform-style:preserve-3d] ${shown ? "[transform:rotateY(180deg)]" : ""}`}
                >
                  <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-orange-500 to-rose-600 [backface-visibility:hidden] flex items-center justify-center text-white/80 text-xl font-bold shadow-sm">
                    ?
                  </div>
                  <div
                    className={`absolute inset-0 rounded-xl bg-card border flex items-center justify-center overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)] ${matched.has(card.face) ? "ring-2 ring-green-600" : ""}`}
                  >
                    {face(card.face)}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {doneAt && (
          <div className="rounded-xl border p-4 text-center space-y-2" data-testid="memory-done">
            <p className="font-semibold">
              {players === "1"
                ? t("doneSolo", { moves, time: formatTime(elapsed) })
                : scores[0] === scores[1]
                  ? t("tie")
                  : t("playerWins", { n: scores[0] > scores[1] ? 1 : 2 })}
            </p>
            {newBest && (
              <p className="text-sm text-amber-600 inline-flex items-center gap-1">
                <Trophy className="w-4 h-4" />
                {t("newBest")}
              </p>
            )}
            <div>
              <Button onClick={() => newGame()}>{t("playAgain")}</Button>
            </div>
          </div>
        )}

        <SettingsCard title={t("photosTitle")} description={t("photosHint")}>
          <FileDropzone
            onFiles={onFiles}
            accept={{ "image/*": [] }}
            multiple
            title={t("dropTitle")}
            subtitle={t("dropSub", { n: MAX_PHOTOS })}
          />
          {photos.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {photos.map((p, i) => (
                <div key={i} className="relative">
                  { }
                  <img src={p.src} alt="" className="w-14 h-14 object-cover rounded-md border" />
                  <button
                    type="button"
                    aria-label={t("removePhoto")}
                    className="absolute -top-1.5 -end-1.5 bg-background border rounded-full p-0.5"
                    onClick={() => {
                      const next = photos.filter((_, j) => j !== i);
                      setPhotos(next);
                      newGame(grid, next);
                    }}
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setPhotos([]);
                  newGame(grid, []);
                }}
              >
                <ImagePlus className="w-4 h-4 me-1" />
                {t("useEmoji")}
              </Button>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{t("privacy")}</p>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
