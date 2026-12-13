import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ANSWERS,
  ALPHABET,
  KEY_ROWS,
  answerFor,
  emptyStats,
  keyboardMarks,
  letters,
  parseWordList,
  puzzleNumber,
  recordResult,
  scoreGuess,
  shareText,
} from "@/lib/games/word-guess";
import { armenianFromKey, KEY_FOR_CHAR } from "@/lib/games/hy-phonetic";
import { PASSAGES, buildTarget, charMatches, scoreRun } from "@/lib/games/typing-hy";
import { addGame, headToHead, matchWinner, newMatch, score, undoGame } from "@/lib/games/nardi";
import { isSolvable, isSolved, shuffle, slide, solved } from "@/lib/games/sliding";
import { buildDeck, tilesPerPhoto } from "@/lib/games/memory";
import { addFlip, makeRecord, notation, roll, streak } from "@/lib/games/dice";
import { DECKS, drawIndex } from "@/lib/games/truth-or-dare";
import { PARTY_WORDS } from "@/lib/games/party-words";

describe("word guess", () => {
  it("treats ու as one letter", () => {
    expect(letters("գարուն")).toEqual(["գ", "ա", "ր", "ու", "ն"]);
    expect(letters("ԳԱՐՈՒՆ")).toEqual(["գ", "ա", "ր", "ու", "ն"]);
  });

  it("has only valid five-letter answers with no duplicates", () => {
    expect(new Set(ANSWERS).size).toBe(ANSWERS.length);
    for (const w of ANSWERS) {
      const l = letters(w);
      expect(l).toHaveLength(5);
      for (const ch of l) expect(ALPHABET).toContain(ch);
    }
  });

  it("can type every letter on the on-screen keyboard", () => {
    expect(KEY_ROWS.flat().sort()).toEqual([...ALPHABET].sort());
  });

  it("accepts every answer as a guess", () => {
    const txt = readFileSync(join(process.cwd(), "public/games/hy-words-5.txt"), "utf8");
    const words = parseWordList(txt);
    expect(words.size).toBeGreaterThan(10000);
    for (const w of ANSWERS) expect(txt.includes(w) || words.has(w)).toBe(true);
  });

  it("scores repeated letters like the classic game", () => {
    // answer has one ա; guess has two: the exact one is green, the other grey.
    expect(scoreGuess("բաժակ", "դանակ")).toEqual(["absent", "correct", "absent", "correct", "correct"]);
    expect(scoreGuess("դանակ", "դանակ").every((m) => m === "correct")).toBe(true);
    expect(scoreGuess("կակաչ", "դանակ")).toEqual(["present", "correct", "absent", "correct", "absent"]);
  });

  it("keeps the best mark per key", () => {
    const kb = keyboardMarks(["կակաչ", "դանակ"], "դանակ");
    expect(kb["կ"]).toBe("correct");
    expect(kb["չ"]).toBe("absent");
  });

  it("gives the same answer to everyone on a Yerevan day", () => {
    // 2026-12-11 20:30 UTC is already 12-12 00:30 in Yerevan.
    expect(puzzleNumber(new Date("2026-12-11T10:00:00Z"))).toBe(1);
    expect(puzzleNumber(new Date("2026-12-11T20:30:00Z"))).toBe(2);
    expect(answerFor(5)).toBe(answerFor(5));
    expect(answerFor(1)).not.toBe(answerFor(2));
    expect(answerFor(1 + ANSWERS.length)).toBe(answerFor(1));
  });

  it("tracks streaks and ignores replays of the same puzzle", () => {
    let s = emptyStats();
    s = recordResult(s, 1, true, 3);
    s = recordResult(s, 2, true, 4);
    s = recordResult(s, 2, false, 6);
    expect(s).toMatchObject({ played: 2, wins: 2, streak: 2, maxStreak: 2 });
    s = recordResult(s, 4, true, 2);
    expect(s.streak).toBe(1);
    s = recordResult(s, 5, false, 6);
    expect(s.streak).toBe(0);
    expect(s.dist).toEqual([0, 1, 1, 1, 0, 0]);
  });

  it("shares a spoiler-free grid", () => {
    const text = shareText({ title: "T", puzzle: 3, guesses: ["կակաչ", "դանակ"], answer: "դանակ", won: true });
    expect(text).toContain("T #3 2/6");
    expect(text).not.toContain("դանակ");
    expect(text).toContain("🟩🟩🟩🟩🟩");
  });
});

describe("phonetic keyboard", () => {
  it("maps Latin keys to Armenian and passes Armenian through", () => {
    expect(armenianFromKey({ key: "q", code: "KeyQ", shiftKey: false })).toBe("ք");
    expect(armenianFromKey({ key: "W", code: "KeyW", shiftKey: true })).toBe("Ո");
    expect(armenianFromKey({ key: "ա", code: "KeyA", shiftKey: false })).toBe("ա");
    expect(armenianFromKey({ key: "Shift", code: "ShiftLeft", shiftKey: true })).toBeNull();
  });

  it("can type every character in the typing passages", () => {
    for (const p of PASSAGES) {
      for (const ch of p) {
        if (/[0-9]/.test(ch)) continue;
        expect(KEY_FOR_CHAR[ch] ?? (ch === " " ? true : undefined), `char ${ch}`).toBeTruthy();
      }
    }
  });
});

describe("typing test", () => {
  it("builds long enough targets", () => {
    expect(buildTarget("text", () => 0.3).length).toBeGreaterThanOrEqual(600);
    expect(buildTarget("words", () => 0.3).split(" ").length).toBeGreaterThan(40);
  });

  it("accepts a Latin colon for the Armenian full stop", () => {
    expect(charMatches("։", ":")).toBe(true);
    expect(charMatches("ա", "բ")).toBe(false);
  });

  it("scores WPM, CPM and accuracy", () => {
    const r = scoreRun("աբգդե զէըթժ", "աբգդե զէըթժ", 60000, 12, 1);
    expect(r.correct).toBe(11);
    expect(r.cpm).toBe(11);
    expect(r.wpm).toBe(2);
    expect(r.accuracy).toBe(92);
  });
});

describe("nardi", () => {
  it("counts oyn/mars/koks and ends at the target", () => {
    let m = newMatch(["Aram", "Davit"], "short", 5, 0);
    m = addGame(m, 0, "mars", 1);
    m = addGame(m, 1, "koks", 2);
    expect(score(m)).toEqual([2, 3]);
    expect(matchWinner(m)).toBeNull();
    m = addGame(m, 0, "koks", 3);
    expect(score(m)).toEqual([5, 3]);
    expect(matchWinner(m)).toBe(0);
    expect(m.finishedAt).toBe(3);
    expect(addGame(m, 1, "oyn")).toBe(m);
    m = undoGame(m);
    expect(m.finishedAt).toBeNull();
  });

  it("sums head-to-head regardless of seat order", () => {
    const a = addGame(addGame(newMatch(["Aram", "Davit"], "long", 1), 0, "oyn"), 1, "oyn");
    const b = addGame(newMatch(["davit", "Aram"], "long", 1), 0, "mars");
    const h = headToHead([a, b]);
    expect(h).toHaveLength(1);
    expect(h[0].players[0]).toBe("Aram");
    expect(h[0].matches).toEqual([1, 1]);
    expect(h[0].mars).toEqual([0, 1]);
  });
});

describe("sliding puzzle", () => {
  it("slides a row of tiles towards the gap", () => {
    // 3x3 solved: blank (8) at index 8. Clicking index 6 slides 6,7 right.
    const b = slide(solved(3), 6, 3)!;
    expect(b).toEqual([0, 1, 2, 3, 4, 5, 8, 6, 7]);
    expect(slide(solved(3), 0, 3)).toBeNull();
  });

  it("only produces solvable, unsolved boards", () => {
    let seed = 1;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const n of [3, 4, 5]) {
      for (let i = 0; i < 5; i++) {
        const b = shuffle(n, rnd);
        expect(isSolved(b)).toBe(false);
        expect(isSolvable(b, n)).toBe(true);
      }
    }
  });
});

describe("memory", () => {
  it("builds pairs and cuts enough photo tiles", () => {
    const d = buildDeck(8, () => 0.5);
    expect(d).toHaveLength(16);
    for (let f = 0; f < 8; f++) expect(d.filter((c) => c.face === f)).toHaveLength(2);
    expect(tilesPerPhoto(1, 8)).toBe(3);
    expect(tilesPerPhoto(8, 8)).toBe(1);
    expect(tilesPerPhoto(3, 15)).toBe(3);
  });
});

describe("dice kit", () => {
  it("rolls within range and totals with the modifier", () => {
    const r = roll(100, 20);
    expect(r.every((v) => v >= 1 && v <= 20)).toBe(true);
    expect(makeRecord([3, 4], 6, -2).total).toBe(5);
    expect(notation(3, 6, 2)).toBe("3d6+2");
    expect(notation(1, 20, -1)).toBe("1d20-1");
  });

  it("tracks coin streaks", () => {
    let s = { heads: 0, tails: 0, last: [] as ("heads" | "tails")[] };
    for (const x of ["heads", "tails", "tails", "tails"] as const) s = addFlip(s, x);
    expect(s.heads).toBe(1);
    expect(streak(s.last)).toBe(3);
  });
});

describe("party cards", () => {
  it("has the same number of cards in every language", () => {
    for (const level of ["light", "fun"] as const) {
      for (const kind of ["truth", "dare"] as const) {
        const n = DECKS.en[level][kind].length;
        expect(n).toBeGreaterThanOrEqual(20);
        expect(DECKS.hy[level][kind]).toHaveLength(n);
        expect(DECKS.ru[level][kind]).toHaveLength(n);
      }
    }
    expect(PARTY_WORDS.hy.length).toBe(PARTY_WORDS.en.length);
    expect(PARTY_WORDS.ru.length).toBe(PARTY_WORDS.en.length);
  });

  it("draws without repeats until the pile is used up", () => {
    const used = new Set<number>();
    const seen = new Set<number>();
    for (let i = 0; i < 10; i++) seen.add(drawIndex(10, used));
    expect(seen.size).toBe(10);
    expect(drawIndex(10, used)).toBeGreaterThanOrEqual(0);
    expect(used.size).toBe(1);
  });
});
