/**
 * Image Editor data model: a base photo (with filters, rotation, flip and an
 * optional output size) plus a stack of text, emoji and image layers.
 *
 * Everything here is pure so it can be unit tested; drawing lives in
 * render.ts. Layer positions are in output-canvas pixels and refer to the
 * layer's centre, so rotation and scaling happen around the middle.
 */

export type FontId = "sans" | "serif" | "display" | "impact" | "mono" | "hand";
export const FONT_IDS: FontId[] = ["sans", "serif", "display", "impact", "mono", "hand"];

export type Align = "left" | "center" | "right";

export interface TextStyle {
  font: FontId;
  weight: number; // 400 | 700 | 900
  italic: boolean;
  size: number; // px in output pixels
  align: Align;
  lineHeight: number; // multiple of size
  letterSpacing: number; // em fraction (0.1 = 10% of size)
  uppercase: boolean;
  fill: "solid" | "gradient";
  color: string;
  color2: string; // gradient end
  gradientAngle: number; // degrees, 90 = top to bottom
  outlineWidth: number; // px at size 100 (scaled with size)
  outlineColor: string;
  shadow: boolean;
  shadowColor: string;
  shadowBlur: number; // at size 100
  shadowX: number; // at size 100
  shadowY: number;
  glow: number; // 0 = off; blur at size 100
  glowColor: string;
  box: boolean;
  boxColor: string;
  boxOpacity: number; // 0..1
  boxPadding: number; // em fraction
  boxRadius: number; // em fraction
}

interface LayerBase {
  id: string;
  x: number;
  y: number;
  rotation: number; // degrees
  opacity: number; // 0..1
  hidden?: boolean;
}

export interface TextLayer extends LayerBase {
  kind: "text";
  text: string;
  style: TextStyle;
}

export interface EmojiLayer extends LayerBase {
  kind: "emoji";
  emoji: string;
  size: number; // px
}

export interface ImageLayer extends LayerBase {
  kind: "image";
  src: string; // object URL
  width: number; // drawn width in px
  aspect: number; // natural height / width
}

export type Layer = TextLayer | EmojiLayer | ImageLayer;

export interface Adjustments {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  warmth: number; // -100..100
  fade: number; // 0..100
  vignette: number; // 0..100
  blur: number; // 0..20 px at 1000px width
  grayscale: boolean;
  sepia: number; // 0..100
}

export const NO_ADJUSTMENTS: Adjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  warmth: 0,
  fade: 0,
  vignette: 0,
  blur: 0,
  grayscale: false,
  sepia: 0,
};

export type FilterId = "none" | "vivid" | "warm" | "cool" | "bw" | "noir" | "vintage" | "fade" | "drama";
export const FILTERS: { id: FilterId; adj: Partial<Adjustments> }[] = [
  { id: "none", adj: {} },
  { id: "vivid", adj: { contrast: 15, saturation: 35 } },
  { id: "warm", adj: { warmth: 35, saturation: 10, brightness: 5 } },
  { id: "cool", adj: { warmth: -35, contrast: 5 } },
  { id: "bw", adj: { grayscale: true, contrast: 10 } },
  { id: "noir", adj: { grayscale: true, contrast: 45, brightness: -10, vignette: 50 } },
  { id: "vintage", adj: { sepia: 45, fade: 25, contrast: -10, vignette: 30 } },
  { id: "fade", adj: { fade: 40, saturation: -20, brightness: 5 } },
  { id: "drama", adj: { contrast: 40, saturation: -15, vignette: 60, brightness: -5 } },
];

export function filterAdjustments(id: FilterId): Adjustments {
  const f = FILTERS.find((x) => x.id === id) ?? FILTERS[0];
  return { ...NO_ADJUSTMENTS, ...f.adj };
}

export type SizeId = "original" | "square" | "portrait" | "story" | "landscape" | "wide";
export const SIZES: { id: SizeId; w: number; h: number }[] = [
  { id: "original", w: 0, h: 0 },
  { id: "square", w: 1080, h: 1080 },
  { id: "portrait", w: 1080, h: 1350 },
  { id: "story", w: 1080, h: 1920 },
  { id: "landscape", w: 1920, h: 1080 },
  { id: "wide", w: 1200, h: 630 },
];

export type Fit = "cover" | "contain";

export interface Base {
  /** Rotation of the photo in quarter turns (0..3). */
  quarter: number;
  flipH: boolean;
  flipV: boolean;
  adj: Adjustments;
  filter: FilterId;
  size: SizeId;
  fit: Fit;
  /** Background behind a "contain" photo or a blank canvas. */
  background: string;
  /** Pan of a "cover" photo, -1..1 on each axis (0 = centred). */
  panX: number;
  panY: number;
  zoom: number; // 1..3, cover only
}

export const DEFAULT_BASE: Base = {
  quarter: 0,
  flipH: false,
  flipV: false,
  adj: NO_ADJUSTMENTS,
  filter: "none",
  size: "original",
  fit: "cover",
  background: "#111827",
  panX: 0,
  panY: 0,
  zoom: 1,
};

/** Longest side we keep for the source photo; keeps editing smooth. */
export const MAX_SOURCE = 4096;

export function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}

/** Size of the photo after quarter-turn rotation. */
export function rotatedSize(w: number, h: number, quarter: number): { w: number; h: number } {
  return quarter % 2 === 1 ? { w: h, h: w } : { w, h };
}

/** Output canvas size for a base and a (rotated) photo size. */
export function outputSize(base: Base, photo: { w: number; h: number } | null): { w: number; h: number } {
  const preset = SIZES.find((s) => s.id === base.size);
  if (preset && preset.w > 0) return { w: preset.w, h: preset.h };
  if (photo) return { w: photo.w, h: photo.h };
  return { w: 1080, h: 1080 };
}

/**
 * Where to draw a photo of size (pw, ph) on a canvas (cw, ch). "cover" fills
 * the canvas (pan picks which part stays visible, zoom crops tighter);
 * "contain" fits the whole photo inside.
 */
export function placePhoto(
  pw: number,
  ph: number,
  cw: number,
  ch: number,
  fit: Fit,
  panX = 0,
  panY = 0,
  zoom = 1,
): { x: number; y: number; w: number; h: number } {
  const scale = fit === "cover" ? Math.max(cw / pw, ch / ph) * Math.max(1, zoom) : Math.min(cw / pw, ch / ph);
  const w = pw * scale;
  const h = ph * scale;
  const slackX = Math.max(0, w - cw) / 2;
  const slackY = Math.max(0, h - ch) / 2;
  const x = (cw - w) / 2 + (fit === "cover" ? -clamp(panX, -1, 1) * slackX : 0);
  const y = (ch - h) / 2 + (fit === "cover" ? -clamp(panY, -1, 1) * slackY : 0);
  return { x, y, w, h };
}

/* ---------- pixel adjustments ---------- */

/**
 * Apply colour adjustments in place to RGBA pixels. Blur and vignette are not
 * per-pixel colour ops, so vignette is applied here (needs w/h) and blur is
 * left to the canvas filter in render.ts.
 */
export function applyAdjustments(data: Uint8ClampedArray, w: number, h: number, adj: Adjustments): void {
  const b = adj.brightness * 1.28; // -128..128
  const c = clamp(adj.contrast, -99, 100) * 2.55;
  const cf = (259 * (c + 255)) / (255 * (259 - c));
  const sat = 1 + adj.saturation / 100;
  const warm = adj.warmth * 0.4; // up to ±40 levels
  const fade = adj.fade / 100;
  const sepia = adj.sepia / 100;
  const vig = adj.vignette / 100;
  const cx = w / 2;
  const cy = h / 2;
  const maxD = Math.hypot(cx, cy) || 1;
  const identity =
    !b && !c && sat === 1 && !warm && !fade && !sepia && !vig && !adj.grayscale;
  if (identity) return;

  for (let i = 0, p = 0; i < data.length; i += 4, p++) {
    let r = data[i];
    let g = data[i + 1];
    let bl = data[i + 2];

    if (b) {
      r += b;
      g += b;
      bl += b;
    }
    if (c) {
      r = cf * (r - 128) + 128;
      g = cf * (g - 128) + 128;
      bl = cf * (bl - 128) + 128;
    }
    const lum = 0.299 * r + 0.587 * g + 0.114 * bl;
    if (adj.grayscale) {
      r = g = bl = lum;
    } else if (sat !== 1) {
      r = lum + (r - lum) * sat;
      g = lum + (g - lum) * sat;
      bl = lum + (bl - lum) * sat;
    }
    if (sepia) {
      const sr = 0.393 * r + 0.769 * g + 0.189 * bl;
      const sg = 0.349 * r + 0.686 * g + 0.168 * bl;
      const sb = 0.272 * r + 0.534 * g + 0.131 * bl;
      r += (sr - r) * sepia;
      g += (sg - g) * sepia;
      bl += (sb - bl) * sepia;
    }
    if (warm) {
      r += warm;
      bl -= warm;
    }
    if (fade) {
      // Lift the blacks and soften the whites, like a matte print.
      r = r * (1 - fade * 0.35) + 255 * fade * 0.18;
      g = g * (1 - fade * 0.35) + 255 * fade * 0.18;
      bl = bl * (1 - fade * 0.35) + 255 * fade * 0.18;
    }
    if (vig) {
      const px = p % w;
      const py = (p - px) / w;
      const d = Math.hypot(px - cx, py - cy) / maxD;
      const k = 1 - vig * Math.pow(Math.max(0, d - 0.35) / 0.65, 2) * 0.85;
      r *= k;
      g *= k;
      bl *= k;
    }
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = bl;
  }
}

/* ---------- geometry ---------- */

/** Rotate point (px, py) around (cx, cy) by -deg, i.e. into the layer's own frame. */
export function toLocal(px: number, py: number, layer: { x: number; y: number; rotation: number }): { x: number; y: number } {
  const a = (-layer.rotation * Math.PI) / 180;
  const dx = px - layer.x;
  const dy = py - layer.y;
  return { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
}

/** True if canvas point (px, py) falls inside a layer box of size (w, h). */
export function hitsBox(px: number, py: number, layer: { x: number; y: number; rotation: number }, w: number, h: number, slack = 0): boolean {
  const p = toLocal(px, py, layer);
  return Math.abs(p.x) <= w / 2 + slack && Math.abs(p.y) <= h / 2 + slack;
}

/** Snap an angle to 0/45/90… when within `tol` degrees, else return it unchanged. */
export function snapAngle(deg: number, tol = 4): number {
  const n = ((deg % 360) + 540) % 360 - 180; // -180..180
  const nearest = Math.round(n / 45) * 45;
  return Math.abs(n - nearest) <= tol ? nearest || 0 : Math.round(n * 10) / 10;
}

/* ---------- text presets ---------- */

export const DEFAULT_TEXT_STYLE: TextStyle = {
  font: "sans",
  weight: 900,
  italic: false,
  size: 96,
  align: "center",
  lineHeight: 1.15,
  letterSpacing: 0,
  uppercase: false,
  fill: "solid",
  color: "#ffffff",
  color2: "#f472b6",
  gradientAngle: 90,
  outlineWidth: 0,
  outlineColor: "#000000",
  shadow: true,
  shadowColor: "#000000",
  shadowBlur: 12,
  shadowX: 0,
  shadowY: 4,
  glow: 0,
  glowColor: "#22d3ee",
  box: false,
  boxColor: "#000000",
  boxOpacity: 0.6,
  boxPadding: 0.3,
  boxRadius: 0.25,
};

export type TextPresetId = "clean" | "meme" | "neon" | "gradient" | "label" | "retro" | "outline" | "elegant";

const OFF = { shadow: false, glow: 0, box: false, outlineWidth: 0, fill: "solid" as const };

export const TEXT_PRESETS: { id: TextPresetId; style: Partial<TextStyle> }[] = [
  { id: "clean", style: { ...OFF, font: "sans", weight: 900, color: "#ffffff", shadow: true, shadowColor: "#000000", shadowBlur: 12, shadowX: 0, shadowY: 4, uppercase: false, letterSpacing: 0, italic: false } },
  { id: "meme", style: { ...OFF, font: "impact", weight: 400, color: "#ffffff", outlineWidth: 10, outlineColor: "#000000", uppercase: true, letterSpacing: 0, italic: false } },
  { id: "neon", style: { ...OFF, font: "display", weight: 700, color: "#ecfeff", glow: 40, glowColor: "#22d3ee", uppercase: false, letterSpacing: 0.02, italic: false } },
  { id: "gradient", style: { ...OFF, font: "display", weight: 900, fill: "gradient", color: "#facc15", color2: "#ec4899", gradientAngle: 90, shadow: true, shadowColor: "#00000088", shadowBlur: 16, shadowX: 0, shadowY: 6, uppercase: true, letterSpacing: 0, italic: false } },
  { id: "label", style: { ...OFF, font: "sans", weight: 700, color: "#111827", box: true, boxColor: "#facc15", boxOpacity: 1, boxPadding: 0.35, boxRadius: 0.2, uppercase: false, letterSpacing: 0, italic: false } },
  { id: "retro", style: { ...OFF, font: "display", weight: 900, color: "#fde047", shadow: true, shadowColor: "#dc2626", shadowBlur: 0, shadowX: 8, shadowY: 8, outlineWidth: 4, outlineColor: "#1f2937", uppercase: true, letterSpacing: 0.02, italic: false } },
  { id: "outline", style: { ...OFF, font: "sans", weight: 900, color: "#ffffff00", outlineWidth: 6, outlineColor: "#ffffff", uppercase: true, letterSpacing: 0.04, italic: false } },
  { id: "elegant", style: { ...OFF, font: "serif", weight: 400, italic: true, color: "#fff7ed", shadow: true, shadowColor: "#00000066", shadowBlur: 20, shadowX: 0, shadowY: 2, uppercase: false, letterSpacing: 0.01 } },
];

export function applyPreset(style: TextStyle, id: TextPresetId): TextStyle {
  const p = TEXT_PRESETS.find((x) => x.id === id);
  return p ? { ...style, ...p.style } : style;
}

/* ---------- emoji ---------- */

export type EmojiGroupId = "faces" | "hearts" | "hands" | "fun" | "nature" | "food" | "places" | "symbols";
export const EMOJI_GROUPS: { id: EmojiGroupId; items: string[] }[] = [
  { id: "faces", items: ["😀", "😂", "🤣", "😊", "😍", "🥰", "😘", "😎", "🤩", "🥳", "😜", "🤪", "😏", "🙃", "😇", "🤔", "🤫", "🫣", "😴", "🥺", "😢", "😭", "😤", "😡", "🤯", "😱", "🥶", "🥵", "🤮", "🤡", "👻", "💀", "👽", "🤖", "😺", "🙈"] },
  { id: "hearts", items: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💖", "💘", "💝", "💕", "💞", "💓", "💗", "❤️‍🔥", "💔", "💋", "💌"] },
  { id: "hands", items: ["👍", "👎", "👏", "🙌", "🙏", "🤝", "✌️", "🤞", "🤟", "🤘", "👌", "🤌", "👉", "👈", "👆", "👇", "☝️", "✋", "👋", "💪", "✍️", "🫶", "👀", "🫵"] },
  { id: "fun", items: ["🔥", "✨", "⭐", "🌟", "💫", "⚡", "💥", "💯", "🎉", "🎊", "🎈", "🎁", "🏆", "🥇", "👑", "💎", "💰", "🚀", "🎯", "📌", "📍", "🔔", "💡", "📸", "🎬", "🎵", "🎤", "🎧", "🎮", "⚽"] },
  { id: "nature", items: ["🌸", "🌹", "🌻", "🌷", "🌼", "🍀", "🌿", "🌴", "🌵", "🍁", "🍂", "🌈", "☀️", "🌙", "⛅", "❄️", "🌊", "🏔️", "🐶", "🐱", "🦊", "🐻", "🐼", "🦁", "🐸", "🦋", "🐝", "🦄", "🐬", "🐢"] },
  { id: "food", items: ["☕", "🍵", "🍷", "🥂", "🍾", "🍺", "🍹", "🍕", "🍔", "🍟", "🌮", "🍣", "🍜", "🍰", "🎂", "🧁", "🍩", "🍪", "🍫", "🍦", "🍓", "🍒", "🍑", "🍉", "🍇", "🥑", "🍋", "🍎", "🥐", "🧀"] },
  { id: "places", items: ["🇦🇲", "🏔️", "⛪", "🏛️", "🏙️", "🌆", "🌃", "🏖️", "🏝️", "⛺", "✈️", "🚗", "🚲", "⛵", "🗺️", "🧳", "🏠", "🎡", "🗼", "🗽"] },
  { id: "symbols", items: ["✅", "❌", "⚠️", "❓", "❗", "💬", "💭", "🆕", "🆓", "🔝", "🔴", "🟠", "🟡", "🟢", "🔵", "🟣", "⚫", "⚪", "➡️", "⬅️", "⬆️", "⬇️", "↗️", "🔄", "➕", "➖", "♻️", "©️", "™️", "🔞"] },
];

let seq = 0;
export function newId(prefix = "l"): string {
  seq += 1;
  return `${prefix}${Date.now().toString(36)}${seq}`;
}

export function makeText(text: string, x: number, y: number, canvasW: number, style: Partial<TextStyle> = {}): TextLayer {
  return {
    id: newId("t"),
    kind: "text",
    text,
    x,
    y,
    rotation: 0,
    opacity: 1,
    style: { ...DEFAULT_TEXT_STYLE, size: Math.round(canvasW / 11), ...style },
  };
}

export function makeEmoji(emoji: string, x: number, y: number, canvasW: number): EmojiLayer {
  return { id: newId("e"), kind: "emoji", emoji, x, y, rotation: 0, opacity: 1, size: Math.round(canvasW / 6) };
}
