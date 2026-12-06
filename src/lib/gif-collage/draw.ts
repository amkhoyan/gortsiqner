import { cellStates, type CollageAnimation, type CollageLayout } from "./plan";

export interface CollageStyle {
  width: number;
  height: number;
  gap: number;
  radius: number;
  background: string;
  caption: string;
  captionColor: string;
}

/** Height of the caption band for a given canvas, 0 when there is no caption. */
export function captionBand(style: CollageStyle): number {
  return style.caption.trim() ? Math.round(style.height * 0.14) : 0;
}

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

function drawCover(ctx: CanvasRenderingContext2D, img: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, h: number) {
  const iw = (img as HTMLImageElement).naturalWidth || img.width;
  const ih = (img as HTMLImageElement).naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}

function fitCaption(ctx: CanvasRenderingContext2D, text: string, maxW: number, size: number): number {
  let s = size;
  for (; s > 10; s -= 2) {
    ctx.font = `700 ${s}px system-ui, "Noto Sans Armenian", "Segoe UI", sans-serif`;
    if (ctx.measureText(text).width <= maxW) break;
  }
  return s;
}

/** Draw one moment of the collage animation. */
export function drawCollageFrame(
  ctx: CanvasRenderingContext2D,
  images: HTMLImageElement[],
  layout: CollageLayout,
  animation: CollageAnimation,
  step: number,
  phase: number,
  style: CollageStyle,
) {
  const { width: W, height: H, gap, radius } = style;
  ctx.save();
  ctx.fillStyle = style.background;
  ctx.fillRect(0, 0, W, H);

  const band = captionBand(style);
  const areaH = H - band;
  const cw = (W - gap * (layout.cols + 1)) / layout.cols;
  const ch = (areaH - gap * (layout.rows + 1)) / layout.rows;
  const states = cellStates(animation, step, phase, images.length, layout.cells.length);

  layout.cells.forEach((cell, i) => {
    const st = states[i];
    if (!st || st.photo < 0 || st.alpha <= 0) return;
    const x0 = gap + cell.c * (cw + gap);
    const y0 = gap + cell.r * (ch + gap);
    const w0 = cell.cs * cw + (cell.cs - 1) * gap;
    const h0 = cell.rs * ch + (cell.rs - 1) * gap;
    const w = w0 * st.scale;
    const h = h0 * st.scale;
    const x = x0 + (w0 - w) / 2;
    const y = y0 + (h0 - h) / 2;

    ctx.save();
    ctx.globalAlpha = st.alpha;
    roundRect(ctx, x, y, w, h, radius * st.scale);
    ctx.clip();
    if (st.prevPhoto >= 0 && st.mix < 1) {
      drawCover(ctx, images[st.prevPhoto], x, y, w, h);
      ctx.globalAlpha = st.alpha * st.mix;
    }
    drawCover(ctx, images[st.photo], x, y, w, h);
    ctx.restore();
  });

  if (band > 0) {
    const text = style.caption.trim();
    const size = fitCaption(ctx, text, W - gap * 2 - 16, Math.round(band * 0.5));
    ctx.font = `700 ${size}px system-ui, "Noto Sans Armenian", "Segoe UI", sans-serif`;
    ctx.fillStyle = style.captionColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, W / 2, H - band / 2 - gap / 2);
  }
  ctx.restore();
}
