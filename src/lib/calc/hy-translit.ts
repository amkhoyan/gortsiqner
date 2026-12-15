/**
 * Armenian ⇄ Latin transliteration (Eastern Armenian).
 *
 * Armenian → Latin schemes:
 *  - "iso"    ISO 9985 (1996), letter for letter, with diacritics (ž, č', ṙ).
 *  - "simple" Everyday Latin without diacritics, the way names and street
 *             signs are usually spelled (kh, gh, ts, zh, Ye- and Vo- at the
 *             start of a word).
 *
 * Latin → Armenian ("phonetic") turns chat-style Latin ("barev, vonc es")
 * back into Armenian letters. It cannot be exact: Latin "ch" can be չ or ճ,
 * "t" can be տ or թ, so the result is a starting point to correct by hand.
 */

export type HyLatinScheme = "iso" | "simple";

const ARM_RE = /[Ա-և]/;

/** Lower-case Armenian letter → [ISO 9985, simple]. */
const LETTERS: Record<string, [string, string]> = {
  ա: ["a", "a"],
  բ: ["b", "b"],
  գ: ["g", "g"],
  դ: ["d", "d"],
  ե: ["e", "e"],
  զ: ["z", "z"],
  է: ["ē", "e"],
  ը: ["ë", "y"],
  թ: ["t'", "t"],
  ժ: ["ž", "zh"],
  ի: ["i", "i"],
  լ: ["l", "l"],
  խ: ["x", "kh"],
  ծ: ["c", "ts"],
  կ: ["k", "k"],
  հ: ["h", "h"],
  ձ: ["j", "dz"],
  ղ: ["ł", "gh"],
  ճ: ["č", "ch"],
  մ: ["m", "m"],
  յ: ["y", "y"],
  ն: ["n", "n"],
  շ: ["š", "sh"],
  ո: ["o", "o"],
  չ: ["č'", "ch"],
  պ: ["p", "p"],
  ջ: ["ǰ", "j"],
  ռ: ["ṙ", "r"],
  ս: ["s", "s"],
  վ: ["v", "v"],
  տ: ["t", "t"],
  ր: ["r", "r"],
  ց: ["c'", "ts"],
  ւ: ["w", "v"],
  փ: ["p'", "p"],
  ք: ["k'", "k"],
  օ: ["ò", "o"],
  ֆ: ["f", "f"],
};

// "ւ" stands for ու here: the letter before the current one is checked alone.
const VOWELS = new Set(["ա", "ե", "է", "ը", "ի", "ո", "օ", "ւ"]);

function isUpper(ch: string): boolean {
  return ch !== ch.toLowerCase();
}

/** Apply the case of the source letter(s) to a Latin chunk. */
function withCase(latin: string, src: string, nextIsUpper: boolean): string {
  if (!isUpper(src[0]) || !latin) return latin;
  // ALL-CAPS word: whole chunk upper; otherwise only the first letter.
  if (nextIsUpper || (src.length > 1 && isUpper(src[1]))) return latin.toUpperCase();
  return latin[0].toUpperCase() + latin.slice(1);
}

/** Armenian text → Latin. Non-Armenian characters pass through unchanged. */
export function hyToLatin(text: string, scheme: HyLatinScheme): string {
  const idx = scheme === "iso" ? 0 : 1;
  const chars = Array.from(text);
  let out = "";
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const lower = ch.toLowerCase();
    const next = chars[i + 1] ?? "";
    const prev = chars[i - 1] ?? "";
    const prevIsArm = ARM_RE.test(prev);
    const nextIsUpper = ARM_RE.test(next) && isUpper(next);

    if (lower === "ո" && next.toLowerCase() === "ւ") {
      out += withCase("u", ch + next, ARM_RE.test(chars[i + 2] ?? "") && isUpper(chars[i + 2] ?? ""));
      i++;
      continue;
    }
    if (lower === "և") {
      // The ligature և: "ew" in ISO, "ev" ("yev" at the start of a word) in everyday Latin.
      const latin = scheme === "iso" ? "ew" : prevIsArm ? "ev" : "yev";
      out += withCase(latin, ch, nextIsUpper);
      continue;
    }
    const pair = LETTERS[lower];
    if (!pair) {
      out += ch;
      continue;
    }
    let latin = pair[idx];
    if (scheme === "simple") {
      const prevLower = prev.toLowerCase();
      const afterVowel = prevIsArm && VOWELS.has(prevLower);
      if (lower === "ե" && (!prevIsArm || afterVowel)) latin = "ye";
      if (lower === "ո" && !prevIsArm) latin = "vo";
    }
    out += withCase(latin, ch, nextIsUpper);
  }
  return out;
}

/* ── Latin → Armenian ───────────────────────────────────────────────────── */

/** Longest-first Latin chunks for the phonetic direction. */
const PHONETIC: [string, string][] = [
  ["ch'", "չ"],
  ["t'", "թ"],
  ["p'", "փ"],
  ["k'", "ք"],
  ["c'", "ց"],
  ["sh", "շ"],
  ["zh", "ժ"],
  ["kh", "խ"],
  ["gh", "ղ"],
  ["ch", "չ"],
  ["dz", "ձ"],
  ["ts", "ց"],
  ["tz", "ծ"],
  ["rr", "ռ"],
  ["ou", "ու"],
  ["u", "ու"],
  ["a", "ա"],
  ["b", "բ"],
  ["g", "գ"],
  ["d", "դ"],
  ["z", "զ"],
  ["t", "տ"],
  ["i", "ի"],
  ["l", "լ"],
  ["x", "խ"],
  ["c", "ց"],
  ["k", "կ"],
  ["h", "հ"],
  ["j", "ջ"],
  ["m", "մ"],
  ["n", "ն"],
  ["p", "պ"],
  ["s", "ս"],
  ["v", "վ"],
  ["w", "վ"],
  ["r", "ր"],
  ["q", "ք"],
  ["f", "ֆ"],
  ["@", "ը"],
  ["&", "և"],
];

/** Short words starting with "e" whose Armenian spelling the letter rules would miss ("ev" is the conjunction և). */
const E_WORDS: Record<string, string> = { e: "է", el: "էլ", em: "եմ", es: "ես", en: "են", eq: "եք", enq: "ենք", ev: "և" };

const LATIN_VOWELS = new Set(["a", "e", "i", "o", "u"]);

function upperFirst(s: string): string {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

function wordToArmenian(word: string): string {
  const lower = word.toLowerCase();
  const capital = word[0] !== lower[0];
  const allCaps = word.length > 1 && word === word.toUpperCase() && /[A-Z]/.test(word);
  let out = "";
  if (E_WORDS[lower]) out = E_WORDS[lower];
  else {
    let i = 0;
    while (i < lower.length) {
      const rest = lower.slice(i);
      const atStart = i === 0;
      if (atStart && rest.startsWith("yev")) { out += "և"; i += 3; continue; }
      if (atStart && rest.startsWith("ye")) { out += "ե"; i += 2; continue; }
      if (atStart && rest.startsWith("vo")) { out += "ո"; i += 2; continue; }
      // The very common suffix -ություն is typed "-utyun" with a plain t.
      if (rest.startsWith("tyun")) { out += "թյուն"; i += 4; continue; }
      // Modern spelling writes the sound "ev" inside a word as և (Երևան, բարև).
      if (!atStart && rest.startsWith("ev")) { out += "և"; i += 2; continue; }
      const ch = rest[0];
      if (ch === "e") { out += atStart ? "է" : "ե"; i++; continue; }
      if (ch === "o") { out += atStart ? "օ" : "ո"; i++; continue; }
      if (ch === "y") {
        // y before a vowel is the consonant յ, otherwise the schwa ը.
        const nx = rest[1];
        out += nx && LATIN_VOWELS.has(nx) ? "յ" : "ը";
        i++;
        continue;
      }
      const hit = PHONETIC.find(([lat]) => rest.startsWith(lat));
      if (hit) { out += hit[1]; i += hit[0].length; continue; }
      out += word[i];
      i++;
    }
  }
  if (allCaps) return out.toUpperCase();
  return capital ? upperFirst(out) : out;
}

/** Chat-style Latin → Armenian letters. Other characters pass through. */
export function latinToHy(text: string): string {
  return text.replace(/[A-Za-z@&']+/g, (w) => {
    // A lone apostrophe or "@"/"&" between spaces still converts; a quote
    // mark at a word edge (not part of t' p' k' c' ch') is kept as is.
    const lead = w.match(/^'+/)?.[0] ?? "";
    const core = w.slice(lead.length);
    return lead + (core ? wordToArmenian(core) : "");
  });
}

/** True when the text holds more Armenian letters than Latin ones. */
export function looksArmenian(text: string): boolean {
  let arm = 0;
  let lat = 0;
  for (const ch of text) {
    if (ARM_RE.test(ch)) arm++;
    else if (/[A-Za-z]/.test(ch)) lat++;
  }
  return arm >= lat && arm > 0;
}
