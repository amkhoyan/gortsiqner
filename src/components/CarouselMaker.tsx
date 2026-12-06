"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CopyIcon,
  DownloadIcon,
  FileArchiveIcon,
  ImagePlusIcon,
  PlusIcon,
  RotateCcwIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard, OptionRow } from "@/components/shared/SettingsCard";
import { SliderRow } from "@/components/shared/SliderRow";
import { ModePicker } from "@/components/shared/ModePicker";
import { TwoPane } from "@/components/shared/TwoPane";
import { downloadBlob } from "@/lib/download";
import {
  FONTS,
  FORMATS,
  LAYOUTS,
  MAX_SLIDES,
  TEMPLATES,
  blankSlide,
  loadDeck,
  moveItem,
  newId,
  sampleDeck,
  saveDeck,
  slideFileName,
  type Deck,
  type FormatId,
  type LayoutId,
  type Slide,
  type Theme,
} from "@/lib/carousel/carousel";
import { loadCarouselFonts, renderSlide, slideToBlob, type ImageMap } from "@/lib/carousel/render";

const SLUG = "carousel-maker";
const THUMB_SCALE = 0.16;

function ToggleRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-3">
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
      <Label htmlFor={id} className="text-sm font-normal">
        {label}
      </Label>
    </div>
  );
}

function ColorField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label htmlFor={id} className="flex items-center gap-2 text-sm">
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-11 cursor-pointer rounded-md border border-[var(--bt-line)] bg-transparent p-0.5"
      />
      <span>{label}</span>
    </label>
  );
}

/** Pick an image file through a hidden input. */
function useFilePicker(onFile: (file: File) => void) {
  const ref = useRef<HTMLInputElement>(null);
  const input = (
    <input
      ref={ref}
      type="file"
      accept="image/*"
      className="hidden"
      onChange={(e) => {
        const f = e.target.files?.[0];
        if (f) onFile(f);
        e.target.value = "";
      }}
    />
  );
  return { input, open: () => ref.current?.click() };
}

function SlideCanvas({
  deck,
  index,
  images,
  version,
  scale,
  className,
  label,
}: {
  deck: Deck;
  index: number;
  images: ImageMap;
  version: number;
  scale: number;
  className?: string;
  label: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const { w, h } = FORMATS[deck.format];
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const raf = requestAnimationFrame(() => {
      const ctx = c.getContext("2d");
      if (ctx) renderSlide(ctx, deck, index, images, scale);
    });
    return () => cancelAnimationFrame(raf);
  }, [deck, index, images, version, scale]);
  return (
    <canvas
      ref={ref}
      width={Math.round(w * scale)}
      height={Math.round(h * scale)}
      className={className}
      role="img"
      aria-label={label}
      style={{ aspectRatio: `${w} / ${h}` }}
    />
  );
}

export default function CarouselMaker() {
  const t = useTranslations("Tools.CarouselMaker");
  const tc = useTranslations("ToolsConfig");

  const sample = useCallback(
    () =>
      sampleDeck({
        kicker: t("sample.kicker"),
        title: t("sample.title"),
        subtitle: t("sample.subtitle"),
        tipTitle: t("sample.tipTitle"),
        tipBody: t("sample.tipBody"),
        listTitle: t("sample.listTitle"),
        listBody: t("sample.listBody"),
        quote: t("sample.quote"),
        quoteAuthor: t("sample.quoteAuthor"),
        ctaTitle: t("sample.ctaTitle"),
        ctaBody: t("sample.ctaBody"),
      }),
    [t],
  );

  const [deck, setDeck] = useState<Deck>(sample);
  const [loaded, setLoaded] = useState(false);
  const [sel, setSel] = useState(0);
  const [fontsVersion, setFontsVersion] = useState(0);
  const [imgVersion, setImgVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const imagesRef = useRef<ImageMap>(new Map());
  const urlsRef = useRef<Map<string, string>>(new Map());
  const images = imagesRef.current;
  const version = fontsVersion * 1000 + imgVersion;

  // Restore after mount (localStorage is client-only), then fonts.
  useEffect(() => {
    setDeck(loadDeck(sample()));
    setLoaded(true);
    let alive = true;
    loadCarouselFonts().then(() => alive && setFontsVersion((v) => v + 1));
    const urls = urlsRef.current;
    return () => {
      alive = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const id = setTimeout(() => saveDeck(deck), 400);
    return () => clearTimeout(id);
  }, [deck, loaded]);

  const index = Math.min(sel, deck.slides.length - 1);
  const slide = deck.slides[index];

  const patchDeck = (p: Partial<Deck>) => setDeck((d) => ({ ...d, ...p }));
  const patchTheme = (p: Partial<Theme>) => setDeck((d) => ({ ...d, theme: { ...d.theme, ...p } }));
  const patchSlide = (p: Partial<Slide>) =>
    setDeck((d) => ({ ...d, slides: d.slides.map((s, i) => (i === index ? { ...s, ...p } : s)) }));

  const addImage = (file: File, then: (id: string) => void) => {
    if (!file.type.startsWith("image/")) return;
    const id = newId("img");
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      images.set(id, img);
      urlsRef.current.set(id, url);
      then(id);
      setImgVersion((v) => v + 1);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      toast.error(t("imageFailed"));
    };
    img.src = url;
  };

  const slidePicker = useFilePicker((f) => addImage(f, (id) => patchSlide({ imageId: id })));
  const panoPicker = useFilePicker((f) => addImage(f, (id) => patchDeck({ panoramaId: id })));

  /* ---------- slide list ---------- */

  const addSlide = () => {
    if (deck.slides.length >= MAX_SLIDES) return;
    const layout: LayoutId = slide?.layout === "cover" || slide?.layout === "cta" ? "text" : slide?.layout ?? "text";
    setDeck((d) => {
      const slides = d.slides.slice();
      slides.splice(index + 1, 0, blankSlide(layout));
      return { ...d, slides };
    });
    setSel(index + 1);
  };
  const duplicate = () => {
    if (deck.slides.length >= MAX_SLIDES) return;
    setDeck((d) => {
      const slides = d.slides.slice();
      slides.splice(index + 1, 0, { ...d.slides[index], id: newId() });
      return { ...d, slides };
    });
    setSel(index + 1);
  };
  const remove = () => {
    if (deck.slides.length <= 1) return;
    setDeck((d) => ({ ...d, slides: d.slides.filter((_, i) => i !== index) }));
    setSel(Math.max(0, index - 1));
  };
  const move = (dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= deck.slides.length) return;
    setDeck((d) => ({ ...d, slides: moveItem(d.slides, index, to) }));
    setSel(to);
  };

  const replaceDeck = (next: Deck, message: string) => {
    const prev = deck;
    const prevSel = sel;
    setDeck(next);
    setSel(0);
    toast(message, {
      action: {
        label: t("undo"),
        onClick: () => {
          setDeck(prev);
          setSel(prevSel);
        },
      },
    });
  };

  /* ---------- export ---------- */

  const exportSlide = async () => {
    setBusy(true);
    try {
      await loadCarouselFonts();
      const blob = await slideToBlob(deck, index, images);
      downloadBlob(blob, slideFileName(index, deck.slides.length));
    } catch {
      toast.error(t("exportFailed"));
    } finally {
      setBusy(false);
    }
  };

  const exportAll = async () => {
    setBusy(true);
    try {
      await loadCarouselFonts();
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();
      for (let i = 0; i < deck.slides.length; i++) {
        zip.file(slideFileName(i, deck.slides.length), await slideToBlob(deck, i, images));
      }
      const blob = await zip.generateAsync({ type: "blob" });
      downloadBlob(blob, "carousel.zip");
      toast.success(t("exported", { count: deck.slides.length }));
    } catch {
      toast.error(t("exportFailed"));
    } finally {
      setBusy(false);
    }
  };

  const formatOptions = useMemo(
    () => (["portrait", "square"] as FormatId[]).map((f) => ({ value: f, label: t(`formats.${f}`) })),
    [t],
  );

  if (!slide) return null;
  const isQuote = slide.layout === "quote";
  const isList = slide.layout === "list";
  const slideLabel = (i: number) => t("slideN", { n: i + 1 });
  const { w: fw, h: fh } = FORMATS[deck.format];

  const preview = (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-[var(--bt-line)] shadow-sm">
        <SlideCanvas
          deck={deck}
          index={index}
          images={images}
          version={version}
          scale={1}
          className="block h-auto w-full"
          label={slideLabel(index)}
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => move(-1)} disabled={index === 0} aria-label={t("moveLeft")} title={t("moveLeft")}>
          <ArrowLeftIcon className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={() => move(1)} disabled={index === deck.slides.length - 1} aria-label={t("moveRight")} title={t("moveRight")}>
          <ArrowRightIcon className="h-4 w-4" />
        </Button>
        <Button variant="outline" size="sm" onClick={duplicate} disabled={deck.slides.length >= MAX_SLIDES}>
          <CopyIcon className="me-1.5 h-4 w-4" />
          {t("duplicate")}
        </Button>
        <Button variant="outline" size="sm" onClick={remove} disabled={deck.slides.length <= 1}>
          <Trash2Icon className="me-1.5 h-4 w-4" />
          {t("delete")}
        </Button>
        <span className="ms-auto text-sm text-[var(--bt-muted)] tabular-nums">
          {index + 1} / {deck.slides.length} · {fw}×{fh}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button onClick={exportAll} disabled={busy} data-testid="carousel-download-all">
          <FileArchiveIcon className="me-1.5 h-4 w-4" />
          {busy ? t("exporting") : t("downloadAll")}
        </Button>
        <Button variant="outline" onClick={exportSlide} disabled={busy}>
          <DownloadIcon className="me-1.5 h-4 w-4" />
          {t("downloadSlide")}
        </Button>
      </div>
    </div>
  );

  const editor = (
    <div className="space-y-4">
      <SettingsCard title={slideLabel(index)}>
        <OptionRow label={t("layout")} htmlFor="cm-layout">
          <Select value={slide.layout} onValueChange={(v) => patchSlide({ layout: v as LayoutId })}>
            <SelectTrigger id="cm-layout">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {LAYOUTS.map((l) => (
                <SelectItem key={l} value={l}>
                  {t(`layouts.${l}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </OptionRow>
        {!isQuote && (
          <OptionRow label={t("kicker")} htmlFor="cm-kicker">
            <Input id="cm-kicker" value={slide.kicker} onChange={(e) => patchSlide({ kicker: e.target.value })} />
          </OptionRow>
        )}
        <OptionRow label={isQuote ? t("author") : t("title")} htmlFor="cm-title">
          <Textarea id="cm-title" rows={2} value={slide.title} onChange={(e) => patchSlide({ title: e.target.value })} />
        </OptionRow>
        <OptionRow label={isQuote ? t("quoteText") : t("body")} htmlFor="cm-body" hint={isList ? t("listHint") : undefined}>
          <Textarea id="cm-body" rows={isList ? 5 : 4} value={slide.body} onChange={(e) => patchSlide({ body: e.target.value })} />
        </OptionRow>
        <p className="text-xs text-[var(--bt-muted)]">{t("accentHint")}</p>

        <OptionRow label={t("image")}>
          <div className="flex flex-wrap items-center gap-2">
            {slidePicker.input}
            <Button variant="outline" size="sm" onClick={slidePicker.open}>
              <ImagePlusIcon className="me-1.5 h-4 w-4" />
              {slide.imageId ? t("replaceImage") : t("addImage")}
            </Button>
            {slide.imageId && (
              <Button variant="ghost" size="sm" onClick={() => patchSlide({ imageId: null })}>
                <XIcon className="me-1.5 h-4 w-4" />
                {t("removeImage")}
              </Button>
            )}
          </div>
        </OptionRow>
        {(slide.imageId || deck.panoramaId) && (
          <SliderRow label={t("overlay")} value={slide.overlay} display={`${slide.overlay}%`} min={0} max={80} step={5} onChange={(v) => patchSlide({ overlay: v })} />
        )}
        <OptionRow label={t("slideBg")}>
          <div className="flex flex-wrap items-center gap-3">
            <ToggleRow
              id="cm-bg-own"
              label={t("customBg")}
              checked={slide.bgOverride !== null}
              onChange={(v) => patchSlide({ bgOverride: v ? deck.theme.bg : null })}
            />
            {slide.bgOverride !== null && (
              <ColorField id="cm-bg-color" label={t("color1")} value={slide.bgOverride} onChange={(v) => patchSlide({ bgOverride: v })} />
            )}
          </div>
        </OptionRow>
      </SettingsCard>

      <SettingsCard title={t("design")} description={t("designHint")}>
        <OptionRow label={t("templates")}>
          <div className="grid grid-cols-3 gap-2">
            {TEMPLATES.map((tp) => {
              const th = tp.theme;
              const bg = th.bgKind === "gradient" ? `linear-gradient(135deg, ${th.bg}, ${th.bg2})` : th.bg;
              return (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => patchTheme({ ...th })}
                  className="flex h-14 flex-col items-start justify-end rounded-lg border border-[var(--bt-line)] p-2 text-start text-xs font-semibold transition hover:scale-[1.02]"
                  style={{ background: bg, color: th.text }}
                >
                  <span className="mb-1 block h-1 w-6 rounded" style={{ background: th.accent }} />
                  {t(`templateNames.${tp.id}`)}
                </button>
              );
            })}
          </div>
        </OptionRow>
        <OptionRow label={t("background")}>
          <ModePicker
            aria-label={t("background")}
            value={deck.theme.bgKind}
            onChange={(v) => patchTheme({ bgKind: v })}
            options={[
              { value: "solid", label: t("solid") },
              { value: "gradient", label: t("gradient") },
            ]}
          />
        </OptionRow>
        <div className="flex flex-wrap gap-4">
          <ColorField id="cm-c1" label={t("color1")} value={deck.theme.bg} onChange={(v) => patchTheme({ bg: v })} />
          {deck.theme.bgKind === "gradient" && <ColorField id="cm-c2" label={t("color2")} value={deck.theme.bg2} onChange={(v) => patchTheme({ bg2: v })} />}
          <ColorField id="cm-ct" label={t("textColor")} value={deck.theme.text} onChange={(v) => patchTheme({ text: v })} />
          <ColorField id="cm-ca" label={t("accent")} value={deck.theme.accent} onChange={(v) => patchTheme({ accent: v })} />
        </div>
        <OptionRow label={t("font")} htmlFor="cm-font">
          <Select value={deck.theme.font} onValueChange={(v) => patchTheme({ font: v as Theme["font"] })}>
            <SelectTrigger id="cm-font">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FONTS.map((f) => (
                <SelectItem key={f} value={f}>
                  {t(`fonts.${f}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </OptionRow>
        <OptionRow label={t("align")}>
          <ModePicker
            aria-label={t("align")}
            value={deck.theme.align}
            onChange={(v) => patchTheme({ align: v })}
            options={[
              { value: "left", label: t("left") },
              { value: "center", label: t("centerAlign") },
            ]}
          />
        </OptionRow>
        <SliderRow label={t("textSize")} value={deck.textScale} display={`${deck.textScale}%`} min={80} max={130} step={5} onChange={(v) => patchDeck({ textScale: v })} />
      </SettingsCard>

      <SettingsCard title={t("deck")}>
        <OptionRow label={t("handle")} htmlFor="cm-handle">
          <Input id="cm-handle" value={deck.handle} onChange={(e) => patchDeck({ handle: e.target.value })} placeholder="@" dir="ltr" />
        </OptionRow>
        <div className="grid gap-3 sm:grid-cols-2">
          <ToggleRow id="cm-sh" label={t("showHandle")} checked={deck.showHandle} onChange={(v) => patchDeck({ showHandle: v })} />
          <ToggleRow id="cm-sn" label={t("showNumbers")} checked={deck.showNumbers} onChange={(v) => patchDeck({ showNumbers: v })} />
          <ToggleRow id="cm-sa" label={t("showArrow")} checked={deck.showArrow} onChange={(v) => patchDeck({ showArrow: v })} />
          <ToggleRow id="cm-sp" label={t("showProgress")} checked={deck.showProgress} onChange={(v) => patchDeck({ showProgress: v })} />
        </div>
        <OptionRow label={t("panorama")} hint={t("panoramaHint")}>
          <div className="flex flex-wrap items-center gap-2">
            {panoPicker.input}
            <Button variant="outline" size="sm" onClick={panoPicker.open}>
              <ImagePlusIcon className="me-1.5 h-4 w-4" />
              {deck.panoramaId ? t("replaceImage") : t("addPanorama")}
            </Button>
            {deck.panoramaId && (
              <Button variant="ghost" size="sm" onClick={() => patchDeck({ panoramaId: null })}>
                <XIcon className="me-1.5 h-4 w-4" />
                {t("removeImage")}
              </Button>
            )}
          </div>
        </OptionRow>
        <p className="text-xs text-[var(--bt-muted)]">{t("savedNote")}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => replaceDeck(sample(), t("exampleLoaded"))}>
            <RotateCcwIcon className="me-1.5 h-4 w-4" />
            {t("example")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => replaceDeck({ ...deck, slides: [blankSlide("cover")], panoramaId: null }, t("cleared"))}
          >
            <Trash2Icon className="me-1.5 h-4 w-4" />
            {t("clearAll")}
          </Button>
        </div>
      </SettingsCard>
    </div>
  );

  return (
    <ToolShell slug={SLUG} title={tc(`tools.${SLUG}.name`)} sub={tc(`tools.${SLUG}.description`)} width="wide">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <ModePicker aria-label={t("format")} value={deck.format} onChange={(v) => patchDeck({ format: v })} options={formatOptions} />
          {fontsVersion === 0 && <span className="text-xs text-[var(--bt-muted)]">{t("fontsLoading")}</span>}
        </div>

        {/* Slides sit edge to edge, as they line up when swiping, so seams show. */}
        <div className="overflow-x-auto pb-2" data-testid="carousel-strip">
          <div className="flex items-stretch gap-0">
            {deck.slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSel(i)}
                aria-label={slideLabel(i)}
                aria-current={i === index}
                className={`relative shrink-0 outline-none transition ${i === index ? "z-10 ring-[3px] ring-inset ring-[var(--bt-accent)]" : ""}`}
              >
                <SlideCanvas
                  deck={deck}
                  index={i}
                  images={images}
                  version={version}
                  scale={THUMB_SCALE}
                  className="block h-28 w-auto"
                  label={slideLabel(i)}
                />
              </button>
            ))}
            <button
              type="button"
              onClick={addSlide}
              disabled={deck.slides.length >= MAX_SLIDES}
              title={deck.slides.length >= MAX_SLIDES ? t("maxSlides") : t("addSlide")}
              className="ms-3 flex h-28 w-20 shrink-0 flex-col items-center justify-center gap-1 rounded-lg border border-dashed border-[var(--bt-line)] text-xs disabled:opacity-40"
            >
              <PlusIcon className="h-5 w-5" />
              {t("addSlide")}
            </button>
          </div>
        </div>

        <TwoPane ratio={1.05} start={preview} end={editor} />
      </div>
    </ToolShell>
  );
}
