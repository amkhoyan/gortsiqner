"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, Download, Film, Loader2, Trash2, X } from "lucide-react";
import { ToolShell } from "@/components/template/tool-shell";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { SliderRow } from "@/components/shared/SliderRow";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { downloadUrl } from "@/lib/download";
import { formatBytes } from "@/lib/format";
import { encodeGif, type GifFrame } from "@/lib/media/gif-encode";
import {
  COLLAGE_LAYOUTS,
  layoutById,
  stepCount,
  type CollageAnimation,
  type CollageLayout,
  type CollageLayoutId,
} from "@/lib/gif-collage/plan";
import { drawCollageFrame, type CollageStyle } from "@/lib/gif-collage/draw";

interface Photo {
  id: string;
  url: string;
  img: HTMLImageElement;
}

const MAX_PHOTOS = 12;
const ANIMATIONS: CollageAnimation[] = ["cycle", "reveal", "pulse", "shuffle"];
const SHAPES = {
  square: [1, 1],
  portrait: [4, 5],
  landscape: [5, 4],
  story: [9, 16],
} as const;
type Shape = keyof typeof SHAPES;
/** Sub-frames per step in the exported GIF: enough for smooth fades, small files. */
const TWEEN_FRAMES = 4;

let photoSeq = 0;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image load failed"));
    img.src = src;
  });
}

/** Mini diagram of a layout for the picker buttons. */
function LayoutIcon({ layout }: { layout: CollageLayout }) {
  return (
    <svg viewBox="0 0 30 30" className="h-8 w-8" aria-hidden="true">
      {layout.cells.map((c, i) => {
        const cw = 28 / layout.cols;
        const ch = 28 / layout.rows;
        return (
          <rect
            key={i}
            x={1 + c.c * cw + 0.75}
            y={1 + c.r * ch + 0.75}
            width={c.cs * cw - 1.5}
            height={c.rs * ch - 1.5}
            rx={1.5}
            className="fill-current opacity-70"
          />
        );
      })}
    </svg>
  );
}

export default function GifCollage() {
  const t = useTranslations("Tools.GifCollage");
  const tc = useTranslations("ToolsConfig");

  const [photos, setPhotos] = useState<Photo[]>([]);
  const [layoutId, setLayoutId] = useState<CollageLayoutId>("grid-2x2");
  const [animation, setAnimation] = useState<CollageAnimation>("cycle");
  const [stepMs, setStepMs] = useState(800);
  const [shape, setShape] = useState<Shape>("square");
  const [size, setSize] = useState(480);
  const [gap, setGap] = useState(8);
  const [radius, setRadius] = useState(12);
  // content values: user-picked colours (colour-picker defaults, not chrome)
  const [background, setBackground] = useState("#ffffff");
  const [caption, setCaption] = useState("");
  const [captionColor, setCaptionColor] = useState("#111111");

  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{ url: string; size: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const photosRef = useRef(photos);
  photosRef.current = photos;
  const resultRef = useRef(result);
  resultRef.current = result;

  useEffect(
    () => () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.url));
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
    },
    [],
  );

  const layout = layoutById(layoutId);
  const [rw, rh] = SHAPES[shape];
  const width = rw >= rh ? size : Math.round((size * rw) / rh);
  const height = rw >= rh ? Math.round((size * rh) / rw) : size;
  const style: CollageStyle = useMemo(
    () => ({ width, height, gap: Math.round((gap * width) / 480), radius: Math.round((radius * width) / 480), background, caption, captionColor }),
    [width, height, gap, radius, background, caption, captionColor],
  );

  // Any setting change makes an earlier export stale.
  useEffect(() => {
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, [photos, layoutId, animation, stepMs, style]);

  // Live preview: the same drawing code as the export, driven by the clock.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || photos.length === 0) return;
    canvas.width = style.width;
    canvas.height = style.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const imgs = photos.map((p) => p.img);
    const steps = stepCount(animation, imgs.length, layout.cells.length);
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const elapsed = (now - start) / stepMs;
      const step = Math.floor(elapsed) % steps;
      drawCollageFrame(ctx, imgs, layout, animation, step, elapsed % 1, style);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [photos, layout, animation, stepMs, style]);

  const onFiles = useCallback(
    async (files: File[]) => {
      const room = MAX_PHOTOS - photosRef.current.length;
      if (files.length > room) toast.error(t("tooMany", { max: MAX_PHOTOS }));
      const next: Photo[] = [];
      for (const file of files.slice(0, Math.max(0, room))) {
        const url = URL.createObjectURL(file);
        try {
          next.push({ id: `p${photoSeq++}`, url, img: await loadImage(url) });
        } catch {
          URL.revokeObjectURL(url);
          toast.error(t("loadFailed", { name: file.name }));
        }
      }
      if (next.length) setPhotos((prev) => [...prev, ...next]);
    },
    [t],
  );

  const removePhoto = (id: string) =>
    setPhotos((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) URL.revokeObjectURL(target.url);
      return prev.filter((p) => p.id !== id);
    });

  const move = (index: number, dir: -1 | 1) =>
    setPhotos((prev) => {
      const to = index + dir;
      if (to < 0 || to >= prev.length) return prev;
      const copy = [...prev];
      [copy[index], copy[to]] = [copy[to], copy[index]];
      return copy;
    });

  const clearAll = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
  };

  const exportGif = async () => {
    if (photos.length === 0) return;
    setBusy(true);
    setProgress(0);
    try {
      const imgs = photos.map((p) => p.img);
      const steps = stepCount(animation, imgs.length, layout.cells.length);
      const frames: GifFrame[] = [];
      // Each step: a few quick frames for the transition, then one long hold.
      const transition = 0.35;
      for (let s = 0; s < steps; s++) {
        const phases = Array.from({ length: TWEEN_FRAMES }, (_, i) => (transition * i) / TWEEN_FRAMES);
        phases.push(transition);
        phases.forEach((phase, i) => {
          const canvas = document.createElement("canvas");
          canvas.width = style.width;
          canvas.height = style.height;
          const ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("no canvas context");
          drawCollageFrame(ctx, imgs, layout, animation, s, phase, style);
          const isHold = i === phases.length - 1;
          const delayMs = isHold ? stepMs * (1 - transition) : (stepMs * transition) / TWEEN_FRAMES;
          frames.push({ source: canvas, delayMs: Math.max(20, Math.round(delayMs / 10) * 10) });
        });
      }
      const blob = await encodeGif(frames, {
        width: style.width,
        height: style.height,
        quality: 10,
        onProgress: (p) => setProgress(Math.round(p * 100)),
      });
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return { url: URL.createObjectURL(blob), size: blob.size };
      });
      toast.success(t("ready"));
    } catch (err) {
      console.error(err);
      toast.error(t("failed"));
    } finally {
      setBusy(false);
      setProgress(0);
    }
  };

  return (
    <ToolShell slug="gif-collage" title={tc("tools.gif-collage.name")} sub={tc("tools.gif-collage.description")}>
      <div className="space-y-6">
        <FileDropzone
          onFiles={onFiles}
          accept={{ "image/*": [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"] }}
          multiple
          maxSizeMB={20}
          title={t("drop")}
          subtitle={t("dropHint", { max: MAX_PHOTOS })}
          inputProps={{ "data-testid": "gif-collage-input" }}
        />

        {photos.length > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                {t("photos")} <span dir="ltr">({photos.length}/{MAX_PHOTOS})</span>
              </h2>
              <Button variant="ghost" size="sm" onClick={clearAll}>
                <Trash2 className="me-2 h-4 w-4" />
                {t("clearAll")}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2" data-testid="gif-collage-thumbs">
              {photos.map((p, i) => (
                <div key={p.id} className="group relative h-20 w-20 overflow-hidden rounded-md border">
                  <img src={p.url} alt="" className="h-full w-full object-cover" />
                  <span className="absolute start-1 top-1 rounded bg-background/80 px-1 text-xs font-semibold" dir="ltr">
                    {i + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => removePhoto(p.id)}
                    className="absolute end-1 top-1 rounded bg-background/80 p-0.5"
                    aria-label={t("remove")}
                  >
                    <X className="h-3 w-3" />
                  </button>
                  <div className="absolute inset-x-0 bottom-0 flex justify-between bg-background/70 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                    <button type="button" onClick={() => move(i, -1)} aria-label={t("moveEarlier")} className="p-0.5">
                      <ChevronLeft className="h-4 w-4 rtl:rotate-180" />
                    </button>
                    <button type="button" onClick={() => move(i, 1)} aria-label={t("moveLater")} className="p-0.5">
                      <ChevronRight className="h-4 w-4 rtl:rotate-180" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <SettingsCard title={t("settings")}>
            <OptionRow label={t("layout")}>
              <div className="flex flex-wrap gap-2" role="group" aria-label={t("layout")}>
                {COLLAGE_LAYOUTS.map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => setLayoutId(l.id)}
                    aria-pressed={layoutId === l.id}
                    aria-label={t(`layouts.${l.id}`)}
                    title={t(`layouts.${l.id}`)}
                    className={`rounded-md border p-1.5 transition-colors ${
                      layoutId === l.id ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    <LayoutIcon layout={l} />
                  </button>
                ))}
              </div>
            </OptionRow>

            <OptionRow label={t("animation")} htmlFor="gc-animation">
              <Select value={animation} onValueChange={(v) => setAnimation(v as CollageAnimation)}>
                <SelectTrigger id="gc-animation" data-testid="gc-animation">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ANIMATIONS.map((a) => (
                    <SelectItem key={a} value={a}>
                      {t(`animations.${a}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </OptionRow>

            <SliderRow
              label={t("speed")}
              value={stepMs}
              min={300}
              max={2500}
              step={100}
              onChange={setStepMs}
              display={<span dir="ltr">{(stepMs / 1000).toFixed(1)} {t("seconds")}</span>}
            />

            <div className="grid grid-cols-2 gap-3">
              <OptionRow label={t("shape")} htmlFor="gc-shape">
                <Select value={shape} onValueChange={(v) => setShape(v as Shape)}>
                  <SelectTrigger id="gc-shape">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {(Object.keys(SHAPES) as Shape[]).map((s) => (
                      <SelectItem key={s} value={s}>
                        {t(`shapes.${s}`)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </OptionRow>
              <OptionRow label={t("size")} htmlFor="gc-size">
                <Select value={String(size)} onValueChange={(v) => setSize(Number(v))}>
                  <SelectTrigger id="gc-size">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[320, 480, 640].map((s) => (
                      <SelectItem key={s} value={String(s)}>
                        <span dir="ltr">{s}px</span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </OptionRow>
            </div>

            <SliderRow label={t("gap")} value={gap} min={0} max={30} onChange={setGap} />
            <SliderRow label={t("radius")} value={radius} min={0} max={60} onChange={setRadius} />

            <OptionRow label={t("caption")} htmlFor="gc-caption">
              <Input
                id="gc-caption"
                value={caption}
                maxLength={40}
                onChange={(e) => setCaption(e.target.value)}
                placeholder={t("captionPlaceholder")}
              />
            </OptionRow>

            <div className="grid grid-cols-2 gap-3">
              <OptionRow label={t("background")} htmlFor="gc-bg">
                <input
                  id="gc-bg"
                  type="color"
                  value={background}
                  onChange={(e) => setBackground(e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-md border bg-transparent"
                />
              </OptionRow>
              <OptionRow label={t("captionColor")} htmlFor="gc-caption-color">
                <input
                  id="gc-caption-color"
                  type="color"
                  value={captionColor}
                  onChange={(e) => setCaptionColor(e.target.value)}
                  className="h-9 w-full cursor-pointer rounded-md border bg-transparent"
                />
              </OptionRow>
            </div>
          </SettingsCard>

          <div className="space-y-4">
            <Card className="flex min-h-[240px] items-center justify-center p-4">
              {photos.length === 0 ? (
                <p className="text-center text-sm text-muted-foreground">{t("empty")}</p>
              ) : (
                <canvas
                  ref={canvasRef}
                  data-testid="gif-collage-preview"
                  className="h-auto max-h-[480px] max-w-full rounded-md shadow-sm"
                  style={{ aspectRatio: `${style.width} / ${style.height}` }}
                />
              )}
            </Card>

            <Button className="w-full gap-2" onClick={exportGif} disabled={photos.length === 0 || busy} data-testid="gif-collage-export">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Film className="h-4 w-4" />}
              {busy ? `${t("making")} ${progress}%` : t("make")}
            </Button>

            {result && (
              <Card className="space-y-3 p-4" data-testid="gif-collage-result">
                <img src={result.url} alt={t("resultAlt")} className="mx-auto max-h-[320px] rounded-md" />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-muted-foreground" dir="ltr">
                    {formatBytes(result.size)}
                  </span>
                  <Button onClick={() => downloadUrl(result.url, "collage.gif")} className="gap-2">
                    <Download className="h-4 w-4" />
                    {t("download")}
                  </Button>
                </div>
              </Card>
            )}
            <p className="text-xs text-muted-foreground">{t("privacy")}</p>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
