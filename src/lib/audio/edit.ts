/**
 * Pure audio-editing helpers for the Audio Editor — no React, no Web Audio
 * objects beyond the minimal buffer shape, so they are unit-testable.
 *
 * The editor decodes the file once (AudioContext.decodeAudioData), applies the
 * edits here on the raw samples, and hands a WAV to ffmpeg only when it has to
 * re-encode (MP3/M4A/OGG) or change speed.
 */

export interface PcmSource {
  numberOfChannels: number;
  sampleRate: number;
  length: number;
  getChannelData(channel: number): Float32Array;
}

export type EditMode = "keep" | "remove";

export interface EditOptions {
  /** Selection in seconds (start < end). */
  start: number;
  end: number;
  /** keep = export only the selection; remove = export everything else. */
  mode: EditMode;
  /** Fade lengths in seconds, applied to the edited result. */
  fadeIn: number;
  fadeOut: number;
  /** Linear gain: 1 = unchanged, 2 = +6 dB. Samples are clamped to [-1, 1]. */
  gain: number;
}

/** Clamp a selection to the file and keep start <= end. */
export function normalizeSelection(start: number, end: number, duration: number) {
  const a = Math.max(0, Math.min(start, end, duration));
  const b = Math.min(duration, Math.max(start, end, 0));
  return { start: a, end: b };
}

/** Length in seconds of the result before any speed change. */
export function editedDuration(duration: number, o: Pick<EditOptions, "start" | "end" | "mode">) {
  const { start, end } = normalizeSelection(o.start, o.end, duration);
  return o.mode === "keep" ? end - start : duration - (end - start);
}

/** Apply trim/cut, fades and gain. Returns one Float32Array per channel. */
export function renderEdit(src: PcmSource, o: EditOptions): Float32Array[] {
  const sr = src.sampleRate;
  const duration = src.length / sr;
  const { start, end } = normalizeSelection(o.start, o.end, duration);
  const s = Math.round(start * sr);
  const e = Math.round(end * sr);
  const outLen = o.mode === "keep" ? e - s : src.length - (e - s);
  const fadeIn = Math.min(Math.round(Math.max(0, o.fadeIn) * sr), outLen);
  const fadeOut = Math.min(Math.round(Math.max(0, o.fadeOut) * sr), outLen);

  const out: Float32Array[] = [];
  for (let c = 0; c < src.numberOfChannels; c++) {
    const data = src.getChannelData(c);
    const ch = new Float32Array(outLen);
    if (o.mode === "keep") {
      ch.set(data.subarray(s, e));
    } else {
      ch.set(data.subarray(0, s), 0);
      ch.set(data.subarray(e), s);
    }
    for (let i = 0; i < outLen; i++) {
      let g = o.gain;
      if (i < fadeIn) g *= i / fadeIn;
      const fromEnd = outLen - 1 - i;
      if (fromEnd < fadeOut) g *= fromEnd / fadeOut;
      const v = ch[i] * g;
      ch[i] = v > 1 ? 1 : v < -1 ? -1 : v;
    }
    out.push(ch);
  }
  return out;
}

/** Encode channels as a 16-bit PCM WAV file. */
export function encodeWav(channels: Float32Array[], sampleRate: number): Uint8Array<ArrayBuffer> {
  const n = channels.length;
  const len = channels[0]?.length ?? 0;
  const dataBytes = len * n * 2;
  const buf = new ArrayBuffer(44 + dataBytes);
  const v = new DataView(buf);
  const str = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i));
  };
  str(0, "RIFF");
  v.setUint32(4, 36 + dataBytes, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, n, true);
  v.setUint32(24, sampleRate, true);
  v.setUint32(28, sampleRate * n * 2, true);
  v.setUint16(32, n * 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, dataBytes, true);
  let o = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < n; c++) {
      const x = channels[c][i];
      v.setInt16(o, x < 0 ? x * 0x8000 : x * 0x7fff, true);
      o += 2;
    }
  }
  return new Uint8Array(buf);
}

/** 83.25 -> "1:23.3" */
export function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) sec = 0;
  const m = Math.floor(sec / 60);
  const s = sec - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, "0")}`;
}

/** "1:23.3", "83.3" or "83" -> seconds; null when unparseable. */
export function parseTime(text: string): number | null {
  const t = text.trim().replace(",", ".");
  const m = /^(?:(\d+):)?(\d+(?:\.\d+)?)$/.exec(t);
  if (!m) return null;
  return (m[1] ? Number(m[1]) * 60 : 0) + Number(m[2]);
}

export const EXPORT_FORMATS = [
  { value: "mp3", codec: "libmp3lame", mime: "audio/mpeg", bitrate: true },
  { value: "wav", codec: "pcm_s16le", mime: "audio/wav", bitrate: false },
  { value: "m4a", codec: "aac", mime: "audio/mp4", bitrate: true },
  { value: "ogg", codec: "libvorbis", mime: "audio/ogg", bitrate: true },
] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number]["value"];

/** ffmpeg arguments to turn input.wav into the chosen format/speed. */
export function ffmpegArgs(format: ExportFormat, speed: number, bitrate: string, out: string): string[] {
  const fmt = EXPORT_FORMATS.find((f) => f.value === format)!;
  const args = ["-i", "input.wav"];
  if (Math.abs(speed - 1) > 1e-3) args.push("-filter:a", `atempo=${speed.toFixed(3)}`);
  args.push("-c:a", fmt.codec);
  if (fmt.bitrate) args.push("-b:a", bitrate);
  args.push("-y", out);
  return args;
}
