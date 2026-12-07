/**
 * Spell a number or a money amount in words, in Armenian, Russian or English.
 * Written for invoices, contracts and payment orders, where the amount must
 * appear in words next to the digits.
 *
 * Integers up to 999 trillion are supported (below Number.MAX_SAFE_INTEGER).
 * Money amounts carry two minor-unit digits (luma, cents, kopecks).
 */

export type WordsLang = "hy" | "ru" | "en";
export type CurrencyCode = "AMD" | "USD" | "EUR" | "RUB" | "none";

export const MAX_AMOUNT = 999_999_999_999_999;

/* ── Input parsing ──────────────────────────────────────────────────────── */

/**
 * Parse a typed amount such as "1 500,50", "1,500.50", "1'500" or "12.5".
 * Spaces, apostrophes and underscores are thousand separators. When both
 * "," and "." appear, the last one is the decimal mark. A lone comma is a
 * decimal mark only when one or two digits follow it at the end.
 * Returns null for anything that is not a non-negative number.
 */
export function parseAmount(input: string): number | null {
  let s = input.trim().replace(/[\s '’_]/g, "");
  if (!s) return null;
  const lastComma = s.lastIndexOf(",");
  const lastDot = s.lastIndexOf(".");
  if (lastComma !== -1 && lastDot !== -1) {
    const dec = lastComma > lastDot ? "," : ".";
    const thou = dec === "," ? "." : ",";
    s = s.split(thou).join("");
    if (dec === ",") s = s.replace(",", ".");
  } else if (lastComma !== -1) {
    const commas = s.split(",").length - 1;
    if (commas === 1 && /,\d{1,2}$/.test(s)) s = s.replace(",", ".");
    else s = s.split(",").join("");
  } else if (lastDot !== -1 && s.split(".").length > 2) {
    // "1.500.000": dots as thousand separators. A single dot is a decimal mark.
    s = s.split(".").join("");
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Split an amount into whole units and two-digit minor units (rounded). */
export function splitAmount(amount: number): { whole: number; minor: number } {
  const cents = Math.round(amount * 100);
  return { whole: Math.floor(cents / 100), minor: cents % 100 };
}

/* ── Armenian ───────────────────────────────────────────────────────────── */

const HY_UNITS = ["", "մեկ", "երկու", "երեք", "չորս", "հինգ", "վեց", "յոթ", "ութ", "ինը"];
const HY_TEENS = ["տասը", "տասնմեկ", "տասներկու", "տասներեք", "տասնչորս", "տասնհինգ", "տասնվեց", "տասնյոթ", "տասնութ", "տասնինը"];
const HY_TENS = ["", "", "քսան", "երեսուն", "քառասուն", "հիսուն", "վաթսուն", "յոթանասուն", "ութսուն", "իննսուն"];
const HY_SCALES = ["", "հազար", "միլիոն", "միլիարդ", "տրիլիոն"];

function hyBelow100(n: number): string {
  if (n < 10) return HY_UNITS[n];
  if (n < 20) return HY_TEENS[n - 10];
  // Tens and units are written as one word: քսանմեկ, իննսունինը.
  return HY_TENS[Math.floor(n / 10)] + HY_UNITS[n % 10];
}

function hyBelow1000(n: number, sayOne: boolean): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(h === 1 && !sayOne ? "հարյուր" : `${HY_UNITS[h]} հարյուր`);
  if (rest > 0) parts.push(hyBelow100(rest));
  return parts.join(" ");
}

/**
 * Armenian words for a whole number. Standard Armenian says "հարյուր",
 * "հազար" for 100 and 1000; with `sayOne` they read "մեկ հարյուր",
 * "մեկ հազար", which some document templates ask for. Millions and up
 * always take "մեկ", and so does everything after them.
 */
export function hyNumber(n: number, sayOne = false): string {
  if (n === 0) return "զրո";
  const groups = toGroups(n);
  const parts: string[] = [];
  // After a million or more, «մեկ» comes back: «մեկ միլիոն մեկ հազար»,
  // not «մեկ միլիոն հազար».
  let one = sayOne;
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    if (i === 0) parts.push(hyBelow1000(g, one));
    else if (g === 1 && i === 1 && !one) parts.push(HY_SCALES[i]);
    else parts.push(`${hyBelow1000(g, one)} ${HY_SCALES[i]}`);
    if (i >= 2) one = true;
  }
  return parts.join(" ");
}

/* ── Russian ────────────────────────────────────────────────────────────── */

type Gender = "m" | "f" | "n";
const RU_UNITS_M = ["", "один", "два", "три", "четыре", "пять", "шесть", "семь", "восемь", "девять"];
const RU_TEENS = ["десять", "одиннадцать", "двенадцать", "тринадцать", "четырнадцать", "пятнадцать", "шестнадцать", "семнадцать", "восемнадцать", "девятнадцать"];
const RU_TENS = ["", "", "двадцать", "тридцать", "сорок", "пятьдесят", "шестьдесят", "семьдесят", "восемьдесят", "девяносто"];
const RU_HUNDREDS = ["", "сто", "двести", "триста", "четыреста", "пятьсот", "шестьсот", "семьсот", "восемьсот", "девятьсот"];
const RU_SCALES: { forms: [string, string, string]; gender: Gender }[] = [
  { forms: ["", "", ""], gender: "m" },
  { forms: ["тысяча", "тысячи", "тысяч"], gender: "f" },
  { forms: ["миллион", "миллиона", "миллионов"], gender: "m" },
  { forms: ["миллиард", "миллиарда", "миллиардов"], gender: "m" },
  { forms: ["триллион", "триллиона", "триллионов"], gender: "m" },
];

/** Russian plural form: 1 рубль, 2 рубля, 5 рублей (11–14 take the "many" form). */
export function ruPlural(n: number, forms: [string, string, string]): string {
  const m100 = n % 100;
  const m10 = n % 10;
  if (m100 >= 11 && m100 <= 14) return forms[2];
  if (m10 === 1) return forms[0];
  if (m10 >= 2 && m10 <= 4) return forms[1];
  return forms[2];
}

function ruBelow1000(n: number, gender: Gender): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(RU_HUNDREDS[h]);
  if (rest >= 10 && rest < 20) parts.push(RU_TEENS[rest - 10]);
  else {
    const t = Math.floor(rest / 10);
    const u = rest % 10;
    if (t) parts.push(RU_TENS[t]);
    if (u) {
      if (u === 1) parts.push(gender === "f" ? "одна" : gender === "n" ? "одно" : "один");
      else if (u === 2) parts.push(gender === "f" ? "две" : "два");
      else parts.push(RU_UNITS_M[u]);
    }
  }
  return parts.join(" ");
}

/** Russian words for a whole number; `gender` agrees with the counted noun. */
export function ruNumber(n: number, gender: Gender = "m"): string {
  if (n === 0) return "ноль";
  const groups = toGroups(n);
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    const g = groups[i];
    if (g === 0) continue;
    const scale = RU_SCALES[i];
    parts.push(ruBelow1000(g, i === 0 ? gender : scale.gender));
    if (i > 0) parts.push(ruPlural(g, scale.forms));
  }
  return parts.join(" ");
}

/* ── English ────────────────────────────────────────────────────────────── */

const EN_UNITS = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const EN_TEENS = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const EN_TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const EN_SCALES = ["", "thousand", "million", "billion", "trillion"];

function enBelow1000(n: number): string {
  const parts: string[] = [];
  const h = Math.floor(n / 100);
  const rest = n % 100;
  if (h) parts.push(`${EN_UNITS[h]} hundred`);
  if (rest >= 10 && rest < 20) parts.push(EN_TEENS[rest - 10]);
  else if (rest >= 20) parts.push(EN_TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${EN_UNITS[rest % 10]}` : ""));
  else if (rest > 0) parts.push(EN_UNITS[rest]);
  return parts.join(" ");
}

export function enNumber(n: number): string {
  if (n === 0) return "zero";
  const groups = toGroups(n);
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    parts.push(enBelow1000(groups[i]) + (i ? ` ${EN_SCALES[i]}` : ""));
  }
  return parts.join(" ");
}

/* ── Shared ─────────────────────────────────────────────────────────────── */

function toGroups(n: number): number[] {
  if (!Number.isInteger(n) || n < 0 || n > MAX_AMOUNT) throw new RangeError("out of range");
  const groups: number[] = [];
  let rest = n;
  while (rest > 0) {
    groups.push(rest % 1000);
    rest = Math.floor(rest / 1000);
  }
  return groups.length ? groups : [0];
}

export function numberInWords(n: number, lang: WordsLang, sayOne = false): string {
  if (lang === "hy") return hyNumber(n, sayOne);
  if (lang === "ru") return ruNumber(n);
  return enNumber(n);
}

interface CurrencyWords {
  hy: [string, string];
  ru: { major: [string, string, string]; majorGender: Gender; minor: [string, string, string]; minorGender: Gender };
  en: { major: [string, string]; minor: [string, string] };
}

/** Unit names. Armenian nouns stay singular after a number. */
export const CURRENCY_WORDS: Record<Exclude<CurrencyCode, "none">, CurrencyWords> = {
  AMD: {
    hy: ["ՀՀ դրամ", "լումա"],
    ru: { major: ["драм", "драма", "драмов"], majorGender: "m", minor: ["лума", "лумы", "лум"], minorGender: "f" },
    en: { major: ["Armenian dram", "Armenian drams"], minor: ["luma", "luma"] },
  },
  USD: {
    hy: ["ԱՄՆ դոլար", "ցենտ"],
    ru: { major: ["доллар США", "доллара США", "долларов США"], majorGender: "m", minor: ["цент", "цента", "центов"], minorGender: "m" },
    en: { major: ["US dollar", "US dollars"], minor: ["cent", "cents"] },
  },
  EUR: {
    hy: ["եվրո", "ցենտ"],
    ru: { major: ["евро", "евро", "евро"], majorGender: "m", minor: ["евроцент", "евроцента", "евроцентов"], minorGender: "m" },
    en: { major: ["euro", "euros"], minor: ["cent", "cents"] },
  },
  RUB: {
    hy: ["ՌԴ ռուբլի", "կոպեկ"],
    ru: { major: ["российский рубль", "российских рубля", "российских рублей"], majorGender: "m", minor: ["копейка", "копейки", "копеек"], minorGender: "f" },
    en: { major: ["Russian ruble", "Russian rubles"], minor: ["kopeck", "kopecks"] },
  },
};

export interface AmountOptions {
  lang: WordsLang;
  currency: CurrencyCode;
  /** Spell the minor units in words (true) or keep them as two digits (false). */
  minorInWords?: boolean;
  /** Armenian: "մեկ հարյուր / մեկ հազար" instead of "հարյուր / հազար". */
  sayOne?: boolean;
  /** Capitalise the first letter. */
  capitalize?: boolean;
}

function cap(s: string): string {
  return s ? s[0].toLocaleUpperCase() + s.slice(1) : s;
}

/**
 * Money amount in words, e.g. (hy, AMD) 1500.5 →
 * "Հազար հինգ հարյուր ՀՀ դրամ 50 լումա".
 * With currency "none" the whole part is spelled and decimals are dropped
 * (rounded to the nearest whole number).
 */
export function amountInWords(amount: number, opts: AmountOptions): string {
  const { lang, currency, minorInWords = false, sayOne = false, capitalize = true } = opts;
  if (!Number.isFinite(amount) || amount < 0 || amount > MAX_AMOUNT) throw new RangeError("out of range");
  let out: string;
  if (currency === "none") {
    out = numberInWords(Math.round(amount), lang, sayOne);
  } else {
    const { whole, minor } = splitAmount(amount);
    const cw = CURRENCY_WORDS[currency];
    const minorDigits = String(minor).padStart(2, "0");
    if (lang === "hy") {
      const minorText = minorInWords ? hyNumber(minor, sayOne) : minorDigits;
      out = `${hyNumber(whole, sayOne)} ${cw.hy[0]} ${minorText} ${cw.hy[1]}`;
    } else if (lang === "ru") {
      const r = cw.ru;
      const minorText = minorInWords ? ruNumber(minor, r.minorGender) : minorDigits;
      out = `${ruNumber(whole, r.majorGender)} ${ruPlural(whole, r.major)} ${minorText} ${ruPlural(minor, r.minor)}`;
    } else {
      const e = cw.en;
      const minorText = minorInWords ? enNumber(minor) : minorDigits;
      out = `${enNumber(whole)} ${whole === 1 ? e.major[0] : e.major[1]} and ${minorText} ${minor === 1 ? e.minor[0] : e.minor[1]}`;
    }
  }
  return capitalize ? cap(out) : out;
}
