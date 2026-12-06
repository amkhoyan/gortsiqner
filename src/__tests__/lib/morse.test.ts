import { describe, it, expect } from "vitest";
import {
  ARMENIAN_LETTERS,
  RUSSIAN_LETTERS,
  LATIN_LETTERS,
  COMMON_SYMBOLS,
  ARMENIAN_SYMBOL_CLASHES,
  encodeText,
  decodeMorse,
  dominantAlphabet,
  alphabetForLocale,
  UNKNOWN_MARK,
} from "@/lib/morse";

describe("morse tables", () => {
  it("has no duplicate codes inside one alphabet, except the known Armenian clashes", () => {
    for (const table of [RUSSIAN_LETTERS, LATIN_LETTERS]) {
      const codes = [...Object.values(table), ...Object.values(COMMON_SYMBOLS)];
      expect(new Set(codes).size).toBe(codes.length);
    }
    const symbols = Object.entries(COMMON_SYMBOLS).filter(([ch]) => !(ch in ARMENIAN_SYMBOL_CLASHES));
    const codes = [...Object.values(ARMENIAN_LETTERS), ...symbols.map(([, c]) => c)];
    expect(new Set(codes).size).toBe(codes.length);
    for (const [sym, letter] of Object.entries(ARMENIAN_SYMBOL_CLASHES)) {
      expect(COMMON_SYMBOLS[sym]).toBe(ARMENIAN_LETTERS[letter]);
    }
  });

  it("covers the whole Armenian and Russian alphabets", () => {
    expect(Object.keys(ARMENIAN_LETTERS)).toHaveLength(36); // 38 letters, Է and Օ share codes
    expect(Object.keys(RUSSIAN_LETTERS)).toHaveLength(32); // 33 letters, Ё shares Е
  });
});

describe("encodeText", () => {
  it("encodes Latin text as before", () => {
    expect(encodeText("SOS sos").morse).toBe("... --- ... / ... --- ...");
  });

  it("encodes Armenian, including ու, և, Է and Օ", () => {
    const r = encodeText("Բարև ձուկ");
    expect(r.morse).toBe("-... .- .-. . .-- / -..-. ..- -.-");
    expect(r.alphabets).toEqual(["armenian"]);
    expect(encodeText("Էօ").morse).toBe(". ---");
  });

  it("encodes Russian, Ё as Е", () => {
    expect(encodeText("Ёж щи").morse).toBe(". ...- / --.- ..");
    expect(encodeText("съел").morse).toBe("... --.-- . .-..");
  });

  it("detects mixed alphabets and reports unsupported characters", () => {
    const r = encodeText("Hi Բարև Привет՝ ★");
    expect(r.alphabets).toEqual(["armenian", "russian", "latin"]);
    expect(r.unsupported).toEqual(["՝", "★"]);
  });

  it("reports symbols that clash with Armenian letters", () => {
    expect(encodeText("Բարև a/b").clashes).toEqual(["/"]);
    expect(encodeText("hi a/b").clashes).toEqual([]);
  });

  it("uses ---... for the Armenian full stop", () => {
    expect(encodeText("Այո։").morse).toBe(".- .--- --- ---...");
  });
});

describe("decodeMorse", () => {
  it("reads the same code differently per alphabet", () => {
    expect(decodeMorse("-.--", "latin").text).toBe("Y");
    expect(decodeMorse("-.--", "russian").text).toBe("Ы");
    expect(decodeMorse("-.--", "armenian").text).toBe("Ը");
  });

  it("round-trips Armenian text", () => {
    const { morse } = encodeText("Բարև ձուկ։");
    expect(decodeMorse(morse, "armenian").text).toBe("ԲԱՐԵՎ ՁՈՒԿ։");
  });

  it("round-trips Russian text", () => {
    const { morse } = encodeText("Привет, мир!");
    expect(decodeMorse(morse, "russian").text).toBe("ПРИВЕТ, МИР!");
  });

  it("flags codes the alphabet does not have", () => {
    const r = decodeMorse("---. .-.-", "latin");
    expect(r.text).toBe(UNKNOWN_MARK + UNKNOWN_MARK);
    expect(r.unknown).toEqual(["---.", ".-.-"]);
  });

  it("accepts pasted · and − characters", () => {
    expect(decodeMorse("·− −···", "latin").text).toBe("AB");
  });
});

describe("helpers", () => {
  it("finds the dominant alphabet", () => {
    expect(dominantAlphabet("Բարև hi")).toBe("armenian");
    expect(dominantAlphabet("Привет")).toBe("russian");
    expect(dominantAlphabet("123")).toBeNull();
  });

  it("maps locales to a default alphabet", () => {
    expect(alphabetForLocale("hy")).toBe("armenian");
    expect(alphabetForLocale("hy-x-armglish")).toBe("armenian");
    expect(alphabetForLocale("ru")).toBe("russian");
    expect(alphabetForLocale("de")).toBe("latin");
  });
});
