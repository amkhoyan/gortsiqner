/**
 * Morse code tables for three alphabets and the encode/decode logic.
 *
 * Sources (checked 2026-12):
 * - Latin, digits, punctuation: ITU-R M.1677 (international Morse).
 * - Russian: the standard Russian Morse table (en.wikipedia.org/wiki/Russian_Morse_code).
 *   Ё has no code of its own and is sent as Е.
 * - Armenian: the table from Չախմախսազյան, «Հեռագրի հեռախոսի յեվ ռադիոյի մասին»
 *   (Moscow, 1929, p. 19), as given on hy.wikipedia.org/wiki/Մորզեի_այբուբեն and
 *   in a reproduction from the National Library of Armenia copy
 *   (blog.tigransimonyan.com/posts/morse-code). Է is sent as Ե, Օ as Ո,
 *   and ՈՒ is a single letter. The 1929 full stop (Վերջակետ) is ---... .
 *
 * Morse itself does not say which alphabet a letter belongs to: -.-- is Y,
 * Ы or Ը. So encoding detects the alphabet per character, while decoding
 * needs the caller to pick one.
 */

export type MorseAlphabet = "armenian" | "russian" | "latin";
export const MORSE_ALPHABETS: MorseAlphabet[] = ["armenian", "russian", "latin"];

export const LATIN_LETTERS: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.",
  H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.",
  O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-",
  V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..",
};

export const RUSSIAN_LETTERS: Record<string, string> = {
  А: ".-", Б: "-...", В: ".--", Г: "--.", Д: "-..", Е: ".", Ж: "...-",
  З: "--..", И: "..", Й: ".---", К: "-.-", Л: ".-..", М: "--", Н: "-.",
  О: "---", П: ".--.", Р: ".-.", С: "...", Т: "-", У: "..-", Ф: "..-.",
  Х: "....", Ц: "-.-.", Ч: "---.", Ш: "----", Щ: "--.-", Ъ: "--.--",
  Ы: "-.--", Ь: "-..-", Э: "..-..", Ю: "..--", Я: ".-.-",
};

/** Armenian table, in alphabet order (ՈՒ sits where the 1929 table puts it). */
export const ARMENIAN_LETTERS: Record<string, string> = {
  Ա: ".-", Բ: "-...", Գ: "--.", Դ: "-..", Ե: ".", Զ: "--..", Ը: "-.--",
  Թ: "--.--", Ժ: "...-", Ի: "..", Լ: ".-..", Խ: "....", Ծ: ".--.-.",
  Կ: "-.-", Հ: ".---.", Ձ: "-..-.", Ղ: "--.-", Ճ: ".-.-.", Մ: "--",
  Յ: ".---", Ն: "-.", Շ: "----", Ո: "---", Չ: "---.", Պ: ".--.",
  Ջ: "-.-..", Ռ: ".-..-.", Ս: "...", Վ: ".--", Տ: "-", Ր: ".-.",
  Ց: "-.-.", ՈՒ: "..-", Փ: "..-.-", Ք: "-..-", Ֆ: "..-.",
};

/** Digits and punctuation: international codes, the same in every alphabet. */
export const COMMON_SYMBOLS: Record<string, string> = {
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-",
  "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
  ".": ".-.-.-", ",": "--..--", "?": "..--..", "!": "-.-.--", "/": "-..-.",
  "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...", ";": "-.-.-.",
  "=": "-...-", "+": ".-.-.", "-": "-....-", _: "..--.-", '"': ".-..-.",
  "'": ".----.", $: "...-..-", "@": ".--.-.",
};

/** Armenian full stop ։ (U+0589). Same signal as ":" in international Morse. */
const ARMENIAN_FULL_STOP = "։";

/**
 * International symbols whose code is an Armenian letter in the 1929 table.
 * In Armenian decoding the letter wins, so these come back as letters.
 */
export const ARMENIAN_SYMBOL_CLASHES: Record<string, string> = {
  "@": "Ծ",
  "/": "Ձ",
  "+": "Ճ",
  '"': "Ռ",
};

/** Letters with no code of their own, sent as another letter. */
const ALIASES: Record<string, string> = {
  Է: "Ե",
  Օ: "Ո",
  Ё: "Е",
  "„": '"',
  "“": '"',
  "”": '"',
  "’": "'",
};

const LETTERS: Record<MorseAlphabet, Record<string, string>> = {
  armenian: ARMENIAN_LETTERS,
  russian: RUSSIAN_LETTERS,
  latin: LATIN_LETTERS,
};

export interface EncodeResult {
  morse: string;
  /** Alphabets whose letters appear in the input. */
  alphabets: MorseAlphabet[];
  /** Characters that have no Morse code and were skipped (unique, in order). */
  unsupported: string[];
  /**
   * Symbols in Armenian text that will decode as an Armenian letter
   * (see ARMENIAN_SYMBOL_CLASHES). Empty when the text has no Armenian.
   */
  clashes: string[];
}

function lookupLetter(ch: string): { code: string; alphabet: MorseAlphabet } | null {
  for (const a of MORSE_ALPHABETS) {
    const code = LETTERS[a][ch];
    if (code) return { code, alphabet: a };
  }
  return null;
}

export function encodeText(text: string): EncodeResult {
  const alphabets = new Set<MorseAlphabet>();
  const unsupported: string[] = [];
  const symbols = new Set<string>();
  // և upper-cases to ԵՒ in JS, so spell it out first.
  const prepared = text.replace(/և/g, "եվ");
  const words = prepared.split(/\s+/).filter(Boolean);
  const encodedWords: string[] = [];
  for (const word of words) {
    const chars = Array.from(word.toUpperCase());
    const codes: string[] = [];
    for (let i = 0; i < chars.length; i++) {
      let ch = chars[i];
      if (ch === "Ո" && chars[i + 1] === "Ւ") {
        codes.push(ARMENIAN_LETTERS["ՈՒ"]);
        alphabets.add("armenian");
        i++;
        continue;
      }
      ch = ALIASES[ch] ?? ch;
      const letter = lookupLetter(ch);
      if (letter) {
        codes.push(letter.code);
        alphabets.add(letter.alphabet);
      } else if (ch === ARMENIAN_FULL_STOP) {
        codes.push(COMMON_SYMBOLS[":"]);
      } else if (COMMON_SYMBOLS[ch]) {
        codes.push(COMMON_SYMBOLS[ch]);
        symbols.add(ch);
      } else if (!unsupported.includes(chars[i])) {
        unsupported.push(chars[i]);
      }
    }
    if (codes.length) encodedWords.push(codes.join(" "));
  }
  return {
    morse: encodedWords.join(" / "),
    alphabets: MORSE_ALPHABETS.filter((a) => alphabets.has(a)),
    unsupported,
    clashes: alphabets.has("armenian")
      ? Object.keys(ARMENIAN_SYMBOL_CLASHES).filter((c) => symbols.has(c))
      : [],
  };
}

function reverseTable(alphabet: MorseAlphabet): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [ch, code] of Object.entries(COMMON_SYMBOLS)) out[code] = ch;
  for (const [ch, code] of Object.entries(LETTERS[alphabet])) out[code] = ch;
  if (alphabet === "armenian") out[COMMON_SYMBOLS[":"]] = ARMENIAN_FULL_STOP;
  return out;
}

const REVERSE: Record<MorseAlphabet, Record<string, string>> = {
  armenian: reverseTable("armenian"),
  russian: reverseTable("russian"),
  latin: reverseTable("latin"),
};

/** Shown in decoded text where a code means nothing in the chosen alphabet. */
export const UNKNOWN_MARK = "�";

export interface DecodeResult {
  text: string;
  /** Codes that are not letters or symbols in the chosen alphabet (unique). */
  unknown: string[];
}

/** Accept the look-alike dot and dash characters people paste from tables. */
export function normalizeMorse(input: string): string {
  return input.replace(/[·•∙⋅]/g, ".").replace(/[−–—_]/g, "-");
}

export function decodeMorse(morse: string, alphabet: MorseAlphabet): DecodeResult {
  const table = REVERSE[alphabet];
  const unknown: string[] = [];
  const words = normalizeMorse(morse)
    .trim()
    .split(/\s*\/\s*|\s{3,}|\n+/)
    .filter(Boolean);
  const text = words
    .map((word) =>
      word
        .split(/\s+/)
        .filter(Boolean)
        .map((code) => {
          const ch = table[code];
          if (ch) return ch;
          if (!unknown.includes(code)) unknown.push(code);
          return UNKNOWN_MARK;
        })
        .join("")
    )
    .join(" ");
  return { text, unknown };
}

/** The alphabet most of the text's letters belong to, or null if none. */
export function dominantAlphabet(text: string): MorseAlphabet | null {
  const counts: Record<MorseAlphabet, number> = { armenian: 0, russian: 0, latin: 0 };
  for (const ch of Array.from(text.toUpperCase())) {
    const letter = lookupLetter(ALIASES[ch] ?? ch);
    if (letter) counts[letter.alphabet]++;
    else if (ch === "Ւ") counts.armenian++;
  }
  const best = MORSE_ALPHABETS.reduce((a, b) => (counts[b] > counts[a] ? b : a));
  return counts[best] > 0 ? best : null;
}

/** Default decode alphabet for a site locale. */
export function alphabetForLocale(locale: string): MorseAlphabet {
  if (locale.startsWith("hy")) return "armenian";
  if (locale === "ru") return "russian";
  return "latin";
}

/** Reference-table rows for one alphabet (letters only, in table order). */
export function lettersOf(alphabet: MorseAlphabet): [string, string][] {
  return Object.entries(LETTERS[alphabet]);
}
