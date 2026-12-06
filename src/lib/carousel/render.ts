/**
 * Draws one carousel slide on a 2D canvas. The same function feeds the live
 * preview, the thumbnails (at a smaller scale) and the PNG export, so what you
 * see is exactly what gets downloaded.
 *
 * Fonts are self-hosted (public/fonts/carousel, SIL OFL) and registered with
 * the FontFace API by loadCarouselFonts(); Armenian glyphs come from Noto Sans
 * or Noto Serif Armenian, Cyrillic from ResumeSans (shared with the Resume
 * Builder) or Unbounded.
 */

import {
  FORMATS,
  coverCrop,
  lineWidth,
  listItems,
  panoramaCrop,
  wrapText,
  type Deck,
  type FontId,
  type Line,
  type Slide,
} from "./carousel";

export type ImageMap = Map<string, HTMLImageElement>;

const FALLBACK = "CarouselFallback, system-ui, sans-serif";
const FAMILY: Record<FontId, { head: string; body: string; headWeight: number }> = {
  display: { head: `CarouselDisplay, CarouselSans, ${FALLBACK}`, body: `CarouselSans, ${FALLBACK}`, headWeight: 800 },
  sans: { head: `CarouselSans, ${FALLBACK}`, body: `CarouselSans, ${FALLBACK}`, headWeight: 800 },
  serif: { head: `CarouselSerif, ${FALLBACK}`, body: `CarouselSerif, ${FALLBACK}`, headWeight: 700 },
};

const FACES: { family: string; url: string; weight: string; range?: string }[] = [
  { family: "CarouselSans", url: "/fonts/carousel/NotoSansArmenian-armenian.woff2", weight: "100 900", range: "U+0308, U+0530-058F, U+2010, U+2024, U+25CC, U+FB13-FB17" },
  { family: "CarouselSans", url: "/fonts/carousel/NotoSansArmenian-latin.woff2", weight: "100 900", range: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212" },
  { family: "CarouselSerif", url: "/fonts/carousel/NotoSerifArmenian-armenian.woff2", weight: "100 900", range: "U+0308, U+0530-058F, U+2010, U+2024, U+25CC, U+FB13-FB17" },
  { family: "CarouselSerif", url: "/fonts/carousel/NotoSerifArmenian-latin.woff2", weight: "100 900", range: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212" },
  { family: "CarouselDisplay", url: "/fonts/carousel/Unbounded-latin.woff2", weight: "200 900", range: "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212" },
  { family: "CarouselDisplay", url: "/fonts/carousel/Unbounded-cyrillic.woff2", weight: "200 900", range: "U+0301, U+0400-045F, U+0490-0491, U+04B0-04B1, U+2116" },
  { family: "CarouselFallback", url: "/fonts/resume/ResumeSans-Regular.ttf", weight: "400" },
  { family: "CarouselFallback", url: "/fonts/resume/ResumeSans-Bold.ttf", weight: "700" },
];

let fontsPromise: Promise<void> | null = null;

/** Register and load every carousel font once; resolves even if some fail. */
export function loadCarouselFonts(): Promise<void> {
  if (fontsPromise) return fontsPromise;
  if (typeof document === "undefined" || typeof FontFace === "undefined") return Promise.resolve();
  fontsPromise = Promise.allSettled(
    FACES.map(async (f) => {
      const face = new FontFace(f.family, `url(${f.url})`, {
        weight: f.weight,
        ...(f.range ? { unicodeRange: f.range } : {}),
        display: "block",
      });
      await face.load();
      document.fonts.add(face);
    }),
  ).then(() => undefined);
  return fontsPromise;
}

/* ---------- colour helpers ---------- */

function rgba(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/* ---------- text ---------- */

interface TextStyle {
  family: string;
  weight: number;
  size: number;
  lineHeight: number;
  color: string;
  accent: string;
}

function setFont(ctx: CanvasRenderingContext2D, st: TextStyle) {
  ctx.font = `${st.weight} ${Math.round(st.size)}px ${st.family}`;
}

function measurer(ctx: CanvasRenderingContext2D) {
  const cache = new Map<string, number>();
  return (s: string) => {
    let w = cache.get(s);
    if (w === undefined) {
      w = ctx.measureText(s).width;
      cache.set(s, w);
    }
    return w;
  };
}

interface Block {
  lines: Line[];
  style: TextStyle;
  height: number;
}

/**
 * Wrap text at the largest size (from st.size down to minSize) whose block
 * fits in maxH. Long words still wrap onto their own line.
 */
function fitBlock(ctx: CanvasRenderingContext2D, text: string, st: TextStyle, maxW: number, maxH: number, minSize: number): Block {
  let size = st.size;
  for (;;) {
    const style = { ...st, size };
    setFont(ctx, style);
    const m = measurer(ctx);
    const lines = wrapText(text, maxW, m);
    const widest = Math.max(0, ...lines.map((l) => lineWidth(l, m)));
    const height = lines.length * size * st.lineHeight;
    if ((height <= maxH && widest <= maxW) || size <= minSize) return { lines, style, height };
    size = Math.max(minSize, size - Math.max(2, size * 0.06));
  }
}

function drawBlock(ctx: CanvasRenderingContext2D, block: Block, x: number, y: number, maxW: number, align: "left" | "center") {
  const st = block.style;
  setFont(ctx, st);
  const m = measurer(ctx);
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  const lh = st.size * st.lineHeight;
  // Baseline sits about 0.8 em under the top of a line box (ascender share).
  let base = y + (lh - st.size) / 2 + st.size * 0.82;
  for (const line of block.lines) {
    let cx = align === "center" ? x + (maxW - lineWidth(line, m)) / 2 : x;
    for (const word of line) {
      if (word.space) cx += m(" ");
      ctx.fillStyle = word.accent ? st.accent : st.color;
      ctx.fillText(word.text, cx, base);
      cx += m(word.text);
    }
    base += lh;
  }
}

/* ---------- background ---------- */

function drawBackground(ctx: CanvasRenderingContext2D, deck: Deck, slide: Slide, index: number, W: number, H: number, images: ImageMap): boolean {
  const th = deck.theme;
  const n = deck.slides.length;
  if (slide.bgOverride) {
    ctx.fillStyle = slide.bgOverride;
    ctx.fillRect(0, 0, W, H);
  } else if (th.bgKind === "gradient") {
    // One gradient across the whole deck, so the colours flow from slide to slide.
    const g = ctx.createLinearGradient(-index * W, 0, (n - index) * W, H);
    g.addColorStop(0, th.bg);
    g.addColorStop(1, th.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  } else {
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);
  }

  const pano = deck.panoramaId ? images.get(deck.panoramaId) : undefined;
  const own = slide.imageId ? images.get(slide.imageId) : undefined;
  let hasImage = false;
  if (own && own.naturalWidth) {
    const c = coverCrop(own.naturalWidth, own.naturalHeight, W, H);
    ctx.drawImage(own, c.sx, c.sy, c.sw, c.sh, 0, 0, W, H);
    hasImage = true;
  } else if (pano && pano.naturalWidth) {
    const c = panoramaCrop(pano.naturalWidth, pano.naturalHeight, W, H, n, index);
    ctx.drawImage(pano, c.sx, c.sy, c.sw, c.sh, 0, 0, W, H);
    hasImage = true;
  }
  // Darken only behind text: a slide with no text (a plain panorama piece) stays untouched.
  const hasText = Boolean(slide.kicker.trim() || slide.title.trim() || slide.body.trim());
  if (hasImage && hasText && slide.layout !== "photo" && slide.overlay > 0) {
    ctx.fillStyle = `rgba(0, 0, 0, ${slide.overlay / 100})`;
    ctx.fillRect(0, 0, W, H);
  }
  return hasImage;
}

/* ---------- chrome: numbers, handle, arrow, progress ---------- */

function drawArrow(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x - 52, y);
  ctx.lineTo(x, y);
  ctx.moveTo(x - 18, y - 18);
  ctx.lineTo(x, y);
  ctx.lineTo(x - 18, y + 18);
  ctx.stroke();
  ctx.restore();
}

function drawChrome(ctx: CanvasRenderingContext2D, deck: Deck, index: number, W: number, H: number, P: number) {
  const th = deck.theme;
  const fam = FAMILY[th.font];
  const n = deck.slides.length;
  const muted = rgba(th.text, 0.72);
  ctx.textBaseline = "middle";
  if (deck.showNumbers && n > 1) {
    ctx.font = `600 30px ${fam.body}`;
    ctx.fillStyle = muted;
    ctx.textAlign = "right";
    ctx.fillText(`${index + 1}/${n}`, W - P, P * 0.8);
  }
  const bottom = H - P * 0.8;
  if (deck.showHandle && deck.handle.trim()) {
    ctx.font = `600 30px ${fam.body}`;
    ctx.fillStyle = muted;
    ctx.textAlign = "left";
    ctx.fillText(deck.handle.trim(), P, bottom);
  }
  if (deck.showArrow && index < n - 1) drawArrow(ctx, W - P, bottom, th.accent);
  if (deck.showProgress && n > 1) {
    const y = H - 18;
    ctx.fillStyle = rgba(th.text, 0.18);
    ctx.fillRect(0, y, W, 18);
    ctx.fillStyle = th.accent;
    ctx.fillRect(0, y, (W * (index + 1)) / n, 18);
  }
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

/* ---------- layouts ---------- */

export function renderSlide(ctx: CanvasRenderingContext2D, deck: Deck, index: number, images: ImageMap, scale = 1): void {
  const { w: W, h: H } = FORMATS[deck.format];
  const slide = deck.slides[index];
  if (!slide) return;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const hasImage = drawBackground(ctx, deck, slide, index, W, H, images);

  const th = deck.theme;
  const fam = FAMILY[th.font];
  const k = deck.textScale / 100;
  const P = 96;
  const top = 170;
  const bottomEdge = H - 170;
  const boxW = W - P * 2;
  const boxH = bottomEdge - top;
  const align = slide.layout === "cta" || slide.layout === "quote" ? "center" : th.align;
  const headSt = (size: number): TextStyle => ({ family: fam.head, weight: fam.headWeight, size: size * k, lineHeight: 1.12, color: th.text, accent: th.accent });
  const bodySt = (size: number): TextStyle => ({ family: fam.body, weight: 400, size: size * k, lineHeight: 1.42, color: rgba(th.text, 0.88), accent: th.accent });
  const kickSt = (size: number): TextStyle => ({ family: fam.body, weight: 700, size: size * k, lineHeight: 1.3, color: th.accent, accent: th.accent });

  const stack: { block: Block; gap: number; x?: number; w?: number }[] = [];
  const gapK = 28 * k;

  if (slide.layout === "photo") {
    // Text sits low on a dark fade so it reads over any photo.
    if (hasImage) {
      const g = ctx.createLinearGradient(0, H * 0.35, 0, H);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, `rgba(0,0,0,${Math.min(0.9, 0.35 + slide.overlay / 100)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    const parts: Block[] = [];
    if (slide.kicker.trim()) parts.push(fitBlock(ctx, slide.kicker, kickSt(32), boxW, boxH * 0.15, 20));
    if (slide.title.trim()) parts.push(fitBlock(ctx, slide.title, headSt(76), boxW, boxH * 0.35, 36));
    if (slide.body.trim()) parts.push(fitBlock(ctx, slide.body, bodySt(38), boxW, boxH * 0.25, 22));
    const total = parts.reduce((a, b) => a + b.height, 0) + gapK * Math.max(0, parts.length - 1);
    let y = bottomEdge - total;
    for (const b of parts) {
      drawBlock(ctx, b, P, y, boxW, align);
      y += b.height + gapK;
    }
    drawChrome(ctx, deck, index, W, H, P);
    return;
  }

  if (slide.layout === "quote") {
    const quote = fitBlock(ctx, slide.body || " ", { ...headSt(60), weight: th.font === "display" ? 600 : fam.headWeight }, boxW, boxH * 0.6, 28);
    const author = slide.title.trim() ? fitBlock(ctx, `— ${slide.title.trim()}`, kickSt(34), boxW, boxH * 0.12, 20) : null;
    const markH = 150 * k;
    const total = markH + quote.height + (author ? gapK * 1.5 + author.height : 0);
    let y = top + (boxH - total) / 2;
    ctx.font = `700 ${Math.round(240 * k)}px CarouselSerif, ${FALLBACK}`;
    ctx.fillStyle = th.accent;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillText("“", W / 2, y + 190 * k);
    y += markH;
    drawBlock(ctx, quote, P, y, boxW, "center");
    y += quote.height;
    if (author) drawBlock(ctx, author, P, y + gapK * 1.5, boxW, "center");
    drawChrome(ctx, deck, index, W, H, P);
    return;
  }

  if (slide.kicker.trim()) stack.push({ block: fitBlock(ctx, slide.kicker, kickSt(slide.layout === "cover" ? 34 : 36), boxW, boxH * 0.12, 20), gap: gapK * 0.8 });

  if (slide.layout === "cover") {
    if (slide.title.trim()) stack.push({ block: fitBlock(ctx, slide.title, headSt(112), boxW, boxH * 0.62, 44), gap: gapK * 1.3 });
    if (slide.body.trim()) stack.push({ block: fitBlock(ctx, slide.body, bodySt(42), boxW, boxH * 0.25, 24), gap: 0 });
  } else if (slide.layout === "cta") {
    if (slide.title.trim()) stack.push({ block: fitBlock(ctx, slide.title, headSt(92), boxW, boxH * 0.45, 40), gap: gapK * 1.2 });
    if (slide.body.trim()) stack.push({ block: fitBlock(ctx, slide.body, bodySt(42), boxW, boxH * 0.3, 24), gap: 0 });
  } else if (slide.layout === "text") {
    if (slide.title.trim()) stack.push({ block: fitBlock(ctx, slide.title, headSt(88), boxW, boxH * 0.4, 36), gap: gapK * 1.2 });
    if (slide.body.trim()) {
      const used = stack.reduce((a, s) => a + s.block.height + s.gap, 0);
      stack.push({ block: fitBlock(ctx, slide.body, bodySt(48), boxW, Math.max(120, boxH - used), 22), gap: 0 });
    }
  } else if (slide.layout === "list") {
    if (slide.title.trim()) stack.push({ block: fitBlock(ctx, slide.title, headSt(84), boxW, boxH * 0.3, 34), gap: gapK * 1.6 });
  }

  // List items: accent number + wrapped text, shrunk together until they fit.
  let listBlocks: Block[] = [];
  let numW = 0;
  let itemGap = 0;
  let numStyle: TextStyle | null = null;
  if (slide.layout === "list") {
    const items = listItems(slide.body);
    const used = stack.reduce((a, s) => a + s.block.height + s.gap, 0);
    const avail = Math.max(160, boxH - used);
    let size = 48;
    for (;;) {
      numStyle = { ...headSt(size), color: th.accent };
      setFont(ctx, numStyle);
      numW = ctx.measureText("00").width + size * 0.7;
      itemGap = size * k * 0.7;
      const st = bodySt(size);
      listBlocks = items.map((it) => fitBlock(ctx, it, st, boxW - numW, Infinity, st.size));
      const total = listBlocks.reduce((a, b) => a + b.height, 0) + itemGap * Math.max(0, items.length - 1);
      if (total <= avail || size <= 22) break;
      size -= 2;
    }
  }

  const listH = listBlocks.reduce((a, b) => a + b.height, 0) + itemGap * Math.max(0, listBlocks.length - 1);
  let pillH = 0;
  let pillW = 0;
  const handle = deck.handle.trim();
  if (slide.layout === "cta" && handle) {
    ctx.font = `700 ${Math.round(38 * k)}px ${fam.body}`;
    pillW = ctx.measureText(handle).width + 80 * k;
    pillH = 88 * k;
  }
  const stackH = stack.reduce((a, s) => a + s.block.height + s.gap, 0) + listH + (pillH ? gapK * 2 + pillH : 0);
  // Optically centred: a little above the middle reads better than dead centre.
  let y = top + Math.max(0, (boxH - stackH) * 0.45);

  for (const s of stack) {
    drawBlock(ctx, s.block, P, y, boxW, align);
    y += s.block.height + s.gap;
  }

  if (slide.layout === "list" && numStyle) {
    listBlocks.forEach((b, i) => {
      const num = String(i + 1).padStart(2, "0");
      setFont(ctx, { ...numStyle!, size: b.style.size });
      ctx.fillStyle = th.accent;
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
      const lh = b.style.size * b.style.lineHeight;
      ctx.fillText(num, P, y + (lh - b.style.size) / 2 + b.style.size * 0.82);
      drawBlock(ctx, b, P + numW, y, boxW - numW, "left");
      y += b.height + itemGap;
    });
  }

  if (pillH) {
    y += gapK * 2;
    const x = W / 2 - pillW / 2;
    ctx.fillStyle = th.accent;
    ctx.beginPath();
    ctx.roundRect(x, y, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.font = `700 ${Math.round(38 * k)}px ${fam.body}`;
    ctx.fillStyle = slide.bgOverride ?? th.bg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(handle, W / 2, y + pillH / 2 + 2);
  }

  drawChrome(ctx, deck, index, W, H, P);
}

/** Render a slide at full size and return it as a PNG blob. */
export async function slideToBlob(deck: Deck, index: number, images: ImageMap): Promise<Blob> {
  const { w, h } = FORMATS[deck.format];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  renderSlide(ctx, deck, index, images, 1);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed"))), "image/png"),
  );
}
