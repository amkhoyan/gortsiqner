import { describe, it, expect } from "vitest";
import { amountInWords, hyNumber, ruNumber, enNumber, parseAmount, ruPlural } from "@/lib/calc/amount-in-words";

describe("parseAmount", () => {
  it("reads common separators", () => {
    expect(parseAmount("1 500,50")).toBe(1500.5);
    expect(parseAmount("1,500.50")).toBe(1500.5);
    expect(parseAmount("1.500,5")).toBe(1500.5);
    expect(parseAmount("1,500")).toBe(1500);
    expect(parseAmount("12,5")).toBe(12.5);
    expect(parseAmount("1'000'000")).toBe(1000000);
    expect(parseAmount("1.000.000")).toBe(1000000);
    expect(parseAmount("12.75")).toBe(12.75);
  });
  it("rejects junk and negatives", () => {
    expect(parseAmount("")).toBeNull();
    expect(parseAmount("abc")).toBeNull();
    expect(parseAmount("-5")).toBeNull();
  });
});

describe("Armenian numbers", () => {
  it("spells basics", () => {
    expect(hyNumber(0)).toBe("զրո");
    expect(hyNumber(10)).toBe("տասը");
    expect(hyNumber(15)).toBe("տասնհինգ");
    expect(hyNumber(21)).toBe("քսանմեկ");
    expect(hyNumber(99)).toBe("իննսունինը");
    expect(hyNumber(110)).toBe("հարյուր տասը");
    expect(hyNumber(110, true)).toBe("մեկ հարյուր տասը");
    expect(hyNumber(1945)).toBe("հազար ինը հարյուր քառասունհինգ");
    expect(hyNumber(1945, true)).toBe("մեկ հազար ինը հարյուր քառասունհինգ");
    expect(hyNumber(2_000_017)).toBe("երկու միլիոն տասնյոթ");
    expect(hyNumber(1_000_000, false)).toBe("մեկ միլիոն");
  });
  it("says plain «հարյուր», «հազար» by default, «մեկ» only before millions and up", () => {
    expect(hyNumber(100)).toBe("հարյուր");
    expect(hyNumber(1000)).toBe("հազար");
    expect(hyNumber(1100)).toBe("հազար հարյուր");
    expect(hyNumber(100_000)).toBe("հարյուր հազար");
    expect(hyNumber(101_000)).toBe("հարյուր մեկ հազար");
    expect(hyNumber(2000)).toBe("երկու հազար");
    expect(hyNumber(1_000_000)).toBe("մեկ միլիոն");
    expect(hyNumber(1_000_000_000)).toBe("մեկ միլիարդ");
    expect(hyNumber(1_001_000)).toBe("մեկ միլիոն մեկ հազար");
    expect(hyNumber(2_100_100)).toBe("երկու միլիոն մեկ հարյուր հազար մեկ հարյուր");
    expect(hyNumber(1_000_001_000)).toBe("մեկ միլիարդ մեկ հազար");
    expect(amountInWords(1000, { lang: "hy", currency: "none" })).toBe("Հազար");
  });
  it("formats AMD amounts", () => {
    expect(amountInWords(1500.5, { lang: "hy", currency: "AMD" })).toBe("Հազար հինգ հարյուր ՀՀ դրամ 50 լումա");
    expect(amountInWords(1500.5, { lang: "hy", currency: "AMD", sayOne: true })).toBe(
      "Մեկ հազար հինգ հարյուր ՀՀ դրամ 50 լումա",
    );
    expect(amountInWords(3, { lang: "hy", currency: "USD", minorInWords: true })).toBe("Երեք ԱՄՆ դոլար զրո ցենտ");
  });
});

describe("Russian numbers", () => {
  it("handles plurals", () => {
    expect(ruPlural(1, ["a", "b", "c"])).toBe("a");
    expect(ruPlural(3, ["a", "b", "c"])).toBe("b");
    expect(ruPlural(11, ["a", "b", "c"])).toBe("c");
    expect(ruPlural(22, ["a", "b", "c"])).toBe("b");
    expect(ruPlural(115, ["a", "b", "c"])).toBe("c");
  });
  it("agrees in gender", () => {
    expect(ruNumber(2001)).toBe("две тысячи один");
    expect(ruNumber(21, "f")).toBe("двадцать одна");
    expect(ruNumber(1_000_000)).toBe("один миллион");
    expect(ruNumber(5_000)).toBe("пять тысяч");
  });
  it("formats currency", () => {
    expect(amountInWords(21.01, { lang: "ru", currency: "RUB", minorInWords: true })).toBe(
      "Двадцать один российский рубль одна копейка",
    );
    expect(amountInWords(2, { lang: "ru", currency: "AMD" })).toBe("Два драма 00 лум");
    expect(amountInWords(1, { lang: "ru", currency: "AMD", minorInWords: false })).toBe("Один драм 00 лум");
  });
});

describe("English numbers", () => {
  it("spells and formats", () => {
    expect(enNumber(0)).toBe("zero");
    expect(enNumber(42)).toBe("forty-two");
    expect(enNumber(1_000_101)).toBe("one million one hundred one");
    expect(amountInWords(1.01, { lang: "en", currency: "USD" })).toBe("One US dollar and 01 cent");
    expect(amountInWords(250, { lang: "en", currency: "none" })).toBe("Two hundred fifty");
  });
  it("rejects out of range", () => {
    expect(() => amountInWords(1e16, { lang: "en", currency: "none" })).toThrow();
  });
});
