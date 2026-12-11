"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Eye, ImagePlus, RotateCcw, Shuffle, Trophy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { StatStrip } from "@/components/shared/StatStrip";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { loadImage, squareCrop } from "@/lib/games/photo";
import {
  blankOf,
  formatTime,
  isSolved,
  loadBest,
  neighbours,
  saveBest,
  shuffle,
  slide,
  solved,
  type SlidingBest,
} from "@/lib/games/sliding";

const SLUG = "sliding-puzzle";
const SIZES = ["3", "4", "5"] as const;
type Size = (typeof SIZES)[number];

export default function SlidingPuzzle() {
  const t = useTranslations("Tools.SlidingPuzzle");
  const tc = useTranslations("ToolsConfig");

  const [size, setSize] = useState<Size>("4");
  const n = Number(size);
  const [board, setBoard] = useState<number[]>(() => solved(4));
  const [image, setImage] = useState<string | null>(null);
  const [showNumbers, setShowNumbers] = useState(true);
  const [moves, setMoves] = useState(0);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [won, setWon] = useState(false);
  const [peek, setPeek] = useState(false);
  const [best, setBest] = useState<SlidingBest>({});
  const [newBest, setNewBest] = useState(false);

  const restart = useCallback((s: number = n) => {
    setBoard(shuffle(s));
    setMoves(0);
    setStartedAt(null);
    setWon(false);
    setNewBest(false);
  }, [n]);

  useEffect(() => {
    setBest(loadBest());
    setBoard(shuffle(4));
  }, []);

  useEffect(() => {
    if (!startedAt || won) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [startedAt, won]);

  const move = useCallback(
    (index: number) => {
      if (won) return;
      const next = slide(board, index, n);
      if (!next) return;
      const t0 = startedAt ?? Date.now();
      if (!startedAt) setStartedAt(t0);
      const m = moves + 1;
      setBoard(next);
      setMoves(m);
      setNow(Date.now());
      if (isSolved(next)) {
        setWon(true);
        const seconds = Math.round((Date.now() - t0) / 1000);
        const prev = best[size];
        if (!prev || m < prev.moves || (m === prev.moves && seconds < prev.seconds)) {
          const nb = { ...best, [size]: { moves: m, seconds } };
          setBest(nb);
          saveBest(nb);
          setNewBest(true);
        }
      }
    },
    [won, board, n, startedAt, moves, best, size],
  );

  // Arrow keys move the tile next to the blank into it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const blank = blankOf(board);
      const map: Record<string, number> = {
        ArrowUp: blank + n,
        ArrowDown: blank - n,
        ArrowLeft: blank + 1,
        ArrowRight: blank - 1,
      };
      const idx = map[e.key];
      if (idx === undefined) return;
      if (!neighbours(blank, n).includes(idx)) return;
      e.preventDefault();
      move(idx);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [board, n, move]);

  const onFiles = async (files: File[]) => {
    try {
      const img = await loadImage(files[0]);
      setImage(squareCrop(img, 720));
      setShowNumbers(false);
      restart();
    } catch {
      toast.error(t("loadFailed"));
    }
  };

  const elapsed = startedAt ? Math.round((now - startedAt) / 1000) : 0;
  const blankVal = n * n - 1;

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)}>
      <div className="max-w-lg mx-auto space-y-5" data-testid="sliding-puzzle">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ModePicker
            aria-label={t("size")}
            options={SIZES.map((s) => ({ value: s, label: `${s}×${s}` }))}
            value={size}
            onChange={(s) => {
              setSize(s);
              restart(Number(s));
            }}
          />
          <div className="flex gap-2">
            {image && (
              <Button
                variant="outline"
                size="sm"
                onPointerDown={() => setPeek(true)}
                onPointerUp={() => setPeek(false)}
                onPointerLeave={() => setPeek(false)}
                aria-label={t("peek")}
              >
                <Eye className="w-4 h-4" />
              </Button>
            )}
            <Button variant="outline" size="sm" onClick={() => restart()}>
              <Shuffle className="w-4 h-4 me-1" />
              {t("shuffle")}
            </Button>
          </div>
        </div>

        <StatStrip
          items={[
            { label: t("moves"), value: moves },
            { label: t("time"), value: formatTime(elapsed) },
            { label: t("best"), value: best[size] ? `${best[size]!.moves} · ${formatTime(best[size]!.seconds)}` : "–" },
          ]}
        />

        <div className="relative mx-auto w-full max-w-[420px] aspect-square rounded-xl bg-muted p-1.5 select-none touch-manipulation">
          <div className="relative w-full h-full">
            {board.map((tile, idx) => {
              if (tile === blankVal && !won) return null;
              const r = Math.floor(idx / n);
              const c = idx % n;
              const tr = Math.floor(tile / n);
              const tcl = tile % n;
              const pct = 100 / n;
              return (
                <button
                  key={tile}
                  type="button"
                  onClick={() => move(idx)}
                  aria-label={t("tile", { n: tile + 1 })}
                  className="absolute p-[3px] transition-[top,left] duration-150 ease-out"
                  style={{ top: `${r * pct}%`, left: `${c * pct}%`, width: `${pct}%`, height: `${pct}%` }}
                  data-testid="sliding-tile"
                >
                  <div
                    className={`w-full h-full rounded-lg flex items-center justify-center font-bold shadow-sm ${
                      image ? "bg-cover" : "bg-card border text-foreground"
                    }`}
                    style={
                      image
                        ? {
                            backgroundImage: `url(${image})`,
                            backgroundSize: `${n * 100}% ${n * 100}%`,
                            backgroundPosition: `${(tcl / (n - 1)) * 100}% ${(tr / (n - 1)) * 100}%`,
                          }
                        : { fontSize: `${2.4 / n + 0.6}rem` }
                    }
                  >
                    {(showNumbers || !image) && (
                      <span className={image ? "bg-black/55 text-white text-xs rounded px-1.5 py-0.5" : ""}>{tile + 1}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
          {peek && image && (
             
            <img src={image} alt="" className="absolute inset-1.5 w-[calc(100%-0.75rem)] h-[calc(100%-0.75rem)] rounded-lg object-cover" />
          )}
        </div>

        {won && (
          <div className="rounded-xl border p-4 text-center space-y-2" data-testid="sliding-won">
            <p className="font-semibold">{t("solved", { moves, time: formatTime(elapsed) })}</p>
            {newBest && (
              <p className="text-sm text-amber-600 inline-flex items-center gap-1">
                <Trophy className="w-4 h-4" />
                {t("newBest")}
              </p>
            )}
            <div>
              <Button onClick={() => restart()}>
                <RotateCcw className="w-4 h-4 me-1" />
                {t("playAgain")}
              </Button>
            </div>
          </div>
        )}

        <SettingsCard title={t("photoTitle")} description={t("photoHint")}>
          <FileDropzone onFiles={onFiles} accept={{ "image/*": [] }} title={t("dropTitle")} />
          {image && (
            <div className="flex flex-wrap gap-3 items-center">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={showNumbers} onChange={(e) => setShowNumbers(e.target.checked)} />
                {t("showNumbers")}
              </label>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setImage(null);
                  restart();
                }}
              >
                <ImagePlus className="w-4 h-4 me-1" />
                {t("useNumbers")}
              </Button>
            </div>
          )}
          <p className="text-xs text-muted-foreground">{t("keysHint")}</p>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}
