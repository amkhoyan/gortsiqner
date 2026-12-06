import { describe, expect, it } from "vitest";
import {
  DEFAULT_BASE,
  NO_ADJUSTMENTS,
  applyAdjustments,
  applyPreset,
  DEFAULT_TEXT_STYLE,
  filterAdjustments,
  hitsBox,
  outputSize,
  placePhoto,
  rotatedSize,
  snapAngle,
} from "@/lib/image-editor/model";

describe("image editor model", () => {
  it("uses the photo size for 'original' and presets otherwise", () => {
    expect(outputSize(DEFAULT_BASE, { w: 800, h: 600 })).toEqual({ w: 800, h: 600 });
    expect(outputSize({ ...DEFAULT_BASE, size: "story" }, { w: 800, h: 600 })).toEqual({ w: 1080, h: 1920 });
    expect(outputSize(DEFAULT_BASE, null)).toEqual({ w: 1080, h: 1080 });
  });

  it("swaps width and height for quarter turns", () => {
    expect(rotatedSize(400, 300, 1)).toEqual({ w: 300, h: 400 });
    expect(rotatedSize(400, 300, 2)).toEqual({ w: 400, h: 300 });
  });

  it("covers and contains a photo on the canvas", () => {
    const cover = placePhoto(2000, 1000, 1080, 1920, "cover");
    expect(cover.h).toBeCloseTo(1920);
    expect(cover.x).toBeCloseTo((1080 - 3840) / 2);
    const panned = placePhoto(2000, 1000, 1080, 1920, "cover", 1, 0);
    expect(panned.x + panned.w).toBeCloseTo(1080); // right edge visible
    const contain = placePhoto(2000, 1000, 1080, 1920, "contain");
    expect(contain.w).toBeCloseTo(1080);
    expect(contain.y).toBeCloseTo((1920 - 540) / 2);
  });

  it("hit-tests rotated boxes", () => {
    const layer = { x: 100, y: 100, rotation: 90 };
    // A 200x20 box rotated 90° is tall and thin.
    expect(hitsBox(100, 180, layer, 200, 20)).toBe(true);
    expect(hitsBox(180, 100, layer, 200, 20)).toBe(false);
  });

  it("snaps angles near multiples of 45", () => {
    expect(snapAngle(2)).toBe(0);
    expect(snapAngle(88)).toBe(90);
    expect(snapAngle(30)).toBe(30);
    expect(snapAngle(359)).toBe(0);
  });

  it("leaves pixels untouched with no adjustments and darkens with negative brightness", () => {
    const px = new Uint8ClampedArray([100, 150, 200, 255]);
    applyAdjustments(px, 1, 1, NO_ADJUSTMENTS);
    expect(Array.from(px)).toEqual([100, 150, 200, 255]);
    applyAdjustments(px, 1, 1, { ...NO_ADJUSTMENTS, brightness: -50 });
    expect(px[0]).toBeLessThan(100);
    expect(px[3]).toBe(255);
  });

  it("makes grey pixels for the B&W filter", () => {
    const px = new Uint8ClampedArray([200, 50, 10, 255]);
    applyAdjustments(px, 1, 1, filterAdjustments("bw"));
    expect(px[0]).toBe(px[1]);
    expect(px[1]).toBe(px[2]);
  });

  it("applies a text preset without losing size or text-independent settings", () => {
    const s = applyPreset({ ...DEFAULT_TEXT_STYLE, size: 140 }, "meme");
    expect(s.size).toBe(140);
    expect(s.font).toBe("impact");
    expect(s.outlineWidth).toBeGreaterThan(0);
    expect(s.uppercase).toBe(true);
  });
});
