/** English syllable estimate (vowel groups, silent trailing e). */
export function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

export interface Readability {
  wordsPerSentence: number;
  /** Flesch Reading Ease (0–100, higher = easier). null when the text isn't mostly English letters. */
  flesch: number | null;
  /** Plain-language band for the Flesch score. */
  level: "veryEasy" | "easy" | "fairlyEasy" | "standard" | "fairlyHard" | "hard" | "veryHard" | null;
}

export function readability(text: string): Readability | null {
  const words = text.match(/[\p{L}\p{M}\p{N}'’՛՜՞-]+/gu) ?? [];
  if (words.length === 0) return null;
  const sentences = Math.max(1, (text.match(/[^.!?。！？؟։]+[.!?。！？؟։]+/gu) ?? []).length || 1);
  const wordsPerSentence = words.length / sentences;

  const latinWords = words.filter((w) => /^[a-z'’-]+$/i.test(w));
  let flesch: number | null = null;
  let level: Readability["level"] = null;
  if (latinWords.length >= words.length * 0.8) {
    const syllables = latinWords.reduce((n, w) => n + countSyllables(w), 0);
    const raw = 206.835 - 1.015 * wordsPerSentence - 84.6 * (syllables / latinWords.length);
    flesch = Math.round(Math.max(0, Math.min(100, raw)));
    level =
      flesch >= 90 ? "veryEasy" : flesch >= 80 ? "easy" : flesch >= 70 ? "fairlyEasy" : flesch >= 60 ? "standard" : flesch >= 50 ? "fairlyHard" : flesch >= 30 ? "hard" : "veryHard";
  }
  return { wordsPerSentence: Math.round(wordsPerSentence * 10) / 10, flesch, level };
}
