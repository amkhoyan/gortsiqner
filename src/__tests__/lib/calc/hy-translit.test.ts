import { describe, it, expect } from "vitest";
import { hyToLatin, latinToHy, looksArmenian } from "@/lib/calc/hy-translit";

describe("hyToLatin", () => {
  it("everyday Latin", () => {
    expect(hyToLatin("Երևան", "simple")).toBe("Yerevan");
    expect(hyToLatin("Ոսկան", "simple")).toBe("Voskan");
    expect(hyToLatin("Խաչատրյան", "simple")).toBe("Khachatryan");
    expect(hyToLatin("Ղազարյան", "simple")).toBe("Ghazaryan");
    expect(hyToLatin("Գյումրի", "simple")).toBe("Gyumri");
    expect(hyToLatin("և", "simple")).toBe("yev");
    expect(hyToLatin("Հայաստան, 2026", "simple")).toBe("Hayastan, 2026");
    expect(hyToLatin("ԱՐԱՄ", "simple")).toBe("ARAM");
    expect(hyToLatin("Շուշի", "simple")).toBe("Shushi");
  });
  it("ISO 9985", () => {
    expect(hyToLatin("Երևան", "iso")).toBe("Erewan");
    expect(hyToLatin("Ճաշ", "iso")).toBe("Čaš");
    expect(hyToLatin("թիվ", "iso")).toBe("t'iv");
    expect(hyToLatin("ժամ", "iso")).toBe("žam");
  });
});

describe("latinToHy", () => {
  it("converts chat Latin", () => {
    expect(latinToHy("barev")).toBe("բարև");
    expect(latinToHy("du ev es")).toBe("դու և ես");
    expect(latinToHy("Yerevan")).toBe("Երևան");
    expect(latinToHy("vonc es")).toBe("ոնց ես");
    expect(latinToHy("hayer")).toBe("հայեր");
    expect(latinToHy("ynker")).toBe("ընկեր");
    expect(latinToHy("shnorhakalutyun")).toBe("շնորհակալություն");
    expect(latinToHy("lav e")).toBe("լավ է");
    expect(latinToHy("t'iv")).toBe("թիվ");
  });
  it("keeps punctuation and numbers", () => {
    expect(latinToHy("barev, 5 hat!")).toBe("բարև, 5 հատ!");
  });
});

describe("looksArmenian", () => {
  it("detects direction", () => {
    expect(looksArmenian("Բարև")).toBe(true);
    expect(looksArmenian("barev")).toBe(false);
  });
});
