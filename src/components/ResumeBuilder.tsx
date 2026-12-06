"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eraser,
  FileJson,
  ImagePlus,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ToolShell } from "@/components/template/tool-shell";
import { ModePicker } from "@/components/shared/ModePicker";
import { downloadBlob, downloadText } from "@/lib/download";
import { assetPath } from "@/lib/build-target";
import {
  ACCENTS,
  RESUME_LANGS,
  TEMPLATES,
  backupJson,
  emptyResume,
  fileBaseName,
  loadResume,
  newEducation,
  newExperience,
  newLanguage,
  newProject,
  parseResume,
  sampleResume,
  saveResume,
  type Basics,
  type Resume,
  type ResumeLang,
  type TemplateId,
} from "@/lib/career/resume";
import { buildResumePdf, loadResumeFonts, type FontData } from "@/lib/career/resume-pdf";

const SLUG = "resume-builder";

function langForLocale(locale: string): ResumeLang {
  if (locale === "ru") return "ru";
  if (locale.startsWith("hy")) return "hy";
  return "en";
}

/** Reads an image file and returns a 320x320 centre-cropped JPEG data URL. */
async function photoFromFile(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const size = 320;
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, size, size);
    ctx.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, size, size);
    return canvas.toDataURL("image/jpeg", 0.86);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Renders every page of a PDF into canvases that fill the container width. */
function PdfPages({ data, label }: { data: Uint8Array | null; label: (n: number, total: number) => string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);
  const canvases = useRef<(HTMLCanvasElement | null)[]>([]);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(Math.round(el.clientWidth)));
    ro.observe(el);
    setWidth(Math.round(el.clientWidth));
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!data || !width) return;
    let cancelled = false;
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      if (!pdfjs.GlobalWorkerOptions.workerSrc) {
        pdfjs.GlobalWorkerOptions.workerSrc = assetPath("/pdf.worker.min.mjs");
      }
      const doc = await pdfjs.getDocument({ data: data.slice() }).promise;
      if (cancelled) return;
      setCount(doc.numPages);
      // Wait a frame so newly added canvases exist.
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      for (let n = 1; n <= doc.numPages; n++) {
        if (cancelled) return;
        const page = await doc.getPage(n);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale: (width / base.width) * dpr });
        const canvas = canvases.current[n - 1];
        if (!canvas) continue;
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;
        const off = document.createElement("canvas");
        off.width = viewport.width;
        off.height = viewport.height;
        const octx = off.getContext("2d");
        if (!octx) continue;
        await page.render({ canvasContext: octx, viewport }).promise;
        if (cancelled) return;
        // Swap in one step so the preview never flashes blank while typing.
        canvas.width = off.width;
        canvas.height = off.height;
        canvas.style.width = `${width}px`;
        canvas.style.height = `${Math.round(viewport.height / dpr)}px`;
        ctx.drawImage(off, 0, 0);
      }
      doc.destroy();
    })().catch((e) => console.error("resume preview", e));
    return () => {
      cancelled = true;
    };
  }, [data, width]);

  return (
    <div ref={wrapRef} className="space-y-4" data-testid="resume-preview">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="relative">
          <canvas
            ref={(el) => {
              canvases.current[i] = el;
            }}
            role="img"
            aria-label={label(i + 1, count)}
            className="block w-full rounded-md bg-white shadow-md ring-1 ring-black/10"
            style={{ aspectRatio: "595 / 842" }}
          />
          {count > 1 && (
            <span className="absolute bottom-2 end-2 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white tabular-nums">
              {i + 1}/{count}
            </span>
          )}
        </div>
      ))}
    </div>
  );
}

function Field({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  dir,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  type?: string;
  dir?: "ltr";
}) {
  return (
    <div className="space-y-1.5 min-w-0">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} dir={dir} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function Section({
  title,
  onAdd,
  addLabel,
  children,
}: {
  title: string;
  onAdd?: () => void;
  addLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">{title}</h2>
          {onAdd && (
            <Button type="button" variant="outline" size="sm" onClick={onAdd}>
              <Plus className="size-4" aria-hidden />
              {addLabel}
            </Button>
          )}
        </div>
        {children}
      </CardContent>
    </Card>
  );
}

function ItemTools({
  index,
  total,
  onMove,
  onRemove,
  labels,
}: {
  index: number;
  total: number;
  onMove: (dir: -1 | 1) => void;
  onRemove: () => void;
  labels: { up: string; down: string; remove: string };
}) {
  return (
    <div className="flex items-center gap-1">
      <Button type="button" variant="ghost" size="icon" className="size-8" disabled={index === 0} onClick={() => onMove(-1)} aria-label={labels.up}>
        <ArrowUp className="size-4" />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="size-8" disabled={index === total - 1} onClick={() => onMove(1)} aria-label={labels.down}>
        <ArrowDown className="size-4" />
      </Button>
      <Button type="button" variant="ghost" size="icon" className="size-8 text-destructive" onClick={onRemove} aria-label={labels.remove}>
        <Trash2 className="size-4" />
      </Button>
    </div>
  );
}

function move<T>(list: T[], i: number, dir: -1 | 1): T[] {
  const j = i + dir;
  if (j < 0 || j >= list.length) return list;
  const next = list.slice();
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

export default function ResumeBuilder() {
  const t = useTranslations("Tools.ResumeBuilder");
  const tc = useTranslations("ToolsConfig");
  const locale = useLocale();

  const [resume, setResume] = useState<Resume>(() => emptyResume(langForLocale(locale)));
  const [loaded, setLoaded] = useState(false);
  const [fonts, setFonts] = useState<FontData | null>(null);
  const [fontError, setFontError] = useState(false);
  const [pdfData, setPdfData] = useState<Uint8Array | null>(null);
  const [mobileView, setMobileView] = useState<"edit" | "preview">("edit");
  const [skillDraft, setSkillDraft] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  // Load saved resume, or show the sample on a first visit.
  useEffect(() => {
    const saved = loadResume();
    setResume(saved ?? sampleResume(langForLocale(locale)));
    setLoaded(true);
     
  }, []);

  useEffect(() => {
    loadResumeFonts(assetPath)
      .then(setFonts)
      .catch(() => setFontError(true));
  }, []);

  // Save and rebuild the preview, debounced while typing.
  useEffect(() => {
    if (!loaded) return;
    const id = window.setTimeout(() => {
      if (!saveResume(resume)) toast.error(t("saveFailed"));
      if (fonts) {
        try {
          const doc = buildResumePdf(resume, fonts);
          setPdfData(new Uint8Array(doc.output("arraybuffer")));
        } catch (e) {
          console.error("resume pdf", e);
        }
      }
    }, 300);
    return () => window.clearTimeout(id);
  }, [resume, fonts, loaded, t]);

  const update = useCallback((fn: (r: Resume) => Resume) => setResume((r) => fn(r)), []);
  const setBasics = (k: keyof Basics, v: string) => update((r) => ({ ...r, basics: { ...r.basics, [k]: v } }));

  const downloadPdf = useCallback(async () => {
    try {
      const f = fonts ?? (await loadResumeFonts(assetPath));
      const doc = buildResumePdf(resume, f);
      downloadBlob(doc.output("blob"), `${fileBaseName(resume)}.pdf`);
    } catch (e) {
      console.error(e);
      toast.error(t("pdfFailed"));
    }
  }, [fonts, resume, t]);

  const exportJson = () => downloadText(backupJson(resume), `${fileBaseName(resume)}.json`, "application/json");

  const importJson = async (file: File) => {
    try {
      const parsed = parseResume(JSON.parse(await file.text()));
      if (!parsed) throw new Error("bad file");
      setResume(parsed);
      toast.success(t("imported"));
    } catch {
      toast.error(t("importFailed"));
    }
  };

  const onPhoto = async (file: File) => {
    try {
      const photo = await photoFromFile(file);
      setBasics("photo", photo);
    } catch {
      toast.error(t("photoFailed"));
    }
  };

  const addSkills = () => {
    const parts = skillDraft
      .split(/[,،\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!parts.length) return;
    update((r) => ({ ...r, skills: [...r.skills, ...parts.filter((p) => !r.skills.includes(p))] }));
    setSkillDraft("");
  };

  const itemLabels = useMemo(() => ({ up: t("moveUp"), down: t("moveDown"), remove: t("remove") }), [t]);
  const templateOptions = TEMPLATES.map((id) => ({ value: id, label: t(`templates.${id}`) }));
  const b = resume.basics;

  const editor = (
    <div className="space-y-5">
      <Section title={t("personal")}>
        <div className="flex items-start gap-4">
          <div className="shrink-0">
            {b.photo ? (
              <div className="relative">
                { }
                <img src={b.photo} alt={t("photo")} className="size-20 rounded-md object-cover ring-1 ring-border" />
                <Button
                  type="button"
                  variant="secondary"
                  size="icon"
                  className="absolute -top-2 -end-2 size-6 rounded-full"
                  onClick={() => setBasics("photo", "")}
                  aria-label={t("removePhoto")}
                >
                  <X className="size-3.5" />
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => photoRef.current?.click()}
                className="flex size-20 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-xs text-muted-foreground hover:bg-muted"
              >
                <ImagePlus className="size-5" aria-hidden />
                {t("addPhoto")}
              </button>
            )}
            <input
              ref={photoRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onPhoto(f);
                e.target.value = "";
              }}
            />
          </div>
          <div className="grid flex-1 gap-3 min-w-0">
            <Field id="rb-name" label={t("fullName")} value={b.name} onChange={(v) => setBasics("name", v)} placeholder={t("fullNamePlaceholder")} />
            <Field id="rb-title" label={t("jobTitle")} value={b.title} onChange={(v) => setBasics("title", v)} placeholder={t("jobTitlePlaceholder")} />
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field id="rb-email" type="email" dir="ltr" label={t("email")} value={b.email} onChange={(v) => setBasics("email", v)} />
          <Field id="rb-phone" type="tel" dir="ltr" label={t("phone")} value={b.phone} onChange={(v) => setBasics("phone", v)} />
          <Field id="rb-location" label={t("location")} value={b.location} onChange={(v) => setBasics("location", v)} placeholder={t("locationPlaceholder")} />
          <Field id="rb-website" dir="ltr" label={t("website")} value={b.website} onChange={(v) => setBasics("website", v)} placeholder="linkedin.com/in/…" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="rb-summary">{t("summary")}</Label>
          <Textarea id="rb-summary" rows={4} value={b.summary} onChange={(e) => setBasics("summary", e.target.value)} placeholder={t("summaryPlaceholder")} />
        </div>
      </Section>

      <Section title={t("experience")} onAdd={() => update((r) => ({ ...r, experience: [...r.experience, newExperience()] }))} addLabel={t("add")}>
        {resume.experience.length === 0 && <p className="text-sm text-muted-foreground">{t("emptySection")}</p>}
        {resume.experience.map((e, i) => {
          const set = (patch: Partial<typeof e>) =>
            update((r) => ({ ...r, experience: r.experience.map((x) => (x.id === e.id ? { ...x, ...patch } : x)) }));
          return (
            <div key={e.id} className="rounded-lg border p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium truncate">{e.role || e.company || t("newEntry")}</span>
                <ItemTools
                  index={i}
                  total={resume.experience.length}
                  labels={itemLabels}
                  onMove={(d) => update((r) => ({ ...r, experience: move(r.experience, i, d) }))}
                  onRemove={() => update((r) => ({ ...r, experience: r.experience.filter((x) => x.id !== e.id) }))}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id={`rb-e-role-${e.id}`} label={t("role")} value={e.role} onChange={(v) => set({ role: v })} />
                <Field id={`rb-e-company-${e.id}`} label={t("company")} value={e.company} onChange={(v) => set({ company: v })} />
                <Field id={`rb-e-start-${e.id}`} label={t("start")} value={e.start} onChange={(v) => set({ start: v })} placeholder={t("datePlaceholder")} />
                <div className="space-y-1.5">
                  <Field id={`rb-e-end-${e.id}`} label={t("end")} value={e.current ? "" : e.end} onChange={(v) => set({ end: v })} placeholder={e.current ? t("present") : t("datePlaceholder")} />
                </div>
                <Field id={`rb-e-loc-${e.id}`} label={t("location")} value={e.location} onChange={(v) => set({ location: v })} />
                <label className="flex items-center gap-2 self-end pb-2 text-sm">
                  <Checkbox checked={e.current} onCheckedChange={(c) => set({ current: c === true })} />
                  {t("currentJob")}
                </label>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`rb-e-desc-${e.id}`}>{t("description")}</Label>
                <Textarea id={`rb-e-desc-${e.id}`} rows={4} value={e.description} onChange={(ev) => set({ description: ev.target.value })} placeholder={t("descriptionPlaceholder")} />
              </div>
            </div>
          );
        })}
      </Section>

      <Section title={t("education")} onAdd={() => update((r) => ({ ...r, education: [...r.education, newEducation()] }))} addLabel={t("add")}>
        {resume.education.length === 0 && <p className="text-sm text-muted-foreground">{t("emptySection")}</p>}
        {resume.education.map((e, i) => {
          const set = (patch: Partial<typeof e>) =>
            update((r) => ({ ...r, education: r.education.map((x) => (x.id === e.id ? { ...x, ...patch } : x)) }));
          return (
            <div key={e.id} className="rounded-lg border p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium truncate">{e.degree || e.school || t("newEntry")}</span>
                <ItemTools
                  index={i}
                  total={resume.education.length}
                  labels={itemLabels}
                  onMove={(d) => update((r) => ({ ...r, education: move(r.education, i, d) }))}
                  onRemove={() => update((r) => ({ ...r, education: r.education.filter((x) => x.id !== e.id) }))}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id={`rb-d-degree-${e.id}`} label={t("degree")} value={e.degree} onChange={(v) => set({ degree: v })} />
                <Field id={`rb-d-school-${e.id}`} label={t("school")} value={e.school} onChange={(v) => set({ school: v })} />
                <Field id={`rb-d-start-${e.id}`} label={t("start")} value={e.start} onChange={(v) => set({ start: v })} placeholder={t("datePlaceholder")} />
                <Field id={`rb-d-end-${e.id}`} label={t("end")} value={e.end} onChange={(v) => set({ end: v })} placeholder={t("datePlaceholder")} />
                <Field id={`rb-d-loc-${e.id}`} label={t("location")} value={e.location} onChange={(v) => set({ location: v })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`rb-d-desc-${e.id}`}>{t("description")}</Label>
                <Textarea id={`rb-d-desc-${e.id}`} rows={2} value={e.description} onChange={(ev) => set({ description: ev.target.value })} />
              </div>
            </div>
          );
        })}
      </Section>

      <Section title={t("skills")}>
        {resume.skills.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {resume.skills.map((s, i) => (
              <li key={`${s}-${i}`} className="inline-flex items-center gap-1 rounded-full bg-muted ps-3 pe-1 py-1 text-sm">
                {s}
                <button
                  type="button"
                  className="rounded-full p-0.5 hover:bg-background"
                  aria-label={`${t("remove")}: ${s}`}
                  onClick={() => update((r) => ({ ...r, skills: r.skills.filter((_, j) => j !== i) }))}
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="flex gap-2">
          <Input
            aria-label={t("skills")}
            value={skillDraft}
            placeholder={t("skillPlaceholder")}
            onChange={(e) => setSkillDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSkills();
              }
            }}
          />
          <Button type="button" variant="outline" onClick={addSkills}>
            {t("add")}
          </Button>
        </div>
      </Section>

      <Section title={t("languages")} onAdd={() => update((r) => ({ ...r, languages: [...r.languages, newLanguage()] }))} addLabel={t("add")}>
        {resume.languages.length === 0 && <p className="text-sm text-muted-foreground">{t("emptySection")}</p>}
        {resume.languages.map((l, i) => {
          const set = (patch: Partial<typeof l>) =>
            update((r) => ({ ...r, languages: r.languages.map((x) => (x.id === l.id ? { ...x, ...patch } : x)) }));
          return (
            <div key={l.id} className="flex items-end gap-2">
              <div className="grid flex-1 gap-2 sm:grid-cols-2 min-w-0">
                <Field id={`rb-l-name-${l.id}`} label={t("language")} value={l.name} onChange={(v) => set({ name: v })} />
                <Field id={`rb-l-level-${l.id}`} label={t("level")} value={l.level} onChange={(v) => set({ level: v })} placeholder={t("levelPlaceholder")} />
              </div>
              <ItemTools
                index={i}
                total={resume.languages.length}
                labels={itemLabels}
                onMove={(d) => update((r) => ({ ...r, languages: move(r.languages, i, d) }))}
                onRemove={() => update((r) => ({ ...r, languages: r.languages.filter((x) => x.id !== l.id) }))}
              />
            </div>
          );
        })}
      </Section>

      <Section title={t("projects")} onAdd={() => update((r) => ({ ...r, projects: [...r.projects, newProject()] }))} addLabel={t("add")}>
        {resume.projects.length === 0 && <p className="text-sm text-muted-foreground">{t("emptySection")}</p>}
        {resume.projects.map((p, i) => {
          const set = (patch: Partial<typeof p>) =>
            update((r) => ({ ...r, projects: r.projects.map((x) => (x.id === p.id ? { ...x, ...patch } : x)) }));
          return (
            <div key={p.id} className="rounded-lg border p-3 sm:p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium truncate">{p.name || t("newEntry")}</span>
                <ItemTools
                  index={i}
                  total={resume.projects.length}
                  labels={itemLabels}
                  onMove={(d) => update((r) => ({ ...r, projects: move(r.projects, i, d) }))}
                  onRemove={() => update((r) => ({ ...r, projects: r.projects.filter((x) => x.id !== p.id) }))}
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field id={`rb-p-name-${p.id}`} label={t("projectName")} value={p.name} onChange={(v) => set({ name: v })} />
                <Field id={`rb-p-link-${p.id}`} dir="ltr" label={t("link")} value={p.link} onChange={(v) => set({ link: v })} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`rb-p-desc-${p.id}`}>{t("description")}</Label>
                <Textarea id={`rb-p-desc-${p.id}`} rows={3} value={p.description} onChange={(ev) => set({ description: ev.target.value })} />
              </div>
            </div>
          );
        })}
      </Section>

      <Card>
        <CardContent className="p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-semibold">{t("dataTitle")}</h2>
          <p className="text-sm text-muted-foreground">{t("storageNote")}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={exportJson}>
              <FileJson className="size-4" aria-hidden />
              {t("exportBackup")}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => importRef.current?.click()}>
              <Upload className="size-4" aria-hidden />
              {t("importBackup")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                if (window.confirm(t("confirmSample"))) setResume({ ...sampleResume(resume.lang), template: resume.template, accent: resume.accent });
              }}
            >
              <Sparkles className="size-4" aria-hidden />
              {t("loadSample")}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive"
              onClick={() => {
                if (window.confirm(t("confirmClear"))) setResume({ ...emptyResume(resume.lang), template: resume.template, accent: resume.accent });
              }}
            >
              <Eraser className="size-4" aria-hidden />
              {t("clearAll")}
            </Button>
            <input
              ref={importRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) importJson(f);
                e.target.value = "";
              }}
            />
          </div>
        </CardContent>
      </Card>
    </div>
  );

  const preview = (
    <div className="space-y-3">
      {fontError ? (
        <p className="rounded-md border border-destructive/40 p-4 text-sm text-destructive">{t("fontFailed")}</p>
      ) : !pdfData ? (
        <div className="flex aspect-[595/842] items-center justify-center rounded-md bg-muted text-sm text-muted-foreground">
          <Loader2 className="me-2 size-4 animate-spin" aria-hidden />
          {t("preparing")}
        </div>
      ) : (
        <PdfPages data={pdfData} label={(n, total) => t("pageLabel", { page: n, total })} />
      )}
    </div>
  );

  const controls = (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <ModePicker
        aria-label={t("template")}
        options={templateOptions}
        value={resume.template}
        onChange={(v: TemplateId) => update((r) => ({ ...r, template: v }))}
      />
      <div className="flex items-center gap-1.5" role="radiogroup" aria-label={t("accent")}>
        {ACCENTS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={resume.accent === c}
            aria-label={c}
            onClick={() => update((r) => ({ ...r, accent: c }))}
            className={`size-6 rounded-full ring-offset-2 ring-offset-background transition ${resume.accent === c ? "ring-2 ring-foreground" : ""}`}
            style={{ background: c }}
          />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Label htmlFor="rb-lang" className="text-sm whitespace-nowrap">
          {t("resumeLanguage")}
        </Label>
        <Select value={resume.lang} onValueChange={(v) => update((r) => ({ ...r, lang: v as ResumeLang }))}>
          <SelectTrigger id="rb-lang" className="h-9 w-[130px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {RESUME_LANGS.map((l) => (
              <SelectItem key={l} value={l}>
                {t(`langs.${l}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );

  return (
    <ToolShell
      slug={SLUG}
      title={tc(`tools.${SLUG}.name`)}
      sub={tc(`tools.${SLUG}.description`)}
      width="wide"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-3">
        {controls}
        <Button type="button" onClick={downloadPdf} disabled={!loaded || fontError} data-testid="resume-download">
          <Download className="size-4" aria-hidden />
          {t("downloadPdf")}
        </Button>
      </div>
      <div className="lg:hidden mb-4">
        <ModePicker
          aria-label={t("view")}
          options={[
            { value: "edit", label: t("edit") },
            { value: "preview", label: t("preview") },
          ]}
          value={mobileView}
          onChange={(v: "edit" | "preview") => setMobileView(v)}
        />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
        <div className={mobileView === "edit" ? "" : "hidden lg:block"}>{editor}</div>
        <div className={`lg:sticky lg:top-20 ${mobileView === "preview" ? "" : "hidden lg:block"}`}>
          {preview}
          <Button type="button" className="mt-4 w-full lg:hidden" onClick={downloadPdf} disabled={!loaded || fontError}>
            <Download className="size-4" aria-hidden />
            {t("downloadPdf")}
          </Button>
        </div>
      </div>
    </ToolShell>
  );
}
