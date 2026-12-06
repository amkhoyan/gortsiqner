/**
 * Draws a Resume into an A4 PDF with jsPDF. This is the only renderer: the
 * editor's live preview shows this very PDF (rendered by pdf.js), so what you
 * see is what you download.
 *
 * Font: "ResumeSans", a merge of Noto Sans (Latin, Cyrillic) and Noto Sans
 * Armenian, regular and bold, served from /fonts/resume/ (SIL OFL 1.1). The
 * built-in PDF fonts have no Armenian or Cyrillic, so it is always embedded.
 */

import { jsPDF } from "jspdf";
import {
  RESUME_LABELS,
  contactItems,
  dateRange,
  descriptionBlocks,
  type Resume,
  type ResumeLabels,
} from "./resume";

export const FONT_FAMILY = "ResumeSans";
export const FONT_FILES = {
  normal: "/fonts/resume/ResumeSans-Regular.ttf",
  bold: "/fonts/resume/ResumeSans-Bold.ttf",
} as const;

export interface FontData {
  normal: string; // base64 TTF
  bold: string;
}

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_Y = 42;

const INK = "#1f2328";
const MUTED = "#5b6470";
const RULE = "#d7dbe0";

function bytesToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(bin);
}

let fontPromise: Promise<FontData> | null = null;

/** Fetches the two TTF files once per page load. `resolve` maps a public path to a URL. */
export function loadResumeFonts(resolve: (p: string) => string = (p) => p): Promise<FontData> {
  if (!fontPromise) {
    fontPromise = Promise.all(
      [FONT_FILES.normal, FONT_FILES.bold].map(async (p) => {
        const res = await fetch(resolve(p));
        if (!res.ok) throw new Error(`font ${p}: ${res.status}`);
        return bytesToBase64(await res.arrayBuffer());
      })
    ).then(([normal, bold]) => ({ normal, bold }));
    fontPromise.catch(() => {
      fontPromise = null;
    });
  }
  return fontPromise;
}

/** Mixes a hex colour with white; t = 0 gives the colour, 1 gives white. */
function tintHex(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (255 - c) * t));
  return "#" + ch.map((c) => c.toString(16).padStart(2, "0")).join("");
}

interface TextOpts {
  size: number;
  bold?: boolean;
  color?: string;
  lineHeight?: number;
  align?: "left" | "center" | "right";
  indent?: number;
  charSpace?: number;
}

class Page {
  constructor(
    readonly doc: jsPDF,
    private readonly onNewPage: (n: number) => void
  ) {}
  go(n: number) {
    while (this.doc.getNumberOfPages() < n) {
      this.doc.addPage();
      this.onNewPage(this.doc.getNumberOfPages());
    }
    this.doc.setPage(n);
  }
}

/** A vertical flow of text in one column; moves on to the next page when full. */
class Column {
  page = 1;
  constructor(
    private readonly pages: Page,
    readonly x: number,
    readonly width: number,
    public y: number
  ) {}

  get doc() {
    return this.pages.doc;
  }

  space(h: number) {
    this.y += h;
  }

  /** Makes sure `h` points fit below the cursor; otherwise starts the next page. */
  need(h: number) {
    if (this.y + h > PAGE_H - MARGIN_Y) {
      this.page += 1;
      this.y = MARGIN_Y;
    }
    this.pages.go(this.page);
  }

  font(o: TextOpts) {
    this.doc.setFont(FONT_FAMILY, o.bold ? "bold" : "normal");
    this.doc.setFontSize(o.size);
    this.doc.setTextColor(o.color ?? INK);
  }

  lines(text: string, o: TextOpts, width = this.width): string[] {
    this.font(o);
    return this.doc.splitTextToSize(text, width - (o.indent ?? 0)) as string[];
  }

  text(text: string, o: TextOpts) {
    if (!text.trim()) return;
    const lh = o.size * (o.lineHeight ?? 1.32);
    for (const line of this.lines(text, o)) {
      this.need(lh);
      this.font(o);
      const x =
        o.align === "center" ? this.x + this.width / 2 : o.align === "right" ? this.x + this.width : this.x + (o.indent ?? 0);
      this.doc.text(line, x, this.y, { baseline: "top", align: o.align ?? "left", charSpace: o.charSpace });
      this.y += lh;
    }
  }

  /** Left text (wrapped) with a right-aligned note on its first line, e.g. a role and its dates. */
  pair(left: string, right: string, lo: TextOpts, ro: TextOpts) {
    this.font(ro);
    const rw = right ? this.doc.getTextWidth(right) + 10 : 0;
    const lh = lo.size * (lo.lineHeight ?? 1.32);
    const ls = left.trim() ? this.lines(left, lo, this.width - rw) : [""];
    ls.forEach((line, i) => {
      this.need(lh);
      this.font(lo);
      if (line) this.doc.text(line, this.x, this.y, { baseline: "top" });
      if (i === 0 && right) {
        this.font(ro);
        this.doc.text(right, this.x + this.width, this.y + (lo.size - ro.size) * 0.6, { baseline: "top", align: "right" });
      }
      this.y += lh;
    });
  }

  description(text: string, o: TextOpts, bulletColor: string) {
    const lh = o.size * (o.lineHeight ?? 1.36);
    for (const b of descriptionBlocks(text)) {
      if (!b.bullet) {
        this.text(b.text, o);
        continue;
      }
      const ls = this.lines(b.text, { ...o, indent: 11 });
      ls.forEach((line, i) => {
        this.need(lh);
        if (i === 0) {
          this.doc.setFillColor(bulletColor);
          this.doc.circle(this.x + 3, this.y + o.size * 0.55, 1.3, "F");
        }
        this.font(o);
        this.doc.text(line, this.x + 11, this.y, { baseline: "top" });
        this.y += lh;
      });
    }
  }
}

function newDoc(fonts: FontData, title: string): jsPDF {
  const doc = new jsPDF({ unit: "pt", format: "a4", compress: true });
  doc.addFileToVFS("ResumeSans-Regular.ttf", fonts.normal);
  doc.addFileToVFS("ResumeSans-Bold.ttf", fonts.bold);
  doc.addFont("ResumeSans-Regular.ttf", FONT_FAMILY, "normal");
  doc.addFont("ResumeSans-Bold.ttf", FONT_FAMILY, "bold");
  doc.setFont(FONT_FAMILY, "normal");
  doc.setProperties({ title, creator: "Gortsiqner Resume Builder" });
  return doc;
}

function drawPhoto(doc: jsPDF, photo: string, x: number, y: number, size: number) {
  if (!photo) return;
  try {
    doc.addImage(photo, photo.startsWith("data:image/png") ? "PNG" : "JPEG", x, y, size, size);
  } catch {
    /* a broken image never blocks the export */
  }
}

/** Shared body: the entries of each section, drawn into a column. */
function entries(
  col: Column,
  r: Resume,
  L: ResumeLabels,
  heading: (label: string) => void,
  opts: { accent: string; withSkills: boolean; withLanguages: boolean; withSummary: boolean }
) {
  const body: TextOpts = { size: 9.5, color: INK };
  const meta: TextOpts = { size: 9, color: MUTED };
  const title: TextOpts = { size: 10.5, bold: true, color: INK };

  if (opts.withSummary && r.basics.summary.trim()) {
    heading(L.summary);
    col.description(r.basics.summary, body, opts.accent);
    col.space(10);
  }

  const exp = r.experience.filter((e) => e.role.trim() || e.company.trim());
  if (exp.length) {
    heading(L.experience);
    exp.forEach((e, i) => {
      col.need(40);
      col.pair(e.role || e.company, dateRange(e.start, e.end, e.current, L.present), title, meta);
      const sub = [e.role ? e.company : "", e.location].map((s) => s.trim()).filter(Boolean).join(", ");
      if (sub) col.text(sub, { ...meta, color: opts.accent });
      col.space(2);
      col.description(e.description, body, opts.accent);
      col.space(i === exp.length - 1 ? 10 : 8);
    });
  }

  const edu = r.education.filter((e) => e.degree.trim() || e.school.trim());
  if (edu.length) {
    heading(L.education);
    edu.forEach((e, i) => {
      col.need(36);
      col.pair(e.degree || e.school, dateRange(e.start, e.end, false, L.present), title, meta);
      const sub = [e.degree ? e.school : "", e.location].map((s) => s.trim()).filter(Boolean).join(", ");
      if (sub) col.text(sub, { ...meta, color: opts.accent });
      col.space(2);
      col.description(e.description, body, opts.accent);
      col.space(i === edu.length - 1 ? 10 : 8);
    });
  }

  const prj = r.projects.filter((p) => p.name.trim());
  if (prj.length) {
    heading(L.projects);
    prj.forEach((p, i) => {
      col.need(30);
      col.pair(p.name, p.link.trim(), title, meta);
      col.space(2);
      col.description(p.description, body, opts.accent);
      col.space(i === prj.length - 1 ? 10 : 8);
    });
  }

  if (opts.withSkills && r.skills.length) {
    heading(L.skills);
    col.text(r.skills.join("  ·  "), body);
    col.space(10);
  }

  const langs = r.languages.filter((l) => l.name.trim());
  if (opts.withLanguages && langs.length) {
    heading(L.languages);
    col.text(langs.map((l) => (l.level.trim() ? `${l.name.trim()} (${l.level.trim()})` : l.name.trim())).join("  ·  "), body);
    col.space(10);
  }
}

function classic(doc: jsPDF, r: Resume, L: ResumeLabels) {
  const pages = new Page(doc, () => {});
  const x = 50;
  const w = PAGE_W - 100;
  const accent = r.accent;
  const hasPhoto = !!r.basics.photo;
  const photoSize = 72;
  const head = new Column(pages, x, hasPhoto ? w - photoSize - 16 : w, MARGIN_Y);
  const align = hasPhoto ? "left" : "center";

  if (hasPhoto) drawPhoto(doc, r.basics.photo, x + w - photoSize, MARGIN_Y, photoSize);
  head.text(r.basics.name, { size: 24, bold: true, align, lineHeight: 1.2 });
  head.text(r.basics.title, { size: 12, color: accent, align });
  head.space(4);
  head.text(contactItems(r.basics).join("   ·   "), { size: 9, color: MUTED, align });

  const col = new Column(pages, x, w, Math.max(head.y, hasPhoto ? MARGIN_Y + photoSize : 0) + 10);
  doc.setDrawColor(accent);
  doc.setLineWidth(1.2);
  doc.line(x, col.y, x + w, col.y);
  col.space(14);

  const heading = (label: string) => {
    col.need(40);
    col.text(label.toUpperCase(), { size: 10, bold: true, color: accent, charSpace: 0.6 });
    doc.setDrawColor(RULE);
    doc.setLineWidth(0.6);
    doc.line(x, col.y + 1, x + w, col.y + 1);
    col.space(7);
  };
  entries(col, r, L, heading, { accent, withSkills: true, withLanguages: true, withSummary: true });
}

function modern(doc: jsPDF, r: Resume, L: ResumeLabels) {
  const accent = r.accent;
  const sideW = 182;
  const paintSide = () => {
    doc.setFillColor(accent);
    doc.rect(0, 0, sideW, PAGE_H, "F");
  };
  paintSide();
  const pages = new Page(doc, paintSide);

  // Sidebar: photo, contact, skills, languages.
  const side = new Column(pages, 22, sideW - 44, MARGIN_Y);
  const white = "#ffffff";
  const soft = tintHex(accent, 0.78);
  if (r.basics.photo) {
    const s = 100;
    drawPhoto(doc, r.basics.photo, (sideW - s) / 2, side.y, s);
    side.space(s + 18);
  }
  const sideHeading = (label: string) => {
    side.need(36);
    side.text(label.toUpperCase(), { size: 9.5, bold: true, color: white, charSpace: 0.6 });
    doc.setDrawColor(soft);
    doc.setLineWidth(0.6);
    doc.line(side.x, side.y + 1, side.x + side.width, side.y + 1);
    side.space(7);
  };
  const contacts = contactItems(r.basics);
  if (contacts.length) {
    sideHeading(L.contact);
    contacts.forEach((c) => {
      side.text(c, { size: 9, color: white });
      side.space(3);
    });
    side.space(12);
  }
  if (r.skills.length) {
    sideHeading(L.skills);
    r.skills.forEach((s) => {
      side.text(s, { size: 9, color: white });
      side.space(2);
    });
    side.space(12);
  }
  const langs = r.languages.filter((l) => l.name.trim());
  if (langs.length) {
    sideHeading(L.languages);
    langs.forEach((l) => {
      side.text(l.name, { size: 9, bold: true, color: white });
      if (l.level.trim()) side.text(l.level, { size: 8.5, color: soft });
      side.space(4);
    });
  }

  // Main column.
  const x = sideW + 26;
  const w = PAGE_W - x - 36;
  const col = new Column(pages, x, w, MARGIN_Y);
  col.text(r.basics.name, { size: 24, bold: true, lineHeight: 1.2 });
  col.text(r.basics.title, { size: 12.5, color: accent });
  col.space(16);
  const heading = (label: string) => {
    col.need(40);
    col.text(label.toUpperCase(), { size: 10.5, bold: true, color: accent, charSpace: 0.6 });
    doc.setDrawColor(accent);
    doc.setLineWidth(1);
    doc.line(x, col.y + 1, x + 26, col.y + 1);
    col.space(8);
  };
  entries(col, r, L, heading, { accent, withSkills: false, withLanguages: false, withSummary: true });
}

function minimal(doc: jsPDF, r: Resume, L: ResumeLabels) {
  const pages = new Page(doc, () => {});
  const x = 48;
  const labelW = 104;
  const cx = x + labelW + 14;
  const w = PAGE_W - cx - 48;
  const accent = r.accent;
  const hasPhoto = !!r.basics.photo;
  const photoSize = 64;

  const head = new Column(pages, x, PAGE_W - 2 * x - (hasPhoto ? photoSize + 16 : 0), MARGIN_Y + 6);
  if (hasPhoto) drawPhoto(doc, r.basics.photo, PAGE_W - x - photoSize, MARGIN_Y, photoSize);
  head.text(r.basics.name, { size: 26, lineHeight: 1.2 });
  head.text(r.basics.title, { size: 11.5, color: MUTED });
  head.space(6);
  head.text(contactItems(r.basics).join("     "), { size: 9, color: accent });

  const col = new Column(pages, cx, w, Math.max(head.y, hasPhoto ? MARGIN_Y + photoSize : 0) + 24);
  const heading = (label: string) => {
    col.need(40);
    doc.setFont(FONT_FAMILY, "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(accent);
    const ls = doc.splitTextToSize(label.toUpperCase(), labelW) as string[];
    ls.forEach((l, i) => doc.text(l, x, col.y + 1.5 + i * 11, { baseline: "top" }));
  };
  entries(col, r, L, heading, { accent, withSkills: true, withLanguages: true, withSummary: true });
}

/** Builds the PDF for a resume. Fonts must be loaded first (see loadResumeFonts). */
export function buildResumePdf(r: Resume, fonts: FontData): jsPDF {
  const L = RESUME_LABELS[r.lang];
  const doc = newDoc(fonts, r.basics.name.trim() || "Resume");
  if (r.template === "modern") modern(doc, r, L);
  else if (r.template === "minimal") minimal(doc, r, L);
  else classic(doc, r, L);
  return doc;
}
