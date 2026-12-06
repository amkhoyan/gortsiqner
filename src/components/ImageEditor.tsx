"use client";

/**
 * Image Editor: open a photo (or start blank), add text with effects
 * (outline, shadow, glow, gradient, background box), emoji and image
 * stickers, apply filters, then drag, resize and rotate the layers and
 * download a PNG, JPEG or WebP. Everything runs in the browser.
 */

import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  Eye,
  EyeOff,
  FlipHorizontal2,
  FlipVertical2,
  ImagePlus,
  Plus,
  Redo2,
  RotateCcw,
  RotateCw,
  Smile,
  SquarePlus,
  Trash2,
  Type,
  Undo2,
} from "lucide-react";
import { ToolShell } from "@/components/template/tool-shell";
import { FileDropzone } from "@/components/shared/FileDropzone";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { SliderRow } from "@/components/shared/SliderRow";
import { ModePicker } from "@/components/shared/ModePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { canvasToBlob, loadImage } from "@/lib/image/canvas";
import { downloadBlob } from "@/lib/download";
import {
  DEFAULT_BASE,
  EMOJI_GROUPS,
  FILTERS,
  FONT_IDS,
  MAX_SOURCE,
  SIZES,
  TEXT_PRESETS,
  applyAdjustments,
  applyPreset,
  clamp,
  filterAdjustments,
  hitsBox,
  makeEmoji,
  makeText,
  newId,
  outputSize,
  rotatedSize,
  snapAngle,
  type Adjustments,
  type Align,
  type Base,
  type FilterId,
  type FontId,
  type ImageLayer,
  type Layer,
  type SizeId,
  type TextLayer,
  type TextPresetId,
  type TextStyle,
} from "@/lib/image-editor/model";
import { FONT_STACK, buildBaseCanvas, drawScene, layerSize, loadEditorFonts, sceneSize, type ImageMap } from "@/lib/image-editor/render";

interface Doc {
  base: Base;
  layers: Layer[];
}

type Panel = "text" | "emoji" | "photo" | "layers";
type Format = "png" | "jpeg" | "webp";
type Drag =
  | { mode: "move"; id: string; dx: number; dy: number }
  | { mode: "scale"; id: string; startDist: number; startSize: number }
  | { mode: "rotate"; id: string }
  | { mode: "pan"; sx: number; sy: number; panX: number; panY: number; slackX: number; slackY: number };

const FORMAT_MIME: Record<Format, string> = { png: "image/png", jpeg: "image/jpeg", webp: "image/webp" };
const MAX_HISTORY = 60;

/** Draw a source (img or canvas), downscaled so the longest side is <= MAX_SOURCE. */
function toSource(img: HTMLImageElement): HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const k = Math.min(1, MAX_SOURCE / Math.max(w, h));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w * k));
  c.height = Math.max(1, Math.round(h * k));
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function sizeOf(l: Layer): number {
  return l.kind === "text" ? l.style.size : l.kind === "emoji" ? l.size : l.width;
}

function withSize(l: Layer, v: number): Layer {
  if (l.kind === "text") return { ...l, style: { ...l.style, size: clamp(v, 8, 2000) } };
  if (l.kind === "emoji") return { ...l, size: clamp(v, 8, 3000) };
  return { ...l, width: clamp(v, 8, 6000) };
}

function ColorInput({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  // <input type=color> only takes #rrggbb; keep any alpha suffix the preset set.
  const hex = value.slice(0, 7);
  const alpha = value.length > 7 ? value.slice(7) : "";
  return (
    <input
      type="color"
      aria-label={label}
      value={hex}
      onChange={(e) => onChange(e.target.value + (alpha && alpha !== "00" ? alpha : ""))}
      className="h-9 w-12 cursor-pointer rounded-md border bg-transparent p-1"
    />
  );
}

function ToggleRow({ label, checked, onChange, children }: { label: string; checked: boolean; onChange: (v: boolean) => void; children?: ReactNode }) {
  const id = useId();
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <Switch id={id} checked={checked} onCheckedChange={onChange} />
      </div>
      {checked && children}
    </div>
  );
}

export default function ImageEditor() {
  const t = useTranslations("Tools.ImageEditor");
  const tc = useTranslations("ToolsConfig");

  const [source, setSource] = useState<HTMLCanvasElement | null>(null);
  const [started, setStarted] = useState(false);
  const [fileName, setFileName] = useState("image");
  const [doc, setDoc] = useState<Doc>({ base: DEFAULT_BASE, layers: [] });
  const [past, setPast] = useState<Doc[]>([]);
  const [future, setFuture] = useState<Doc[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [panel, setPanel] = useState<Panel>("text");
  const [fontsReady, setFontsReady] = useState(false);
  const [images, setImages] = useState<ImageMap>(() => new Map());
  const [displayScale, setDisplayScale] = useState(0.5);
  const [guides, setGuides] = useState(true);
  const [snapLines, setSnapLines] = useState<{ v: boolean; h: boolean }>({ v: false, h: false });
  const [format, setFormat] = useState<Format>("png");
  const [quality, setQuality] = useState(92);
  const [customEmoji, setCustomEmoji] = useState("");
  const [busy, setBusy] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const outerRef = useRef<HTMLDivElement | null>(null);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const dragRef = useRef<Drag | null>(null);
  const lastCommitRef = useRef<{ key: string; at: number }>({ key: "", at: 0 });
  const docRef = useRef(doc);
  docRef.current = doc;
  const pastRef = useRef(past);
  pastRef.current = past;
  const futureRef = useRef(future);
  futureRef.current = future;

  const { base, layers } = doc;
  const selected = layers.find((l) => l.id === selectedId) ?? null;

  useEffect(() => {
    let alive = true;
    loadEditorFonts().then(() => alive && setFontsReady(true));
    return () => {
      alive = false;
    };
  }, []);

  /* ---------- history ---------- */

  /**
   * Replace the document, recording an undo step. Calls sharing a `key` within
   * a short window (slider drags, typing) collapse into one step.
   */
  const commit = useCallback((next: Doc | ((d: Doc) => Doc), key = "") => {
    const prev = docRef.current;
    const value = typeof next === "function" ? next(prev) : next;
    const now = Date.now();
    const last = lastCommitRef.current;
    const merge = key !== "" && last.key === key && now - last.at < 1000;
    lastCommitRef.current = { key, at: now };
    if (!merge) {
      setPast((p) => [...p.slice(-MAX_HISTORY + 1), prev]);
      setFuture([]);
    }
    docRef.current = value;
    setDoc(value);
  }, []);

  /** Update without a history step (live drag); the step was recorded on pointer down. */
  const live = useCallback((fn: (d: Doc) => Doc) => {
    const value = fn(docRef.current);
    docRef.current = value;
    setDoc(value);
  }, []);

  const undo = useCallback(() => {
    const p = pastRef.current;
    if (!p.length) return;
    const prev = p[p.length - 1];
    setFuture((f) => [docRef.current, ...f]);
    setPast(p.slice(0, -1));
    docRef.current = prev;
    setDoc(prev);
    lastCommitRef.current = { key: "", at: 0 };
  }, []);

  const redo = useCallback(() => {
    const f = futureRef.current;
    if (!f.length) return;
    const next = f[0];
    setPast((p) => [...p, docRef.current]);
    setFuture(f.slice(1));
    docRef.current = next;
    setDoc(next);
    lastCommitRef.current = { key: "", at: 0 };
  }, []);

  const updateLayer = useCallback(
    (id: string, fn: (l: Layer) => Layer, key = "") => commit((d) => ({ ...d, layers: d.layers.map((l) => (l.id === id ? fn(l) : l)) }), key),
    [commit],
  );

  const updateStyle = useCallback(
    (patch: Partial<TextStyle>, key = "") => {
      if (!selected || selected.kind !== "text") return;
      updateLayer(selected.id, (l) => (l.kind === "text" ? { ...l, style: { ...l.style, ...patch } } : l), key ? `${selected.id}:${key}` : "");
    },
    [selected, updateLayer],
  );

  /**
   * Change photo/canvas settings. If that changes the output size (preset,
   * quarter turn), move and scale the layers so they keep their place.
   */
  const setBase = useCallback(
    (patch: Partial<Base>, key = "") =>
      commit((d) => {
        const nb = { ...d.base, ...patch };
        const photoSize = (b: Base) => (source ? rotatedSize(source.width, source.height, b.quarter) : null);
        const o = outputSize(d.base, photoSize(d.base));
        const n = outputSize(nb, photoSize(nb));
        if (o.w === n.w && o.h === n.h) return { ...d, base: nb };
        const k = Math.min(n.w / o.w, n.h / o.h);
        const layers = d.layers.map((l) => withSize({ ...l, x: (l.x / o.w) * n.w, y: (l.y / o.h) * n.h }, sizeOf(l) * k));
        return { base: nb, layers };
      }, key ? `base:${key}` : ""),
    [commit, source],
  );

  /* ---------- photo ---------- */

  const baseCanvas = useMemo(
    () => (source ? buildBaseCanvas(source, base) : null),
    // Only the settings that change pixels; size/fit/pan are applied at draw time.
    [source, base.quarter, base.flipH, base.flipV, base.adj],
  );

  const { w: W, h: H } = sceneSize(base, baseCanvas);

  const openPhoto = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      try {
        const img = await loadImage(file);
        const src = toSource(img);
        const first = !started;
        setSource(src);
        setFileName(file.name.replace(/\.[^.]+$/, "") || "image");
        setStarted(true);
        if (first) {
          const d: Doc = { base: { ...DEFAULT_BASE }, layers: [] };
          docRef.current = d;
          setDoc(d);
          setPast([]);
          setFuture([]);
          setSelectedId(null);
          setPanel("text");
        } else {
          commit((d) => ({ ...d, base: { ...d.base, panX: 0, panY: 0, zoom: 1 } }));
        }
      } catch {
        toast.error(t("openFailed"));
      }
    },
    [started, commit, t],
  );

  const startBlank = () => {
    setSource(null);
    setFileName("design");
    setStarted(true);
    const d: Doc = { base: { ...DEFAULT_BASE, size: "story", background: "#1e1b4b" }, layers: [] };
    docRef.current = d;
    setDoc(d);
    setPast([]);
    setFuture([]);
    setSelectedId(null);
  };

  const startOver = () => {
    setStarted(false);
    setSource(null);
    setDoc({ base: DEFAULT_BASE, layers: [] });
    setPast([]);
    setFuture([]);
    setSelectedId(null);
  };

  // Small filter previews, rebuilt when the photo or its rotation changes.
  const filterThumbs = useMemo(() => {
    if (!source) return new Map<FilterId, string>();
    const k = 96 / Math.max(source.width, source.height);
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(source.width * k));
    c.height = Math.max(1, Math.round(source.height * k));
    const ctx = c.getContext("2d", { willReadFrequently: true })!;
    const map = new Map<FilterId, string>();
    for (const f of FILTERS) {
      ctx.drawImage(source, 0, 0, c.width, c.height);
      const id = ctx.getImageData(0, 0, c.width, c.height);
      applyAdjustments(id.data, c.width, c.height, filterAdjustments(f.id));
      ctx.putImageData(id, 0, 0);
      map.set(f.id, c.toDataURL("image/jpeg", 0.8));
    }
    return map;
  }, [source]);

  /* ---------- rendering ---------- */

  useLayoutEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !started) return;
    if (canvas.width !== W) canvas.width = W;
    if (canvas.height !== H) canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    drawScene(ctx, base, baseCanvas, layers, images);
  }, [started, W, H, base, baseCanvas, layers, images, fontsReady]);

  // Fit the stage into the available width and ~70% of the viewport height.
  useEffect(() => {
    const outer = outerRef.current;
    if (!outer) return;
    const fit = () => {
      const aw = outer.clientWidth;
      const ah = Math.max(320, Math.min(window.innerHeight * 0.72, 900));
      setDisplayScale(Math.min(aw / W, ah / H));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(outer);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [W, H, started]);

  /* ---------- adding layers ---------- */

  const addText = useCallback(
    (preset?: TextPresetId) => {
      // Each new text goes a bit lower than the last so they don't stack exactly.
      const n = docRef.current.layers.filter((x) => x.kind === "text").length % 5;
      const l = makeText(t("defaultText"), W / 2, H / 2 + (n === 0 ? 0 : (n % 2 ? 1 : -1) * Math.ceil(n / 2) * H * 0.14), W);
      const layer = preset ? { ...l, style: applyPreset(l.style, preset) } : l;
      commit((d) => ({ ...d, layers: [...d.layers, layer] }));
      setSelectedId(layer.id);
      setPanel("text");
      requestAnimationFrame(() => {
        textAreaRef.current?.focus();
        textAreaRef.current?.select();
      });
    },
    [W, H, commit, t],
  );

  const addEmoji = useCallback(
    (emoji: string) => {
      const e = emoji.trim();
      if (!e) return;
      // Stagger new stickers a little so several don't stack exactly.
      const n = docRef.current.layers.filter((l) => l.kind === "emoji").length % 5;
      const l = makeEmoji(e, W / 2 + (n - 2) * W * 0.06, H / 2 + (n - 2) * H * 0.04, W);
      commit((d) => ({ ...d, layers: [...d.layers, l] }));
      setSelectedId(l.id);
    },
    [W, H, commit],
  );

  const addImageLayer = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      try {
        const url = URL.createObjectURL(file);
        const img = await loadImage(url);
        setImages((m) => new Map(m).set(url, img));
        const aspect = (img.naturalHeight || img.height) / (img.naturalWidth || img.width);
        let width = W * 0.4;
        if (width * aspect > H * 0.6) width = (H * 0.6) / aspect;
        const l: ImageLayer = { id: newId("i"), kind: "image", src: url, x: W / 2, y: H / 2, rotation: 0, opacity: 1, width, aspect };
        commit((d) => ({ ...d, layers: [...d.layers, l] }));
        setSelectedId(l.id);
      } catch {
        toast.error(t("openFailed"));
      }
    },
    [W, H, commit, t],
  );

  const removeLayer = useCallback(
    (id: string) => {
      commit((d) => ({ ...d, layers: d.layers.filter((l) => l.id !== id) }));
      setSelectedId((s) => (s === id ? null : s));
    },
    [commit],
  );

  const duplicateLayer = useCallback(
    (id: string) => {
      const l = docRef.current.layers.find((x) => x.id === id);
      if (!l) return;
      const copy = { ...l, id: newId(l.id[0]), x: l.x + W * 0.03, y: l.y + H * 0.03 } as Layer;
      commit((d) => {
        const i = d.layers.findIndex((x) => x.id === id);
        const next = [...d.layers];
        next.splice(i + 1, 0, copy);
        return { ...d, layers: next };
      });
      setSelectedId(copy.id);
    },
    [W, H, commit],
  );

  const moveLayer = useCallback(
    (id: string, dir: 1 | -1) =>
      commit((d) => {
        const i = d.layers.findIndex((x) => x.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= d.layers.length) return d;
        const next = [...d.layers];
        [next[i], next[j]] = [next[j], next[i]];
        return { ...d, layers: next };
      }),
    [commit],
  );

  /* ---------- pointer interaction ---------- */

  const toCanvas = (e: { clientX: number; clientY: number }) => {
    const r = stageRef.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };

  const onStageDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    const handle = target.dataset.handle;
    const p = toCanvas(e);
    const d = docRef.current;

    let drag: Drag | null = null;
    if (handle && selected) {
      const c = { x: selected.x, y: selected.y };
      if (handle === "rotate") drag = { mode: "rotate", id: selected.id };
      else drag = { mode: "scale", id: selected.id, startDist: Math.max(4, Math.hypot(p.x - c.x, p.y - c.y)), startSize: sizeOf(selected) };
    } else {
      const slack = 6 / displayScale;
      const hit = [...d.layers].reverse().find((l) => {
        if (l.hidden) return false;
        const s = layerSize(l);
        return hitsBox(p.x, p.y, l, s.w, s.h, slack);
      });
      if (hit) {
        setSelectedId(hit.id);
        if (hit.kind === "text") setPanel("text");
        else if (hit.kind === "emoji") setPanel("emoji");
        drag = { mode: "move", id: hit.id, dx: p.x - hit.x, dy: p.y - hit.y };
      } else {
        setSelectedId(null);
        if (baseCanvas && d.base.fit === "cover") {
          const pw = baseCanvas.width;
          const ph = baseCanvas.height;
          const sc = Math.max(W / pw, H / ph) * d.base.zoom;
          const slackX = Math.max(0, pw * sc - W) / 2;
          const slackY = Math.max(0, ph * sc - H) / 2;
          if (slackX > 1 || slackY > 1) drag = { mode: "pan", sx: p.x, sy: p.y, panX: d.base.panX, panY: d.base.panY, slackX, slackY };
        }
      }
    }
    if (!drag) return;
    // Record one undo step for the whole gesture.
    setPast((pp) => [...pp.slice(-MAX_HISTORY + 1), d]);
    setFuture([]);
    lastCommitRef.current = { key: "", at: 0 };
    dragRef.current = drag;
    stageRef.current?.setPointerCapture(e.pointerId);
    e.preventDefault();
  };

  const onStageMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const p = toCanvas(e);
    if (drag.mode === "pan") {
      live((d) => ({
        ...d,
        base: {
          ...d.base,
          panX: drag.slackX > 1 ? clamp(drag.panX - (p.x - drag.sx) / drag.slackX, -1, 1) : 0,
          panY: drag.slackY > 1 ? clamp(drag.panY - (p.y - drag.sy) / drag.slackY, -1, 1) : 0,
        },
      }));
      return;
    }
    live((d) => ({
      ...d,
      layers: d.layers.map((l) => {
        if (l.id !== drag.id) return l;
        if (drag.mode === "move") {
          let x = p.x - drag.dx;
          let y = p.y - drag.dy;
          const tol = 8 / displayScale;
          const v = Math.abs(x - W / 2) < tol;
          const h = Math.abs(y - H / 2) < tol;
          if (v) x = W / 2;
          if (h) y = H / 2;
          setSnapLines((s) => (s.v === v && s.h === h ? s : { v, h }));
          return { ...l, x, y };
        }
        if (drag.mode === "rotate") {
          const deg = (Math.atan2(p.y - l.y, p.x - l.x) * 180) / Math.PI + 90;
          return { ...l, rotation: e.shiftKey ? Math.round(deg) : snapAngle(deg) };
        }
        const dist = Math.hypot(p.x - l.x, p.y - l.y);
        return withSize(l, (drag.startSize * dist) / drag.startDist);
      }),
    }));
  };

  const onStageUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    dragRef.current = null;
    setSnapLines({ v: false, h: false });
    stageRef.current?.releasePointerCapture(e.pointerId);
  };

  const onStageDoubleClick = () => {
    if (selected?.kind === "text") {
      setPanel("text");
      requestAnimationFrame(() => {
        textAreaRef.current?.focus();
        textAreaRef.current?.select();
      });
    }
  };

  /* ---------- keyboard ---------- */

  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable);
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z" && !typing) {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod && e.key.toLowerCase() === "y" && !typing) {
        e.preventDefault();
        redo();
        return;
      }
      if (typing || !selectedId) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        removeLayer(selectedId);
      } else if (e.key === "Escape") {
        setSelectedId(null);
      } else if (mod && e.key.toLowerCase() === "d") {
        e.preventDefault();
        duplicateLayer(selectedId);
      } else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        const step = (e.shiftKey ? 10 : 1) * Math.max(1, Math.round(1 / displayScale));
        const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
        const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
        updateLayer(selectedId, (l) => ({ ...l, x: l.x + dx, y: l.y + dy }), `nudge:${selectedId}`);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, selectedId, undo, redo, removeLayer, duplicateLayer, updateLayer, displayScale]);

  /* ---------- export ---------- */

  const download = async () => {
    setBusy(true);
    try {
      await loadEditorFonts();
      const c = document.createElement("canvas");
      c.width = W;
      c.height = H;
      const ctx = c.getContext("2d")!;
      drawScene(ctx, base, baseCanvas, layers, images);
      const blob = await canvasToBlob(c, FORMAT_MIME[format], format === "png" ? undefined : quality / 100);
      if (!blob) throw new Error("encode failed");
      downloadBlob(blob, `${fileName}-edited.${format === "jpeg" ? "jpg" : format}`);
      toast.success(t("downloaded"));
    } catch {
      toast.error(t("exportFailed"));
    } finally {
      setBusy(false);
    }
  };

  /* ---------- UI pieces ---------- */

  const selectedBox = selected && !selected.hidden ? layerSize(selected) : null;
  // Instagram crops a 9:16 Reel cover to 3:4 on the profile grid.
  const isTall = H / W > 1.7;

  const textControls = (l: TextLayer) => {
    const st = l.style;
    return (
      <div className="space-y-4" data-testid="text-controls">
        <OptionRow label={t("text")} htmlFor="ie-text">
          <Textarea
            id="ie-text"
            ref={textAreaRef}
            rows={3}
            value={l.text}
            dir="auto"
            data-testid="ie-text-input"
            onChange={(e) => updateLayer(l.id, (x) => (x.kind === "text" ? { ...x, text: e.target.value } : x), `${l.id}:text`)}
          />
        </OptionRow>

        <OptionRow label={t("style")}>
          <div className="grid grid-cols-4 gap-2">
            {TEXT_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => updateStyle(applyPreset(st, p.id))}
                className="flex h-12 items-center justify-center overflow-hidden rounded-md border bg-neutral-700 text-lg transition-colors hover:border-primary"
                style={presetPreviewStyle(p.id)}
                title={t(`preset.${p.id}`)}
                aria-label={t(`preset.${p.id}`)}
              >
                Աa
              </button>
            ))}
          </div>
        </OptionRow>

        <div className="grid grid-cols-2 gap-3">
          <OptionRow label={t("font")}>
            <Select value={st.font} onValueChange={(v) => updateStyle({ font: v as FontId })}>
              <SelectTrigger aria-label={t("font")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {FONT_IDS.map((f) => (
                  <SelectItem key={f} value={f}>
                    <span style={{ fontFamily: FONT_STACK[f] }}>{t(`fonts.${f}`)}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </OptionRow>
          <OptionRow label={t("weight")}>
            <Select value={String(st.weight)} onValueChange={(v) => updateStyle({ weight: Number(v) })}>
              <SelectTrigger aria-label={t("weight")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="400">{t("weightRegular")}</SelectItem>
                <SelectItem value="700">{t("weightBold")}</SelectItem>
                <SelectItem value="900">{t("weightBlack")}</SelectItem>
              </SelectContent>
            </Select>
          </OptionRow>
        </div>

        <SliderRow label={t("size")} value={Math.round(st.size)} min={8} max={Math.round(Math.max(W, H) / 2)} onChange={(v) => updateStyle({ size: v }, "size")} display={`${Math.round(st.size)}px`} />

        <div className="flex flex-wrap items-center gap-2">
          <ModePicker<Align>
            aria-label={t("align")}
            value={st.align}
            onChange={(v) => updateStyle({ align: v })}
            options={[
              { value: "left", label: t("alignLeft") },
              { value: "center", label: t("alignCenter") },
              { value: "right", label: t("alignRight") },
            ]}
          />
          <Button type="button" size="sm" variant={st.italic ? "default" : "outline"} onClick={() => updateStyle({ italic: !st.italic })} aria-pressed={st.italic}>
            <span className="italic">{t("italic")}</span>
          </Button>
          <Button type="button" size="sm" variant={st.uppercase ? "default" : "outline"} onClick={() => updateStyle({ uppercase: !st.uppercase })} aria-pressed={st.uppercase}>
            {t("uppercase")}
          </Button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <SliderRow label={t("letterSpacing")} value={Math.round(st.letterSpacing * 100)} min={-10} max={50} onChange={(v) => updateStyle({ letterSpacing: v / 100 }, "ls")} />
          <SliderRow label={t("lineHeight")} value={Math.round(st.lineHeight * 100)} min={70} max={200} onChange={(v) => updateStyle({ lineHeight: v / 100 }, "lh")} display={st.lineHeight.toFixed(2)} />
        </div>

        <SettingsCard title={t("color")}>
          <div className="flex flex-wrap items-center gap-3">
            <ModePicker<"solid" | "gradient">
              aria-label={t("color")}
              value={st.fill}
              onChange={(v) => updateStyle({ fill: v })}
              options={[
                { value: "solid", label: t("solid") },
                { value: "gradient", label: t("gradient") },
              ]}
            />
            <ColorInput label={t("color")} value={st.color} onChange={(v) => updateStyle({ color: v }, "color")} />
            {st.fill === "gradient" && <ColorInput label={t("color2")} value={st.color2} onChange={(v) => updateStyle({ color2: v }, "color2")} />}
          </div>
          {st.fill === "gradient" && <SliderRow label={t("gradientAngle")} value={st.gradientAngle} min={0} max={360} onChange={(v) => updateStyle({ gradientAngle: v }, "ga")} display={`${st.gradientAngle}°`} />}
        </SettingsCard>

        <SettingsCard title={t("effects")}>
          <ToggleRow label={t("outline")} checked={st.outlineWidth > 0} onChange={(v) => updateStyle({ outlineWidth: v ? 6 : 0 })}>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <SliderRow label={t("thickness")} value={st.outlineWidth} min={1} max={30} onChange={(v) => updateStyle({ outlineWidth: v }, "ow")} />
              </div>
              <ColorInput label={t("outline")} value={st.outlineColor} onChange={(v) => updateStyle({ outlineColor: v }, "oc")} />
            </div>
          </ToggleRow>
          <ToggleRow label={t("shadow")} checked={st.shadow} onChange={(v) => updateStyle({ shadow: v })}>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <SliderRow label={t("blur")} value={st.shadowBlur} min={0} max={60} onChange={(v) => updateStyle({ shadowBlur: v }, "sb")} />
              </div>
              <ColorInput label={t("shadow")} value={st.shadowColor} onChange={(v) => updateStyle({ shadowColor: v }, "sc")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SliderRow label={t("offsetX")} value={st.shadowX} min={-30} max={30} onChange={(v) => updateStyle({ shadowX: v }, "sx")} />
              <SliderRow label={t("offsetY")} value={st.shadowY} min={-30} max={30} onChange={(v) => updateStyle({ shadowY: v }, "sy")} />
            </div>
          </ToggleRow>
          <ToggleRow label={t("glow")} checked={st.glow > 0} onChange={(v) => updateStyle({ glow: v ? 30 : 0 })}>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <SliderRow label={t("amount")} value={st.glow} min={1} max={100} onChange={(v) => updateStyle({ glow: v }, "gl")} />
              </div>
              <ColorInput label={t("glow")} value={st.glowColor} onChange={(v) => updateStyle({ glowColor: v }, "gc")} />
            </div>
          </ToggleRow>
          <ToggleRow label={t("background")} checked={st.box} onChange={(v) => updateStyle({ box: v })}>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <SliderRow label={t("opacity")} value={Math.round(st.boxOpacity * 100)} min={5} max={100} onChange={(v) => updateStyle({ boxOpacity: v / 100 }, "bo")} display={`${Math.round(st.boxOpacity * 100)}%`} />
              </div>
              <ColorInput label={t("background")} value={st.boxColor} onChange={(v) => updateStyle({ boxColor: v }, "bc")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <SliderRow label={t("padding")} value={Math.round(st.boxPadding * 100)} min={0} max={100} onChange={(v) => updateStyle({ boxPadding: v / 100 }, "bp")} />
              <SliderRow label={t("corners")} value={Math.round(st.boxRadius * 100)} min={0} max={100} onChange={(v) => updateStyle({ boxRadius: v / 100 }, "br")} />
            </div>
          </ToggleRow>
        </SettingsCard>
        {commonControls(l)}
      </div>
    );
  };

  const commonControls = (l: Layer) => (
    <div className="grid grid-cols-2 gap-3">
      <SliderRow label={t("rotation")} value={Math.round(l.rotation)} min={-180} max={180} onChange={(v) => updateLayer(l.id, (x) => ({ ...x, rotation: v }), `${l.id}:rot`)} display={`${Math.round(l.rotation)}°`} />
      <SliderRow label={t("opacity")} value={Math.round(l.opacity * 100)} min={5} max={100} onChange={(v) => updateLayer(l.id, (x) => ({ ...x, opacity: v / 100 }), `${l.id}:op`)} display={`${Math.round(l.opacity * 100)}%`} />
    </div>
  );

  const layerLabel = (l: Layer) => (l.kind === "text" ? l.text.split("\n")[0] || t("emptyText") : l.kind === "emoji" ? l.emoji : t("imageLayer"));

  const setAdj = (patch: Partial<Adjustments>, key: string) => setBase({ adj: { ...base.adj, ...patch } }, key);

  const panelContent = () => {
    if (panel === "text") {
      return (
        <div className="space-y-4">
          <Button className="w-full gap-2" variant={selected?.kind === "text" ? "outline" : "default"} onClick={() => addText()} data-testid="ie-add-text">
            <Type className="h-4 w-4" />
            {t("addText")}
          </Button>
          {selected?.kind === "text" ? textControls(selected) : <p className="text-sm text-muted-foreground">{t("textHint")}</p>}
        </div>
      );
    }
    if (panel === "emoji") {
      return (
        <div className="space-y-4">
          {selected?.kind === "emoji" && (
            <SettingsCard title={t("selectedSticker")}>
              <SliderRow label={t("size")} value={Math.round(selected.size)} min={16} max={Math.round(Math.max(W, H))} onChange={(v) => updateLayer(selected.id, (x) => withSize(x, v), `${selected.id}:size`)} display={`${Math.round(selected.size)}px`} />
              {commonControls(selected)}
            </SettingsCard>
          )}
          <div className="flex gap-2">
            <Input value={customEmoji} onChange={(e) => setCustomEmoji(e.target.value)} placeholder={t("pasteEmoji")} aria-label={t("pasteEmoji")} className="flex-1" />
            <Button
              variant="outline"
              onClick={() => {
                addEmoji(customEmoji);
                setCustomEmoji("");
              }}
              disabled={!customEmoji.trim()}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="max-h-[420px] space-y-3 overflow-y-auto pe-1" data-testid="ie-emoji-grid">
            {EMOJI_GROUPS.map((g) => (
              <div key={g.id}>
                <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t(`emojiGroups.${g.id}`)}</div>
                <div className="grid grid-cols-8 gap-1">
                  {g.items.map((em) => (
                    <button key={g.id + em} type="button" onClick={() => addEmoji(em)} className="flex aspect-square items-center justify-center rounded-md text-2xl transition-colors hover:bg-muted" aria-label={em}>
                      {em}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    if (panel === "photo") {
      return (
        <div className="space-y-4">
          {source && (
            <>
              <OptionRow label={t("filter")}>
                <div className="grid grid-cols-3 gap-2" data-testid="ie-filters">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setBase({ filter: f.id, adj: { ...filterAdjustments(f.id), blur: base.adj.blur } })}
                      className={`overflow-hidden rounded-md border text-xs ${base.filter === f.id ? "ring-2 ring-primary" : ""}`}
                    >
                      {filterThumbs.get(f.id) && <img src={filterThumbs.get(f.id)} alt="" className="h-16 w-full object-cover" />}
                      <div className="py-1">{t(`filters.${f.id}`)}</div>
                    </button>
                  ))}
                </div>
              </OptionRow>
              <SettingsCard
                title={t("adjust")}
                action={
                  <Button size="sm" variant="ghost" onClick={() => setBase({ adj: DEFAULT_BASE.adj, filter: "none" })}>
                    {t("reset")}
                  </Button>
                }
              >
                <SliderRow label={t("brightness")} value={base.adj.brightness} min={-100} max={100} onChange={(v) => setAdj({ brightness: v }, "br")} />
                <SliderRow label={t("contrast")} value={base.adj.contrast} min={-100} max={100} onChange={(v) => setAdj({ contrast: v }, "co")} />
                <SliderRow label={t("saturation")} value={base.adj.saturation} min={-100} max={100} onChange={(v) => setAdj({ saturation: v }, "sa")} />
                <SliderRow label={t("warmth")} value={base.adj.warmth} min={-100} max={100} onChange={(v) => setAdj({ warmth: v }, "wa")} />
                <SliderRow label={t("fade")} value={base.adj.fade} min={0} max={100} onChange={(v) => setAdj({ fade: v }, "fa")} />
                <SliderRow label={t("vignette")} value={base.adj.vignette} min={0} max={100} onChange={(v) => setAdj({ vignette: v }, "vi")} />
                <SliderRow label={t("blurPhoto")} value={base.adj.blur} min={0} max={20} onChange={(v) => setAdj({ blur: v }, "bl")} />
              </SettingsCard>
              <OptionRow label={t("rotateFlip")}>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => setBase({ quarter: (base.quarter + 3) % 4 })} aria-label={t("rotateLeft")}>
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setBase({ quarter: (base.quarter + 1) % 4 })} aria-label={t("rotateRight")}>
                    <RotateCw className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant={base.flipH ? "default" : "outline"} onClick={() => setBase({ flipH: !base.flipH })} aria-label={t("flipH")}>
                    <FlipHorizontal2 className="h-4 w-4" />
                  </Button>
                  <Button size="sm" variant={base.flipV ? "default" : "outline"} onClick={() => setBase({ flipV: !base.flipV })} aria-label={t("flipV")}>
                    <FlipVertical2 className="h-4 w-4" />
                  </Button>
                </div>
              </OptionRow>
            </>
          )}
          <SettingsCard title={t("canvas")}>
            <OptionRow label={t("canvasSize")}>
              <Select value={base.size} onValueChange={(v) => setBase({ size: v as SizeId, panX: 0, panY: 0 })}>
                <SelectTrigger aria-label={t("canvasSize")} data-testid="ie-size">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SIZES.filter((s) => s.id !== "original" || source).map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {t(`sizes.${s.id}`)}
                      {s.w > 0 && <span className="ms-2 text-muted-foreground" dir="ltr">{s.w}×{s.h}</span>}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </OptionRow>
            {source && base.size !== "original" && (
              <>
                <ModePicker<"cover" | "contain">
                  aria-label={t("fit")}
                  value={base.fit}
                  onChange={(v) => setBase({ fit: v })}
                  options={[
                    { value: "cover", label: t("fitCover") },
                    { value: "contain", label: t("fitContain") },
                  ]}
                />
                {base.fit === "cover" && (
                  <>
                    <SliderRow label={t("zoom")} value={Math.round(base.zoom * 100)} min={100} max={300} onChange={(v) => setBase({ zoom: v / 100 }, "zoom")} display={`${Math.round(base.zoom * 100)}%`} />
                    <p className="text-xs text-muted-foreground">{t("panHint")}</p>
                  </>
                )}
              </>
            )}
            {(!source || base.fit === "contain" || base.adj.blur > 0) && (
              <OptionRow label={t("backgroundColor")}>
                <ColorInput label={t("backgroundColor")} value={base.background} onChange={(v) => setBase({ background: v }, "bg")} />
              </OptionRow>
            )}
            {isTall && (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm">{t("safeArea")}</span>
                <Switch checked={guides} onCheckedChange={setGuides} aria-label={t("safeArea")} />
              </div>
            )}
          </SettingsCard>
          <FileDropzone onFiles={openPhoto} accept={{ "image/*": [] }} multiple={false} title={source ? t("replacePhoto") : t("addPhoto")} className="rounded-lg border-2 border-dashed p-4 text-center text-sm cursor-pointer" />
        </div>
      );
    }
    // layers
    return (
      <div className="space-y-2" data-testid="ie-layers">
        {layers.length === 0 && <p className="text-sm text-muted-foreground">{t("noLayers")}</p>}
        {[...layers].reverse().map((l) => {
          const i = layers.indexOf(l);
          return (
            <div
              key={l.id}
              onClick={() => setSelectedId(l.id)}
              className={`flex cursor-pointer items-center gap-2 rounded-md border p-2 ${l.id === selectedId ? "border-primary bg-primary/10" : ""}`}
            >
              <span className="w-6 text-center">{l.kind === "text" ? <Type className="mx-auto h-4 w-4" /> : l.kind === "image" ? <ImagePlus className="mx-auto h-4 w-4" /> : null}</span>
              <span className={`flex-1 truncate text-sm ${l.hidden ? "opacity-50" : ""}`} dir="auto">
                {layerLabel(l)}
              </span>
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t("bringForward")} disabled={i === layers.length - 1} onClick={(e) => (e.stopPropagation(), moveLayer(l.id, 1))}>
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t("sendBackward")} disabled={i === 0} onClick={(e) => (e.stopPropagation(), moveLayer(l.id, -1))}>
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={l.hidden ? t("show") : t("hide")} onClick={(e) => (e.stopPropagation(), updateLayer(l.id, (x) => ({ ...x, hidden: !x.hidden })))}>
                {l.hidden ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t("duplicate")} onClick={(e) => (e.stopPropagation(), duplicateLayer(l.id))}>
                <Copy className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" className="h-7 w-7" aria-label={t("delete")} onClick={(e) => (e.stopPropagation(), removeLayer(l.id))}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          );
        })}
        {selected?.kind === "image" && (
          <SettingsCard title={t("imageLayer")}>
            <SliderRow label={t("size")} value={Math.round(selected.width)} min={16} max={Math.round(W * 2)} onChange={(v) => updateLayer(selected.id, (x) => withSize(x, v), `${selected.id}:size`)} display={`${Math.round(selected.width)}px`} />
            {commonControls(selected)}
          </SettingsCard>
        )}
      </div>
    );
  };

  /* ---------- render ---------- */

  if (!started) {
    return (
      <ToolShell slug="image-editor" title={tc("tools.image-editor.name")} sub={tc("tools.image-editor.description")} width="wide">
        <div className="space-y-4">
          <FileDropzone
            onFiles={openPhoto}
            accept={{ "image/*": [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".avif"] }}
            multiple={false}
            maxSizeMB={40}
            title={t("drop")}
            subtitle={t("dropHint")}
            inputProps={{ "data-testid": "ie-input" }}
          />
          <div className="flex justify-center">
            <Button variant="outline" className="gap-2" onClick={startBlank} data-testid="ie-blank">
              <SquarePlus className="h-4 w-4" />
              {t("startBlank")}
            </Button>
          </div>
        </div>
      </ToolShell>
    );
  }

  const ds = displayScale;
  return (
    <ToolShell slug="image-editor" title={tc("tools.image-editor.name")} sub={tc("tools.image-editor.description")} width="wide">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" className="gap-2" onClick={() => addText()}>
              <Type className="h-4 w-4" />
              {t("addText")}
            </Button>
            <Button size="sm" variant="outline" className="gap-2" onClick={() => setPanel("emoji")}>
              <Smile className="h-4 w-4" />
              {t("addEmoji")}
            </Button>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm font-medium hover:bg-muted">
              <ImagePlus className="h-4 w-4" />
              {t("addImage")}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                data-testid="ie-add-image"
                onChange={(e) => {
                  addImageLayer(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <div className="ms-auto flex gap-1">
              <Button size="icon" variant="ghost" onClick={undo} disabled={!past.length} aria-label={t("undo")} title={t("undo")}>
                <Undo2 className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={redo} disabled={!future.length} aria-label={t("redo")} title={t("redo")}>
                <Redo2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div ref={outerRef} className="flex w-full justify-center rounded-lg bg-[repeating-conic-gradient(#8881_0_25%,transparent_0_50%)] bg-[length:20px_20px] p-0">
            <div
              ref={stageRef}
              className="relative touch-none select-none overflow-hidden shadow-sm"
              style={{ width: W * ds, height: H * ds, cursor: "default" }}
              onPointerDown={onStageDown}
              onPointerMove={onStageMove}
              onPointerUp={onStageUp}
              onPointerCancel={onStageUp}
              onDoubleClick={onStageDoubleClick}
              data-testid="ie-stage"
            >
              <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" data-testid="ie-canvas" />

              {isTall && guides && (
                <div className="pointer-events-none absolute inset-0">
                  <div
                    className="absolute inset-x-0 border-y-2 border-dashed border-white/80"
                    style={{ top: ((H - (W * 4) / 3) / 2) * ds, height: ((W * 4) / 3) * ds, boxShadow: "0 0 0 9999px rgba(0,0,0,0.28)" }}
                  >
                    <span className="absolute start-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">{t("gridCrop")}</span>
                  </div>
                </div>
              )}

              {snapLines.v && <div className="pointer-events-none absolute inset-y-0 w-px bg-pink-500" style={{ left: (W / 2) * ds }} />}
              {snapLines.h && <div className="pointer-events-none absolute inset-x-0 h-px bg-pink-500" style={{ top: (H / 2) * ds }} />}

              {selected && selectedBox && (
                <div
                  className="absolute border-2 border-sky-400"
                  style={{
                    left: selected.x * ds,
                    top: selected.y * ds,
                    width: selectedBox.w * ds + 8,
                    height: selectedBox.h * ds + 8,
                    transform: `translate(-50%, -50%) rotate(${selected.rotation}deg)`,
                    cursor: "move",
                    pointerEvents: "none",
                  }}
                  data-testid="ie-selection"
                >
                  <div className="absolute start-1/2 -top-7 h-5 w-px -translate-x-1/2 bg-sky-400" />
                  <div
                    data-handle="rotate"
                    className="absolute -top-10 left-1/2 h-5 w-5 -translate-x-1/2 cursor-grab rounded-full border-2 border-sky-400 bg-white"
                    style={{ pointerEvents: "auto" }}
                    title={t("rotateHandle")}
                  />
                  {(["-left-2 -top-2", "-right-2 -top-2", "-left-2 -bottom-2", "-right-2 -bottom-2"] as const).map((pos, i) => (
                    <div
                      key={pos}
                      data-handle="scale"
                      className={`absolute h-4 w-4 rounded-sm border-2 border-sky-400 bg-white ${pos}`}
                      style={{ pointerEvents: "auto", cursor: i === 0 || i === 3 ? "nwse-resize" : "nesw-resize" }}
                      title={t("resizeHandle")}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
          <p className="text-center text-xs text-muted-foreground">{t("stageHint")}</p>

          <div className="flex flex-wrap items-end gap-3 rounded-lg border p-3">
            <div className="w-32">
              <OptionRow label={t("format")}>
                <Select value={format} onValueChange={(v) => setFormat(v as Format)}>
                  <SelectTrigger aria-label={t("format")} data-testid="ie-format">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="png">PNG</SelectItem>
                    <SelectItem value="jpeg">JPG</SelectItem>
                    <SelectItem value="webp">WebP</SelectItem>
                  </SelectContent>
                </Select>
              </OptionRow>
            </div>
            {format !== "png" && (
              <div className="w-40">
                <SliderRow label={t("quality")} value={quality} min={40} max={100} onChange={setQuality} display={`${quality}%`} />
              </div>
            )}
            <span className="text-xs text-muted-foreground" dir="ltr">
              {W}×{H}
            </span>
            <div className="ms-auto flex gap-2">
              <Button variant="ghost" onClick={startOver}>
                {t("startOver")}
              </Button>
              <Button className="gap-2" onClick={download} disabled={busy} data-testid="ie-download">
                <Download className="h-4 w-4" />
                {t("download")}
              </Button>
            </div>
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <ModePicker<Panel>
            aria-label={t("panels")}
            value={panel}
            onChange={setPanel}
            data-testid="ie-panels"
            options={[
              { value: "text", label: t("panelText") },
              { value: "emoji", label: t("panelEmoji") },
              { value: "photo", label: source ? t("panelPhoto") : t("panelCanvas") },
              { value: "layers", label: t("panelLayers") },
            ]}
          />
          {panelContent()}
        </div>
      </div>
    </ToolShell>
  );
}

/** CSS approximation of each text preset for the picker buttons. */
function presetPreviewStyle(id: TextPresetId): React.CSSProperties {
  const p = TEXT_PRESETS.find((x) => x.id === id)!.style;
  const font = p.font ? FONT_STACK[p.font] : FONT_STACK.sans;
  const css: React.CSSProperties = { fontFamily: font, fontWeight: p.weight ?? 900, fontStyle: p.italic ? "italic" : "normal" };
  const color = p.color ?? "#fff";
  if (p.fill === "gradient") {
    css.backgroundImage = `linear-gradient(180deg, ${p.color}, ${p.color2})`;
    css.WebkitBackgroundClip = "text";
    css.backgroundClip = "text";
    css.color = "transparent";
  } else css.color = color;
  const shadows: string[] = [];
  if (p.outlineWidth) css.WebkitTextStroke = `${Math.min(2, p.outlineWidth / 4)}px ${p.outlineColor}`;
  if (p.shadow) shadows.push(`${(p.shadowX ?? 0) / 4}px ${(p.shadowY ?? 0) / 4}px ${(p.shadowBlur ?? 0) / 4}px ${p.shadowColor}`);
  if (p.glow) shadows.push(`0 0 6px ${p.glowColor}`, `0 0 12px ${p.glowColor}`);
  if (shadows.length) css.textShadow = shadows.join(", ");
  if (p.box) {
    css.backgroundColor = p.boxColor;
  }
  return css;
}
