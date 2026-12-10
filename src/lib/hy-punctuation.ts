// Armenian punctuation fix-up for machine-translated text.
//
// Armenian does not end questions with "?" or exclamations with "!". The
// question mark ՞ (U+055E) and exclamation mark ՜ (U+055C) sit on the stressed
// vowel of the word they belong to ("Որտե՞ղ", "Բարև՜"), and the sentence still
// ends with the full stop ։ (U+0589). Translation models often emit Latin
// "?", "!", "." or ":" instead, so we move them into place here.

const QUESTION = "՞"; // ՞
const EXCLAIM = "՜"; // ՜
const FULL_STOP = "։"; // ։

// Question words that carry the ՞ when present (lower-case stems; inflected
// forms such as "որտեղից", "ինչու", "ումից" start with one of these).
const QUESTION_WORDS = [
  "ինչպիսի",
  "ինչպես",
  "ինչքան",
  "ինչու",
  "ինչ",
  "որտեղ",
  "որքան",
  "որպիսի",
  "որը",
  "որ",
  "ով",
  "ում",
  "երբ",
  "քանի",
  "արդյոք",
];

const ARM_LETTER = /[Ա-Ֆա-և]/;
const VOWELS = new Set(["ա", "ե", "է", "ը", "ի", "ո", "օ", "և"]);

// Auxiliary verb forms: in "գալիս ես?" the ՞ goes on the word before them.
const AUX = new Set(["եմ", "ես", "է", "ենք", "եք", "են", "էի", "էիր", "էր", "էինք", "էիք", "էին"]);

const lower = (s: string) => s.toLocaleLowerCase("hy");

/** Index right after the stressed vowel (last syllable, ignoring a final article ը). */
function markIndex(word: string): number {
  const w = lower(word);
  let end = w.length;
  // Skip a trailing definite article "ը" so "դեղատունը" stresses "ու".
  if (end > 2 && w[end - 1] === "ը") end -= 1;
  for (let i = end - 1; i >= 0; i--) {
    const c = w[i];
    if (c === "ւ" && i > 0 && w[i - 1] === "ո") return i; // ու → mark after ո: "ո՞ւ"
    if (VOWELS.has(c)) return i + 1;
  }
  return word.length;
}

function placeMark(word: string, mark: string): string {
  const i = markIndex(word);
  return word.slice(0, i) + mark + word.slice(i);
}

function hasMark(s: string): boolean {
  return /[՛-՞]/.test(s);
}

type Tok = { word: boolean; text: string };

function tokenize(s: string): Tok[] {
  const out: Tok[] = [];
  const re = /[Ա-Ֆա-և՛-՞՟]+|[^Ա-Ֆա-և՛-՞՟]+/g;
  for (const m of s.matchAll(re)) out.push({ word: ARM_LETTER.test(m[0]), text: m[0] });
  return out;
}

function isQuestionWord(w: string): boolean {
  const l = lower(w);
  return QUESTION_WORDS.some((q) => l === q || (q.length > 3 && l.startsWith(q)));
}

function fixSentence(body: string, end: "?" | "!"): string {
  if (hasMark(body)) return body;
  const toks = tokenize(body);
  const words = toks.map((t, i) => (t.word ? i : -1)).filter((i) => i >= 0);
  if (words.length === 0) return body;
  let target = words[words.length - 1];
  if (words.length > 1 && AUX.has(lower(toks[target].text))) target = words[words.length - 2];
  const mark = end === "?" ? QUESTION : EXCLAIM;
  if (end === "?") {
    const q = words.find((i) => isQuestionWord(toks[i].text));
    if (q !== undefined) target = q;
  }
  toks[target] = { word: true, text: placeMark(toks[target].text, mark) };
  return toks.map((t) => t.text).join("");
}

/**
 * Convert Latin sentence punctuation in Armenian text to Armenian marks.
 * Only touches sentences that contain Armenian letters.
 */
export function fixArmenianPunctuation(text: string): string {
  // Split into sentences, keeping the terminator (one or more of ?!.:…).
  return text.replace(/([^?!.:։\n]*?)([?!]+|\.(?!\d)|:(?=\s|$))(?=\s|$)/g, (all, body: string, term: string) => {
    if (!ARM_LETTER.test(body)) return all;
    if (term.includes("?")) return fixSentence(body, "?") + FULL_STOP;
    if (term.includes("!")) return fixSentence(body, "!") + FULL_STOP;
    return body + FULL_STOP;
  });
}
