import { describe, it, expect } from "vitest";
import {
  editedDuration,
  encodeWav,
  ffmpegArgs,
  formatTime,
  normalizeSelection,
  parseTime,
  renderEdit,
  type PcmSource,
} from "@/lib/audio/edit";

/** 10 samples/s, 2 channels; sample value encodes its index (i/100). */
function source(seconds: number): PcmSource {
  const sr = 10;
  const len = seconds * sr;
  const ch = (k: number) => Float32Array.from({ length: len }, (_, i) => (k ? -i : i) / 100);
  const data = [ch(0), ch(1)];
  return { numberOfChannels: 2, sampleRate: sr, length: len, getChannelData: (c) => data[c] };
}

const base = { fadeIn: 0, fadeOut: 0, gain: 1 };

describe("audio edit", () => {
  it("keeps only the selection", () => {
    const [l, r] = renderEdit(source(5), { ...base, start: 1, end: 2, mode: "keep" });
    expect(l.length).toBe(10);
    expect(l[0]).toBeCloseTo(0.1);
    expect(l[9]).toBeCloseTo(0.19);
    expect(r[0]).toBeCloseTo(-0.1);
  });

  it("cuts the selection out and joins the rest", () => {
    const [l] = renderEdit(source(5), { ...base, start: 1, end: 2, mode: "remove" });
    expect(l.length).toBe(40);
    expect(l[9]).toBeCloseTo(0.09);
    expect(l[10]).toBeCloseTo(0.2); // jumps straight from 0.9 s to 2.0 s
  });

  it("normalizes a reversed or out-of-range selection", () => {
    expect(normalizeSelection(4, 1, 3)).toEqual({ start: 1, end: 3 });
    expect(normalizeSelection(-2, 1, 3)).toEqual({ start: 0, end: 1 });
  });

  it("reports the edited length for both modes", () => {
    expect(editedDuration(10, { start: 2, end: 5, mode: "keep" })).toBe(3);
    expect(editedDuration(10, { start: 2, end: 5, mode: "remove" })).toBe(7);
  });

  it("applies fades from silence and back to silence", () => {
    const src: PcmSource = {
      numberOfChannels: 1,
      sampleRate: 10,
      length: 20,
      getChannelData: () => new Float32Array(20).fill(0.5),
    };
    const [l] = renderEdit(src, { start: 0, end: 2, mode: "keep", gain: 1, fadeIn: 1, fadeOut: 1 });
    expect(l[0]).toBe(0);
    expect(l[5]).toBeCloseTo(0.25);
    expect(l[19]).toBe(0);
  });

  it("applies gain and clamps instead of wrapping", () => {
    const src: PcmSource = {
      numberOfChannels: 1,
      sampleRate: 10,
      length: 10,
      getChannelData: () => new Float32Array(10).fill(0.8),
    };
    const [l] = renderEdit(src, { start: 0, end: 1, mode: "keep", gain: 2, fadeIn: 0, fadeOut: 0 });
    expect(l.every((v) => v === 1)).toBe(true);
  });

  it("writes a valid 16-bit PCM WAV header", () => {
    const wav = encodeWav([new Float32Array([0, 1]), new Float32Array([0, -1])], 44100);
    const v = new DataView(wav.buffer);
    expect(String.fromCharCode(...wav.slice(0, 4))).toBe("RIFF");
    expect(String.fromCharCode(...wav.slice(8, 12))).toBe("WAVE");
    expect(v.getUint16(22, true)).toBe(2); // channels
    expect(v.getUint32(24, true)).toBe(44100);
    expect(v.getUint32(40, true)).toBe(8); // 2 frames × 2 ch × 2 bytes
    expect(v.getInt16(48, true)).toBe(0x7fff);
    expect(v.getInt16(50, true)).toBe(-0x8000);
    expect(wav.length).toBe(52);
  });

  it("formats and parses times", () => {
    expect(formatTime(83.25)).toBe("1:23.3");
    expect(formatTime(5)).toBe("0:05.0");
    expect(parseTime("1:23.3")).toBeCloseTo(83.3);
    expect(parseTime("12,5")).toBeCloseTo(12.5);
    expect(parseTime("abc")).toBeNull();
  });

  it("builds ffmpeg args with speed only when it changes", () => {
    expect(ffmpegArgs("mp3", 1, "192k", "o.mp3")).toEqual(["-i", "input.wav", "-c:a", "libmp3lame", "-b:a", "192k", "-y", "o.mp3"]);
    expect(ffmpegArgs("wav", 1.5, "192k", "o.wav")).toEqual(["-i", "input.wav", "-filter:a", "atempo=1.500", "-c:a", "pcm_s16le", "-y", "o.wav"]);
  });
});
