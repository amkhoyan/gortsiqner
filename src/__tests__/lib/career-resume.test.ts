import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  RESUME_LANGS,
  TEMPLATES,
  backupJson,
  dateRange,
  descriptionBlocks,
  emptyResume,
  fileBaseName,
  parseResume,
  sampleResume,
} from "@/lib/career/resume";
import { buildResumePdf, type FontData } from "@/lib/career/resume-pdf";

const fontDir = join(process.cwd(), "public", "fonts", "resume");
const fonts: FontData = {
  normal: readFileSync(join(fontDir, "ResumeSans-Regular.ttf")).toString("base64"),
  bold: readFileSync(join(fontDir, "ResumeSans-Bold.ttf")).toString("base64"),
};

describe("resume model", () => {
  it("splits descriptions into bullets and paragraphs", () => {
    expect(descriptionBlocks("Intro\n- one\n• two\n\n* three\n-")).toEqual([
      { bullet: false, text: "Intro" },
      { bullet: true, text: "one" },
      { bullet: true, text: "two" },
      { bullet: true, text: "three" },
    ]);
  });

  it("formats date ranges", () => {
    expect(dateRange("2020", "2022", false, "Present")).toBe("2020 – 2022");
    expect(dateRange("2020", "", true, "Present")).toBe("2020 – Present");
    expect(dateRange("", "2022", false, "Present")).toBe("2022");
    expect(dateRange("", "", false, "Present")).toBe("");
  });

  it("round-trips a backup and rejects junk", () => {
    const r = sampleResume("hy");
    const back = parseResume(JSON.parse(backupJson(r)));
    expect(back).toEqual(r);
    expect(parseResume(null)).toBeNull();
    expect(parseResume({ foo: 1 })).toBeNull();
    const fixed = parseResume({ basics: { name: 5, photo: "javascript:x" }, template: "nope", accent: "red", skills: ["a", 3, " "] });
    expect(fixed?.template).toBe("classic");
    expect(fixed?.basics.name).toBe("");
    expect(fixed?.basics.photo).toBe("");
    expect(fixed?.skills).toEqual(["a"]);
  });

  it("names files in the resume language", () => {
    expect(fileBaseName(sampleResume("hy"))).toBe("Աննա-Պետրոսյան-ռեզյումե");
    expect(fileBaseName(emptyResume("en"))).toBe("resume");
  });
});

describe("resume PDF", () => {
  for (const template of TEMPLATES) {
    for (const lang of RESUME_LANGS) {
      it(`builds ${template} / ${lang} with the embedded font`, () => {
        const r = { ...sampleResume(lang), template };
        const doc = buildResumePdf(r, fonts);
        const out = doc.output();
        expect(out.startsWith("%PDF-")).toBe(true);
        expect(out).toContain("ResumeSans");
        expect(doc.getNumberOfPages()).toBe(1);
      });
    }
  }

  it("flows long content onto more pages", () => {
    const r = sampleResume("hy");
    r.template = "modern";
    r.experience = Array.from({ length: 12 }, () => ({ ...r.experience[0], id: Math.random().toString() }));
    const doc = buildResumePdf(r, fonts);
    expect(doc.getNumberOfPages()).toBeGreaterThan(1);
  });

  it("builds an empty resume", () => {
    expect(buildResumePdf(emptyResume("en"), fonts).getNumberOfPages()).toBe(1);
  });
});
