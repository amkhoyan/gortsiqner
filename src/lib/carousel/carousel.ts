/**
 * Carousel Maker data model. A deck is a list of slides that share one theme,
 * so every slide of a carousel looks like it belongs to the same post. Text,
 * theme and options persist in localStorage under STORAGE_KEY; uploaded
 * images stay in memory only (they would blow the storage quota).
 */

export const STORAGE_KEY = "bt_social_carousel";

export type FormatId = "portrait" | "square";
export const FORMATS: Record<FormatId, { w: number; h: number }> = {
  portrait: { w: 1080, h: 1350 },
  square: { w: 1080, h: 1080 },
};

export type LayoutId = "cover" | "text" | "list" | "quote" | "photo" | "cta";
export const LAYOUTS: LayoutId[] = ["cover", "text", "list", "quote", "photo", "cta"];

export type FontId = "sans" | "serif" | "display";
export const FONTS: FontId[] = ["display", "sans", "serif"];

export type Align = "left" | "center";
export type BgKind = "solid" | "gradient";

export interface Theme {
  bgKind: BgKind;
  bg: string;
  bg2: string;
  text: string;
  accent: string;
  font: FontId;
  align: Align;
}

export interface Slide {
  id: string;
  layout: LayoutId;
  kicker: string;
  title: string;
  body: string;
  /** In-memory image id (see CarouselImages); not persisted. */
  imageId: string | null;
  /** 0..80, how much the background image is darkened for legible text. */
  overlay: number;
  /** Per-slide background colour; null follows the theme. */
  bgOverride: string | null;
}

export interface Deck {
  format: FormatId;
  theme: Theme;
  slides: Slide[];
  handle: string;
  showHandle: boolean;
  showNumbers: boolean;
  showArrow: boolean;
  showProgress: boolean;
  /** Text size, percent of the default (80..130). */
  textScale: number;
  /** In-memory image id stretched across every slide as one seamless background. */
  panoramaId: string | null;
}

export type TemplateId = "ink" | "paper" | "apricot" | "ocean" | "mint" | "plum";

export interface TemplatePreset {
  id: TemplateId;
  theme: Theme;
}

// content value: fixed template swatches, independent of the app theme.
export const TEMPLATES: TemplatePreset[] = [
  { id: "ink", theme: { bgKind: "solid", bg: "#111827", bg2: "#111827", text: "#f9fafb", accent: "#facc15", font: "display", align: "left" } },
  { id: "paper", theme: { bgKind: "solid", bg: "#f6f1e7", bg2: "#f6f1e7", text: "#1c1917", accent: "#c2410c", font: "serif", align: "left" } },
  { id: "apricot", theme: { bgKind: "gradient", bg: "#9a3412", bg2: "#f59e0b", text: "#fff7ed", accent: "#fde68a", font: "display", align: "center" } },
  { id: "ocean", theme: { bgKind: "gradient", bg: "#0c4a6e", bg2: "#0891b2", text: "#f0f9ff", accent: "#67e8f9", font: "sans", align: "left" } },
  { id: "mint", theme: { bgKind: "solid", bg: "#dcfce7", bg2: "#dcfce7", text: "#14532d", accent: "#16a34a", font: "sans", align: "left" } },
  { id: "plum", theme: { bgKind: "gradient", bg: "#3b0764", bg2: "#be185d", text: "#fdf4ff", accent: "#f9a8d4", font: "display", align: "center" } },
];

let idCounter = 0;
export function newId(prefix = "s"): string {
  idCounter += 1;
  return `${prefix}${Date.now().toString(36)}${idCounter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

export function blankSlide(layout: LayoutId = "text"): Slide {
  return { id: newId(), layout, kicker: "", title: "", body: "", imageId: null, overlay: 40, bgOverride: null };
}

export interface SampleText {
  kicker: string;
  title: string;
  subtitle: string;
  tipTitle: string;
  tipBody: string;
  listTitle: string;
  listBody: string;
  quote: string;
  quoteAuthor: string;
  ctaTitle: string;
  ctaBody: string;
}

/** A five-slide starter deck, written in the UI language. */
export function sampleDeck(text: SampleText): Deck {
  const s = (layout: LayoutId, kicker: string, title: string, body: string): Slide => ({
    ...blankSlide(layout),
    kicker,
    title,
    body,
  });
  return {
    format: "portrait",
    theme: { ...TEMPLATES[0].theme },
    slides: [
      s("cover", text.kicker, text.title, text.subtitle),
      s("text", "01", text.tipTitle, text.tipBody),
      s("list", "02", text.listTitle, text.listBody),
      s("quote", "", text.quoteAuthor, text.quote),
      s("cta", "", text.ctaTitle, text.ctaBody),
    ],
    handle: "@gortsiqner",
    showHandle: true,
    showNumbers: true,
    showArrow: true,
    showProgress: false,
    textScale: 100,
    panoramaId: null,
  };
}

const HEX = /^#[0-9a-f]{6}$/i;
const clamp = (n: unknown, lo: number, hi: number, d: number) =>
  typeof n === "number" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d;
const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const hex = (v: unknown, d: string) => (typeof v === "string" && HEX.test(v) ? v : d);
const oneOf = <T extends string>(v: unknown, list: readonly T[], d: T): T =>
  list.includes(v as T) ? (v as T) : d;

/** Validate anything read back from storage; images are dropped (not persisted). */
export function normalizeDeck(raw: unknown, fallback: Deck): Deck {
  if (!raw || typeof raw !== "object") return fallback;
  const r = raw as Record<string, unknown>;
  const t = (r.theme ?? {}) as Record<string, unknown>;
  const ft = fallback.theme;
  const theme: Theme = {
    bgKind: oneOf(t.bgKind, ["solid", "gradient"] as const, ft.bgKind),
    bg: hex(t.bg, ft.bg),
    bg2: hex(t.bg2, ft.bg2),
    text: hex(t.text, ft.text),
    accent: hex(t.accent, ft.accent),
    font: oneOf(t.font, FONTS, ft.font),
    align: oneOf(t.align, ["left", "center"] as const, ft.align),
  };
  const slides = Array.isArray(r.slides)
    ? r.slides.slice(0, MAX_SLIDES).map((x): Slide => {
        const o = (x ?? {}) as Record<string, unknown>;
        return {
          id: newId(),
          layout: oneOf(o.layout, LAYOUTS, "text"),
          kicker: str(o.kicker),
          title: str(o.title),
          body: str(o.body),
          imageId: null,
          overlay: clamp(o.overlay, 0, 80, 40),
          bgOverride: o.bgOverride == null ? null : hex(o.bgOverride, ft.bg),
        };
      })
    : [];
  return {
    format: oneOf(r.format, ["portrait", "square"] as const, fallback.format),
    theme,
    slides: slides.length ? slides : fallback.slides,
    handle: str(r.handle, fallback.handle),
    showHandle: typeof r.showHandle === "boolean" ? r.showHandle : fallback.showHandle,
    showNumbers: typeof r.showNumbers === "boolean" ? r.showNumbers : fallback.showNumbers,
    showArrow: typeof r.showArrow === "boolean" ? r.showArrow : fallback.showArrow,
    showProgress: typeof r.showProgress === "boolean" ? r.showProgress : fallback.showProgress,
    textScale: clamp(r.textScale, 80, 130, 100),
    panoramaId: null,
  };
}

/** Instagram allows up to 20 items in one carousel post. */
export const MAX_SLIDES = 20;

export function loadDeck(fallback: Deck): Deck {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeDeck(JSON.parse(raw), fallback) : fallback;
  } catch {
    return fallback;
  }
}

export function saveDeck(deck: Deck): void {
  try {
    const { panoramaId: _p, ...rest } = deck;
    void _p;
    const slides = rest.slides.map(({ id: _id, imageId: _img, ...s }) => {
      void _id;
      void _img;
      return s;
    });
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...rest, slides }));
  } catch {
    /* quota or private mode: keep working without saving */
  }
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** Zero-padded file names so slides sort in order: carousel-01.png … */
export function slideFileName(index: number, total: number, base = "carousel"): string {
  const width = Math.max(2, String(total).length);
  return `${base}-${String(index + 1).padStart(width, "0")}.png`;
}

/**
 * Source rectangle of a panorama image for one slide. The image is scaled to
 * cover a strip of `count` slides placed edge to edge, centred, and slide
 * `index` takes its own window of that strip, so neighbours line up exactly.
 */
export function panoramaCrop(
  imgW: number,
  imgH: number,
  slideW: number,
  slideH: number,
  count: number,
  index: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const stripW = slideW * count;
  const scale = Math.max(stripW / imgW, slideH / imgH);
  const visW = stripW / scale;
  const visH = slideH / scale;
  const offX = (imgW - visW) / 2;
  const offY = (imgH - visH) / 2;
  const sw = slideW / scale;
  return { sx: offX + sw * index, sy: offY, sw, sh: visH };
}

/** Source rectangle that makes an image cover a box (centre crop). */
export function coverCrop(imgW: number, imgH: number, boxW: number, boxH: number) {
  const scale = Math.max(boxW / imgW, boxH / imgH);
  const sw = boxW / scale;
  const sh = boxH / scale;
  return { sx: (imgW - sw) / 2, sy: (imgH - sh) / 2, sw, sh };
}

/* ---------- rich text: *word* marks an accent-coloured run ---------- */

export interface Run {
  text: string;
  accent: boolean;
}

/** Split "a *b c* d" into runs; an unmatched * is kept as text. */
export function parseRuns(text: string): Run[] {
  const runs: Run[] = [];
  const re = /\*([^*\n]+)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index), accent: false });
    runs.push({ text: m[1], accent: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) runs.push({ text: text.slice(last), accent: false });
  return runs;
}

export interface Word {
  text: string;
  accent: boolean;
  /** True when a space separates this word from the previous one. */
  space: boolean;
}

export type Line = Word[];

/**
 * Greedy word wrap of one paragraph (no newlines) into lines no wider than
 * maxWidth. A single word wider than the line is placed on its own line.
 */
export function wrapRuns(runs: Run[], maxWidth: number, measure: (s: string) => number): Line[] {
  const words: Word[] = [];
  let pendingSpace = false;
  for (const run of runs) {
    const parts = run.text.split(/(\s+)/);
    for (const p of parts) {
      if (!p) continue;
      if (/^\s+$/.test(p)) {
        pendingSpace = true;
        continue;
      }
      words.push({ text: p, accent: run.accent, space: pendingSpace && words.length > 0 });
      pendingSpace = false;
    }
  }
  const lines: Line[] = [];
  let line: Line = [];
  let width = 0;
  const spaceW = measure(" ");
  for (const w of words) {
    const ww = measure(w.text);
    const add = line.length ? (w.space ? spaceW : 0) + ww : ww;
    if (line.length && width + add > maxWidth && w.space) {
      lines.push(line);
      line = [{ ...w, space: false }];
      width = ww;
    } else {
      line.push(line.length ? w : { ...w, space: false });
      width += add;
    }
  }
  if (line.length) lines.push(line);
  return lines;
}

/** Wrap text with hard line breaks; an empty input line keeps a blank line. */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number): Line[] {
  const out: Line[] = [];
  for (const para of text.split("\n")) {
    const lines = wrapRuns(parseRuns(para), maxWidth, measure);
    if (lines.length) out.push(...lines);
    else out.push([]);
  }
  return out;
}

export function lineWidth(line: Line, measure: (s: string) => number): number {
  let w = 0;
  for (const word of line) w += (word.space ? measure(" ") : 0) + measure(word.text);
  return w;
}

/** Body text of a list slide: one item per non-empty line, leading "-" or "1." stripped. */
export function listItems(body: string): string[] {
  return body
    .split("\n")
    .map((l) => l.trim().replace(/^(?:[-•–]|\*(?=\s)|\d+[.)])\s*/, ""))
    .filter(Boolean);
}
