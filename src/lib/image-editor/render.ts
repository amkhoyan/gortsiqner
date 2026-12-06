/**
 * Canvas drawing for the Image Editor. The same functions draw the live
 * preview and the exported file, so the download matches what you see.
 *
 * Fonts come from the Carousel Maker's self-hosted set (Noto Sans/Serif
 * Armenian, Unbounded) via loadCarouselFonts(), so Armenian text renders the
 * same on every device.
 */

import {
  applyAdjustments,
  outputSize,
  placePhoto,
  rotatedSize,
  type Base,
  type EmojiLayer,
  type FontId,
  type ImageLayer,
  type Layer,
  type TextLayer,
} from "./model";

export { loadCarouselFonts as loadEditorFonts } from "@/lib/carousel/render";

const EMOJI = `"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Twemoji Mozilla"`;
const FALLBACK = `CarouselFallback, system-ui, sans-serif, ${EMOJI}`;

export const FONT_STACK: Record<FontId, string> = {
  sans: `CarouselSans, ${FALLBACK}`,
  serif: `CarouselSerif, Georgia, ${FALLBACK}`,
  display: `CarouselDisplay, CarouselSans, ${FALLBACK}`,
  impact: `Impact, Anton, "Haettenschweiler", "Arial Narrow Bold", CarouselSans, ${FALLBACK}`,
  mono: `ui-monospace, Menlo, Consolas, "Courier New", CarouselSans, ${FALLBACK}`,
  hand: `"Marker Felt", "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive, CarouselSans, ${FALLBACK}`,
};

export type ImageMap = Map<string, HTMLImageElement>;

/* ---------- base photo ---------- */

/**
 * Bake rotation, flip and colour adjustments of the photo into a canvas.
 * Done once per change of those settings, not per frame.
 */
export function buildBaseCanvas(img: CanvasImageSource & { width: number; height: number }, base: Base): HTMLCanvasElement {
  const { w, h } = rotatedSize(img.width, img.height, base.quarter);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate((base.quarter * Math.PI) / 2);
  ctx.scale(base.flipH ? -1 : 1, base.flipV ? -1 : 1);
  ctx.drawImage(img, -img.width / 2, -img.height / 2, img.width, img.height);
  ctx.restore();
  const id = ctx.getImageData(0, 0, w, h);
  applyAdjustments(id.data, w, h, base.adj);
  ctx.putImageData(id, 0, 0);
  return c;
}

/* ---------- measuring ---------- */

const supportsLetterSpacing = typeof CanvasRenderingContext2D !== "undefined" && "letterSpacing" in CanvasRenderingContext2D.prototype;

function textFont(l: TextLayer): string {
  const st = l.style;
  return `${st.italic ? "italic " : ""}${st.weight} ${Math.max(1, Math.round(st.size))}px ${FONT_STACK[st.font]}`;
}

function textLines(l: TextLayer): string[] {
  const raw = l.style.uppercase ? l.text.toLocaleUpperCase() : l.text;
  const lines = raw.split("\n");
  return lines.length ? lines : [""];
}

function setLetterSpacing(ctx: CanvasRenderingContext2D, px: number) {
  if (supportsLetterSpacing) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

interface TextMetricsBox {
  lines: string[];
  widths: number[];
  textW: number;
  textH: number;
  lineH: number;
  pad: number;
  w: number;
  h: number;
}

function measureText(ctx: CanvasRenderingContext2D, l: TextLayer): TextMetricsBox {
  const st = l.style;
  ctx.font = textFont(l);
  setLetterSpacing(ctx, st.letterSpacing * st.size);
  const lines = textLines(l);
  const widths = lines.map((s) => ctx.measureText(s || " ").width);
  const textW = Math.max(st.size * 0.3, ...widths);
  const lineH = st.size * st.lineHeight;
  const textH = lineH * lines.length;
  const pad = st.box ? st.boxPadding * st.size : 0;
  return { lines, widths, textW, textH, lineH, pad, w: textW + pad * 2, h: textH + pad * 2 };
}

let measureCtx: CanvasRenderingContext2D | null = null;
function scratch(): CanvasRenderingContext2D {
  if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d")!;
  return measureCtx;
}

/** Unrotated box size of a layer in canvas pixels (for hit tests and handles). */
export function layerSize(l: Layer): { w: number; h: number } {
  if (l.kind === "image") return { w: l.width, h: l.width * l.aspect };
  if (l.kind === "emoji") {
    const ctx = scratch();
    ctx.font = `${l.size}px ${EMOJI}`;
    const w = ctx.measureText(l.emoji).width || l.size;
    return { w: Math.max(w, l.size * 0.8), h: l.size * 1.1 };
  }
  const m = measureText(scratch(), l);
  return { w: m.w, h: m.h };
}

/* ---------- drawing layers ---------- */

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function drawText(ctx: CanvasRenderingContext2D, l: TextLayer) {
  const st = l.style;
  const m = measureText(ctx, l);
  const k = st.size / 100;

  if (st.box) {
    ctx.save();
    ctx.globalAlpha *= st.boxOpacity;
    ctx.fillStyle = st.boxColor;
    roundRect(ctx, -m.w / 2, -m.h / 2, m.w, m.h, st.boxRadius * st.size);
    ctx.fill();
    ctx.restore();
  }

  ctx.font = textFont(l);
  setLetterSpacing(ctx, st.letterSpacing * st.size);
  ctx.textBaseline = "middle";
  ctx.textAlign = st.align;
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  const ax = st.align === "left" ? -m.textW / 2 : st.align === "right" ? m.textW / 2 : 0;
  // letterSpacing adds trailing space after the last glyph; shift centred/right text back.
  const ls = supportsLetterSpacing ? st.letterSpacing * st.size : 0;
  const shift = st.align === "center" ? ls / 2 : st.align === "right" ? ls : 0;
  const ys = m.lines.map((_, i) => -m.textH / 2 + (i + 0.5) * m.lineH);
  const each = (fn: (s: string, x: number, y: number) => void) => m.lines.forEach((s, i) => fn(s, ax + shift, ys[i]));

  let fill: string | CanvasGradient = st.color;
  if (st.fill === "gradient") {
    const a = (st.gradientAngle * Math.PI) / 180;
    const rx = (Math.cos(a) * m.textW) / 2;
    const ry = (Math.sin(a) * m.textH) / 2;
    const g = ctx.createLinearGradient(-rx, -ry, rx, ry);
    g.addColorStop(0, st.color);
    g.addColorStop(1, st.color2);
    fill = g;
  }

  if (st.glow > 0) {
    ctx.save();
    ctx.shadowColor = st.glowColor;
    ctx.shadowBlur = st.glow * k;
    ctx.fillStyle = st.glowColor;
    for (let p = 0; p < 2; p++) each((s, x, y) => ctx.fillText(s, x, y));
    ctx.restore();
  }

  const outline = st.outlineWidth * k;
  const setShadow = () => {
    ctx.shadowColor = st.shadowColor;
    ctx.shadowBlur = st.shadowBlur * k;
    ctx.shadowOffsetX = st.shadowX * k;
    ctx.shadowOffsetY = st.shadowY * k;
  };

  if (outline > 0) {
    ctx.save();
    if (st.shadow) setShadow();
    ctx.strokeStyle = st.outlineColor;
    ctx.lineWidth = outline * 2;
    each((s, x, y) => ctx.strokeText(s, x, y));
    ctx.restore();
    ctx.fillStyle = fill;
    each((s, x, y) => ctx.fillText(s, x, y));
  } else {
    ctx.save();
    if (st.shadow) setShadow();
    ctx.fillStyle = fill;
    each((s, x, y) => ctx.fillText(s, x, y));
    ctx.restore();
  }
  setLetterSpacing(ctx, 0);
}

function drawEmoji(ctx: CanvasRenderingContext2D, l: EmojiLayer) {
  ctx.font = `${l.size}px ${EMOJI}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#000";
  // Emoji fonts sit a little high on the middle baseline; nudge down.
  ctx.fillText(l.emoji, 0, l.size * 0.05);
}

function drawImageLayer(ctx: CanvasRenderingContext2D, l: ImageLayer, images: ImageMap) {
  const img = images.get(l.src);
  if (!img) return;
  const h = l.width * l.aspect;
  ctx.drawImage(img, -l.width / 2, -h / 2, l.width, h);
}

export function drawLayer(ctx: CanvasRenderingContext2D, l: Layer, images: ImageMap) {
  if (l.hidden) return;
  ctx.save();
  ctx.translate(l.x, l.y);
  ctx.rotate((l.rotation * Math.PI) / 180);
  ctx.globalAlpha = l.opacity;
  if (l.kind === "text") drawText(ctx, l);
  else if (l.kind === "emoji") drawEmoji(ctx, l);
  else drawImageLayer(ctx, l, images);
  ctx.restore();
}

/* ---------- whole scene ---------- */

export function sceneSize(base: Base, photo: HTMLCanvasElement | null): { w: number; h: number } {
  return outputSize(base, photo ? { w: photo.width, h: photo.height } : null);
}

/**
 * Draw the full picture: background, photo (with blur), then layers bottom to
 * top. `opaque` fills the background even behind a cover photo (for JPEG).
 */
export function drawScene(
  ctx: CanvasRenderingContext2D,
  base: Base,
  photo: HTMLCanvasElement | null,
  layers: Layer[],
  images: ImageMap,
) {
  const { w, h } = sceneSize(base, photo);
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = base.background;
  ctx.fillRect(0, 0, w, h);
  if (photo) {
    const r = placePhoto(photo.width, photo.height, w, h, base.fit, base.panX, base.panY, base.zoom);
    const blur = base.adj.blur * (Math.max(w, h) / 1000);
    if (blur > 0) ctx.filter = `blur(${blur.toFixed(1)}px)`;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(photo, r.x, r.y, r.w, r.h);
    ctx.filter = "none";
  }
  ctx.restore();
  for (const l of layers) drawLayer(ctx, l, images);
}
