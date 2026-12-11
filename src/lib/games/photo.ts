/**
 * Photo helpers for the memory and sliding-puzzle games: load an image file
 * and cut square tiles from it as data URLs. Everything stays in memory.
 */

export function loadImage(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

/** Centre square crop of an image, drawn at `size` px, as a data URL. */
export function squareCrop(img: HTMLImageElement, size = 600): string {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d")!;
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  ctx.drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, size, size);
  return c.toDataURL("image/jpeg", 0.88);
}

/**
 * Cut an image into a `cols` x `rows` grid of square-ish tiles (centre crop to
 * the grid's aspect first). Returns tiles row by row.
 */
export function cutTiles(img: HTMLImageElement, cols: number, rows: number, tilePx = 220): string[] {
  const aspect = cols / rows;
  let sw = img.naturalWidth;
  let sh = sw / aspect;
  if (sh > img.naturalHeight) {
    sh = img.naturalHeight;
    sw = sh * aspect;
  }
  const sx = (img.naturalWidth - sw) / 2;
  const sy = (img.naturalHeight - sh) / 2;
  const tw = sw / cols;
  const th = sh / rows;
  const c = document.createElement("canvas");
  c.width = c.height = tilePx;
  const ctx = c.getContext("2d")!;
  const out: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      ctx.clearRect(0, 0, tilePx, tilePx);
      ctx.drawImage(img, sx + k * tw, sy + r * th, tw, th, 0, 0, tilePx, tilePx);
      out.push(c.toDataURL("image/jpeg", 0.85));
    }
  }
  return out;
}
