"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { downloadBlob } from "@/lib/download";
import { getFFmpeg } from "@/lib/media/ffmpeg";
import { useAudioStore } from "@/store/audio-store";
import {
  EXPORT_FORMATS,
  type EditMode,
  type ExportFormat,
  editedDuration,
  encodeWav,
  ffmpegArgs,
  formatTime,
  normalizeSelection,
  parseTime,
  renderEdit,
} from "@/lib/audio/edit";
import {
  Play,
  Pause,
  Upload,
  Volume2,
  Download,
  Music,
  RefreshCw,
  Scissors,
  SquareDashed,
  Gauge,
} from "lucide-react";

const BITRATES = ["128k", "192k", "256k", "320k"];
const HANDLE_PX = 10;

export default function AudioEditor() {
  const t = useTranslations("Tools.AudioEditor");
  const tc = useTranslations("ToolsConfig");
  const {
    audioFile,
    audioBuffer,
    isPlaying,
    duration,
    currentTime,
    setAudioFile,
    setAudioBuffer,
    setIsPlaying,
    setDuration,
    setCurrentTime,
    reset,
  } = useAudioStore();

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const peaksRef = useRef<Float32Array | null>(null);
  const animationFrameRef = useRef<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const stopAtRef = useRef<number | null>(null);
  const dragRef = useRef<{ kind: "start" | "end" | "new"; anchor: number; x0: number; moved: boolean } | null>(null);

  // Edit settings
  const [sel, setSel] = useState({ start: 0, end: 0 });
  const [mode, setMode] = useState<EditMode>("keep");
  const [fadeIn, setFadeIn] = useState(0);
  const [fadeOut, setFadeOut] = useState(0);
  const [gain, setGain] = useState(1);
  const [speed, setSpeed] = useState(1);
  const [format, setFormat] = useState<ExportFormat>("mp3");
  const [bitrate, setBitrate] = useState("192k");
  const [startText, setStartText] = useState("0:00.0");
  const [endText, setEndText] = useState("0:00.0");
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState(0);

  const hasSelection = sel.end - sel.start > 0.01;
  const resultLength = hasSelection
    ? editedDuration(duration, { ...sel, mode }) / speed
    : duration / speed;

  useEffect(() => {
    setStartText(formatTime(sel.start));
    setEndText(formatTime(sel.end));
  }, [sel]);

  // ── Waveform ─────────────────────────────────────────────────────────────
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const peaks = peaksRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { width: w, height: h } = canvas;
    ctx.clearRect(0, 0, w, h);
    if (!peaks || !duration) return;

    const sx = (sel.start / duration) * w;
    const ex = (sel.end / duration) * w;
    // content values: canvas 2D can't read CSS variables
    if (hasSelection) {
      ctx.fillStyle = mode === "keep" ? "rgba(255,138,0,0.18)" : "rgba(26,11,11,0.10)";
      ctx.fillRect(sx, 0, ex - sx, h);
    }
    const mid = h / 2;
    for (let x = 0; x < w; x++) {
      const amp = peaks[x] * mid * 0.95;
      const inside = x >= sx && x <= ex;
      const dim = hasSelection && (mode === "keep" ? !inside : inside);
      ctx.fillStyle = dim ? "rgba(110,74,64,0.35)" : "#ff3d2e";
      ctx.fillRect(x, mid - amp, 1, Math.max(1, amp * 2));
    }
    if (hasSelection) {
      ctx.fillStyle = "#1a0b0b";
      ctx.fillRect(sx - 1, 0, 2, h);
      ctx.fillRect(ex - 1, 0, 2, h);
      ctx.fillRect(sx - 5, 0, 10, 10);
      ctx.fillRect(ex - 5, h - 10, 10, 10);
    }
    const px = (currentTime / duration) * w;
    ctx.fillStyle = "#7b2cff";
    ctx.fillRect(px - 1, 0, 2, h);
  }, [sel, mode, duration, currentTime, hasSelection]);

  useEffect(() => {
    draw();
  }, [draw]);

  const computePeaks = (buffer: AudioBuffer) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width;
    const data = buffer.getChannelData(0);
    const step = Math.max(1, Math.floor(data.length / w));
    const peaks = new Float32Array(w);
    for (let x = 0; x < w; x++) {
      let max = 0;
      const from = x * step;
      for (let j = 0; j < step && from + j < data.length; j++) {
        const v = Math.abs(data[from + j]);
        if (v > max) max = v;
      }
      peaks[x] = max;
    }
    peaksRef.current = peaks;
  };

  // ── Playback ─────────────────────────────────────────────────────────────
  useEffect(() => {
    const tick = () => {
      const a = audioRef.current;
      if (!a) return;
      setCurrentTime(a.currentTime);
      if (stopAtRef.current !== null && a.currentTime >= stopAtRef.current) {
        a.pause();
        stopAtRef.current = null;
        setIsPlaying(false);
        return;
      }
      animationFrameRef.current = requestAnimationFrame(tick);
    };
    if (isPlaying) tick();
    return () => {
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [isPlaying, setCurrentTime, setIsPlaying]);

  // Preview playback follows the speed/volume settings (the element can't go
  // above 100% volume; the export applies the full gain).
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    a.playbackRate = speed;
    a.volume = Math.min(1, gain);
  }, [speed, gain, audioFile]);

  const togglePlayPause = () => {
    const a = audioRef.current;
    if (!a) return;
    if (isPlaying) {
      a.pause();
      stopAtRef.current = null;
    } else {
      void a.play();
    }
    setIsPlaying(!isPlaying);
  };

  const playSelection = () => {
    const a = audioRef.current;
    if (!a || !hasSelection) return;
    a.currentTime = sel.start;
    stopAtRef.current = sel.end;
    void a.play();
    setIsPlaying(true);
  };

  // ── File loading ─────────────────────────────────────────────────────────
  const audioUrlRef = useRef<string | null>(null);

  const releaseAudio = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
    audioUrlRef.current = null;
    if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {});
      audioContextRef.current = null;
    }
  };

  // The store is global: without this, leaving the page and coming back shows
  // the old file name with no waveform and a dead play button.
  useEffect(() => {
    reset();
    return () => {
      releaseAudio();
      reset();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const AUDIO_EXT = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|weba|webm|aif|aiff|caf)$/i;

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Allow re-selecting the same file twice in a row.
    event.target.value = "";
    if (!file) return;
    // Some systems report no MIME type (e.g. .opus, .flac), so trust the extension too.
    if (!file.type.startsWith("audio/") && !AUDIO_EXT.test(file.name)) {
      toast.error(t("invalidAudioFile"));
      return;
    }
    // Clear everything derived from the previous file before the new one decodes.
    releaseAudio();
    peaksRef.current = null;
    stopAtRef.current = null;
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setAudioBuffer(null);
    setSel({ start: 0, end: 0 });

    // Decode first: if the browser can't read the file, say so instead of
    // showing an empty editor (the old flow waited on <audio> metadata that
    // never arrived and toasted "loaded" anyway).
    let buffer: AudioBuffer;
    let context: AudioContext;
    try {
      context = new AudioContext();
      buffer = await context.decodeAudioData(await file.arrayBuffer());
    } catch {
      toast.error(t("errorProcessingFile"));
      reset();
      return;
    }
    audioContextRef.current = context;
    const url = URL.createObjectURL(file);
    audioUrlRef.current = url;
    const audio = new Audio(url);
    audio.playbackRate = speed;
    audio.volume = Math.min(1, gain);
    audio.addEventListener("ended", () => setIsPlaying(false));
    audioRef.current = audio;
    setAudioFile(file);
    setDuration(buffer.duration);
    setAudioBuffer(buffer);
    toast.success(t("fileLoadedSuccess"));
  };

  // Peaks need the canvas, which only mounts once a file is set.
  useEffect(() => {
    if (!audioBuffer) return;
    computePeaks(audioBuffer);
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioBuffer]);

  // ── Waveform interaction: drag to select, drag edges, click to seek ──────
  const timeAt = (clientX: number) => {
    const canvas = canvasRef.current!;
    const r = canvas.getBoundingClientRect();
    const x = Math.min(Math.max(clientX - r.left, 0), r.width);
    return { time: r.width ? (x / r.width) * duration : 0, x, width: r.width };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!duration) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const { time, x, width } = timeAt(e.clientX);
    const sx = (sel.start / duration) * width;
    const ex = (sel.end / duration) * width;
    let kind: "start" | "end" | "new" = "new";
    if (hasSelection && Math.abs(x - sx) <= HANDLE_PX) kind = "start";
    else if (hasSelection && Math.abs(x - ex) <= HANDLE_PX) kind = "end";
    dragRef.current = { kind, anchor: time, x0: e.clientX, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    if (!d) return;
    if (Math.abs(e.clientX - d.x0) > 3) d.moved = true;
    if (!d.moved) return;
    const { time } = timeAt(e.clientX);
    if (d.kind === "start") setSel((s) => normalizeSelection(time, s.end, duration));
    else if (d.kind === "end") setSel((s) => normalizeSelection(s.start, time, duration));
    else setSel(normalizeSelection(d.anchor, time, duration));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = dragRef.current;
    dragRef.current = null;
    if (!d || d.moved) return;
    const { time } = timeAt(e.clientX);
    if (audioRef.current) audioRef.current.currentTime = time;
    setCurrentTime(time);
  };

  const commitTime = (which: "start" | "end", text: string) => {
    const v = parseTime(text);
    if (v === null) {
      setStartText(formatTime(sel.start));
      setEndText(formatTime(sel.end));
      return;
    }
    setSel((s) =>
      which === "start" ? normalizeSelection(v, s.end, duration) : normalizeSelection(s.start, v, duration)
    );
  };

  // ── Export ───────────────────────────────────────────────────────────────
  const exportAudio = async () => {
    if (!audioBuffer || !audioFile) return;
    setExporting(true);
    setProgress(0);
    const base = audioFile.name.replace(/\.[^.]+$/, "") || "audio";
    const opts = hasSelection
      ? { ...sel, mode, fadeIn, fadeOut, gain }
      : { start: 0, end: duration, mode: "keep" as const, fadeIn, fadeOut, gain };
    try {
      const channels = renderEdit(audioBuffer, opts);
      const wav = encodeWav(channels, audioBuffer.sampleRate);
      const fmt = EXPORT_FORMATS.find((f) => f.value === format)!;
      const outName = `${base}-edited.${format}`;
      if (format === "wav" && Math.abs(speed - 1) < 1e-3) {
        downloadBlob(new Blob([wav], { type: fmt.mime }), outName);
      } else {
        const ffmpeg = await getFFmpeg();
        const onProgress = ({ progress: p }: { progress: number }) =>
          setProgress(Math.max(0, Math.min(100, Math.round(p * 100))));
        ffmpeg.on("progress", onProgress);
        const out = `output.${format}`;
        try {
          await ffmpeg.writeFile("input.wav", wav);
          const code = await ffmpeg.exec(ffmpegArgs(format, speed, bitrate, out));
          if (code !== 0) throw new Error(`ffmpeg exited with ${code}`);
          const data = (await ffmpeg.readFile(out)) as Uint8Array;
          downloadBlob(new Blob([new Uint8Array(data)], { type: fmt.mime }), outName);
        } finally {
          ffmpeg.off("progress", onProgress);
          await ffmpeg.deleteFile("input.wav").catch(() => {});
          await ffmpeg.deleteFile(out).catch(() => {});
        }
      }
      setProgress(100);
      toast.success(t("exportDone"));
    } catch (err) {
      console.error(err);
      toast.error(t("exportFailed"));
    } finally {
      setExporting(false);
    }
  };

  const downloadOriginal = () => {
    if (audioFile) downloadBlob(audioFile, audioFile.name);
  };

  const timeInput = (which: "start" | "end") => {
    const value = which === "start" ? startText : endText;
    const set = which === "start" ? setStartText : setEndText;
    return (
      <Input
        id={`ae-${which}`}
        dir="ltr"
        className="w-28 tabular-nums"
        value={value}
        disabled={!duration}
        onChange={(e) => set(e.target.value)}
        onBlur={(e) => commitTime(which, e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") commitTime(which, (e.target as HTMLInputElement).value);
        }}
      />
    );
  };

  return (
    <ToolShell slug="audio" title={tc("tools.audio.name")} sub={tc("tools.audio.description")}>
      <div className="space-y-4">
        {!audioFile ? (
          <Card className="p-6">
            <div className="h-32 rounded-lg border-2 border-dashed border-muted-foreground flex flex-col items-center justify-center space-y-4">
              <input type="file" accept="audio/*" className="hidden" onChange={handleFileUpload} id="audio-upload" />
              <label htmlFor="audio-upload" className="flex flex-col items-center cursor-pointer">
                <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">{t("dropHere")}</p>
              </label>
            </div>
          </Card>
        ) : (
          <div className="flex items-center gap-4 p-4 bg-muted/30 rounded-lg border">
            <Music className="w-8 h-8 text-primary shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{audioFile.name}</p>
              <p className="text-sm text-muted-foreground" dir="ltr">
                {t("seconds", { count: Math.round(duration) })}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()}>
              <RefreshCw className="w-4 h-4 me-1" />
              {t("change")}
            </Button>
          </div>
        )}
        <input ref={fileInputRef} type="file" accept="audio/*" className="hidden" onChange={handleFileUpload} />

        {audioFile && (
          <>
            <Card className="p-4 sm:p-6 space-y-4">
              <p className="text-sm text-muted-foreground">{t("selectHint")}</p>
              <canvas
                ref={canvasRef}
                className="w-full h-36 bg-muted rounded-lg touch-none cursor-crosshair select-none"
                width={1200}
                height={144}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                aria-label={t("waveformLabel")}
                data-testid="audio-waveform"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={togglePlayPause}
                    data-testid="audio-play-pause"
                    aria-label={isPlaying ? t("pause") : t("play")}
                  >
                    {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  </Button>
                  <Button variant="outline" size="sm" onClick={playSelection} disabled={!hasSelection}>
                    <Play className="h-4 w-4 me-1" />
                    {t("playSelection")}
                  </Button>
                  <span className="text-sm text-muted-foreground tabular-nums" dir="ltr">
                    {formatTime(currentTime)} / {formatTime(duration)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setSel({ start: 0, end: duration })} disabled={!duration}>
                    <SquareDashed className="h-4 w-4 me-1" />
                    {t("selectAll")}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setSel({ start: 0, end: 0 })} disabled={!hasSelection}>
                    {t("clearSelection")}
                  </Button>
                </div>
              </div>
            </Card>

            <SettingsCard title={t("editTitle")}>
              <OptionRow label={t("selectionStart")} htmlFor="ae-start">
                {timeInput("start")}
              </OptionRow>
              <OptionRow label={t("selectionEnd")} htmlFor="ae-end">
                {timeInput("end")}
              </OptionRow>
              <OptionRow label={t("modeLabel")}>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant={mode === "keep" ? "default" : "outline"} onClick={() => setMode("keep")}>
                    <SquareDashed className="h-4 w-4 me-1" />
                    {t("modeKeep")}
                  </Button>
                  <Button size="sm" variant={mode === "remove" ? "default" : "outline"} onClick={() => setMode("remove")}>
                    <Scissors className="h-4 w-4 me-1" />
                    {t("modeRemove")}
                  </Button>
                </div>
              </OptionRow>
              <OptionRow label={t("fadeIn")} hint={`${fadeIn.toFixed(1)} ${t("secShort")}`}>
                <Slider value={[fadeIn]} onValueChange={(v) => setFadeIn(v[0])} min={0} max={10} step={0.1} className="w-40" aria-label={t("fadeIn")} />
              </OptionRow>
              <OptionRow label={t("fadeOut")} hint={`${fadeOut.toFixed(1)} ${t("secShort")}`}>
                <Slider value={[fadeOut]} onValueChange={(v) => setFadeOut(v[0])} min={0} max={10} step={0.1} className="w-40" aria-label={t("fadeOut")} />
              </OptionRow>
              <OptionRow
                label={
                  <span className="inline-flex items-center gap-1">
                    <Volume2 className="h-4 w-4" />
                    {t("volume")}
                  </span>
                }
                hint={`${Math.round(gain * 100)}%`}
              >
                <Slider value={[gain]} onValueChange={(v) => setGain(v[0])} min={0} max={2} step={0.05} className="w-40" aria-label={t("volume")} />
              </OptionRow>
              <OptionRow
                label={
                  <span className="inline-flex items-center gap-1">
                    <Gauge className="h-4 w-4" />
                    {t("speed")}
                  </span>
                }
                hint={`${speed.toFixed(2)}×`}
              >
                <Slider value={[speed]} onValueChange={(v) => setSpeed(v[0])} min={0.5} max={2} step={0.05} className="w-40" aria-label={t("speed")} />
              </OptionRow>
            </SettingsCard>

            <SettingsCard title={t("exportTitle")}>
              <OptionRow label={t("format")} htmlFor="ae-format">
                <Select value={format} onValueChange={(v) => setFormat(v as ExportFormat)} disabled={exporting}>
                  <SelectTrigger id="ae-format" className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {EXPORT_FORMATS.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.value.toUpperCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </OptionRow>
              <OptionRow label={t("bitrate")} htmlFor="ae-bitrate">
                <Select value={bitrate} onValueChange={setBitrate} disabled={exporting || format === "wav"}>
                  <SelectTrigger id="ae-bitrate" className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {BITRATES.map((b) => (
                      <SelectItem key={b} value={b}>
                        {b}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </OptionRow>
              <p className="text-sm text-muted-foreground" data-testid="audio-result-length">
                {t("resultLength", { length: formatTime(resultLength) })}
                {!hasSelection && ` · ${t("wholeFileNote")}`}
              </p>
              {exporting && <Progress value={progress} />}
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="outline" onClick={downloadOriginal} disabled={exporting}>
                  <Download className="h-4 w-4 me-2" />
                  {t("downloadOriginal")}
                </Button>
                <Button onClick={exportAudio} disabled={exporting || !audioBuffer || resultLength <= 0} data-testid="audio-export">
                  <Download className="h-4 w-4 me-2" />
                  {exporting ? t("exporting") : t("exportButton", { format: format.toUpperCase() })}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">{t("privacyNote")}</p>
            </SettingsCard>
          </>
        )}
      </div>
    </ToolShell>
  );
}
