/**
 * Armenian Word Guess: pure game logic (no DOM).
 *
 * Letters are Armenian alphabet units, not code points: "ու" is one letter
 * (one tile, one key), so a "five-letter word" is five units. The standalone
 * ւ never appears on its own.
 *
 * The daily answer is the same for everyone on a given day in Yerevan
 * (UTC+4, no DST): a seeded shuffle of ANSWERS, indexed by days since
 * EPOCH_DAY. Accepted guesses come from public/games/hy-words-5.txt
 * (Hunspell forms) plus ANSWERS.
 */

export const WORD_LENGTH = 5;
export const MAX_GUESSES = 6;
export const STORAGE_KEY = "bt_games_word_guess";

/** The 38 Armenian letters used on the board, in alphabet order (ու in place of ւ). */
export const ALPHABET: readonly string[] = [
  "ա", "բ", "գ", "դ", "ե", "զ", "է", "ը", "թ", "ժ", "ի", "լ", "խ", "ծ", "կ", "հ", "ձ", "ղ", "ճ",
  "մ", "յ", "ն", "շ", "ո", "չ", "պ", "ջ", "ռ", "ս", "վ", "տ", "ր", "ց", "ու", "փ", "ք", "և", "օ", "ֆ",
];

/** On-screen keyboard rows, in the order of the common phonetic layout. */
export const KEY_ROWS: readonly (readonly string[])[] = [
  ["է", "թ", "փ", "ձ", "ջ", "և", "ր", "չ", "ճ", "ժ"],
  ["ք", "ո", "ե", "ռ", "տ", "ը", "ու", "ի", "օ", "պ", "խ", "ծ", "շ"],
  ["ա", "ս", "դ", "ֆ", "գ", "հ", "յ", "կ", "լ"],
  ["զ", "ղ", "ց", "վ", "բ", "ն", "մ"],
];

export const ANSWERS: readonly string[] = [
  "աղջիկ", "մատիտ", "դանակ", "բաժակ", "քաղաք", "սեղան", "պատիվ", "արձան", "գարուն", "ամպեր",
  "լուսին", "անտառ", "ծաղիկ", "կակաչ", "շուշան", "խնձոր", "ծիրան", "սալոր", "կեռաս", "խաղող",
  "պղպեղ", "սոխակ", "սխտոր", "գազար", "լավաշ", "պանիր", "կարագ", "մածուն", "շաքար", "տոլմա",
  "գնդակ", "կոշիկ", "գուլպա", "ականջ", "բերան", "ճակատ", "եղունգ", "կրունկ", "արյուն", "ոսկոր",
  "արթուն", "ընկեր", "տատիկ", "պապիկ", "դուստր", "խնամի", "երեխա", "մանուկ", "բժիշկ", "երգիչ",
  "օդաչու", "մրցում", "նարդի", "շրջան", "հաշիվ", "գումար", "տոկոս", "կշեռք", "շաբաթ", "այսօր",
  "գիշեր", "կեսօր", "երեկո", "կնունք", "ծնունդ", "ծորակ", "ցնցուղ", "սրբիչ", "առողջ", "առյուծ",
  "աղվես", "սկյուռ", "մողես", "թիթեռ", "մոծակ", "ագռավ", "արծիվ", "կաքավ", "կռունկ", "կարապ",
  "թութակ", "գոմեշ", "ոչխար", "առնետ", "չղջիկ", "ազնիվ", "ալբոմ", "ալյուր", "ակնոց", "ակումբ",
  "աղյուս", "աղոթք", "աղքատ", "ամրոց", "ապագա", "ապակի", "ապրել", "ապրիլ", "արդար", "արժեք",
  "արծաթ", "արմատ", "արշավ", "աքլոր", "բալետ", "բանակ", "բանան", "բարակ", "բարձր", "բարով",
  "բետոն", "բոլոր", "բողոք", "բրինձ", "բրոնզ", "գագաթ", "գազան", "գավաթ", "գավառ", "գետին",
  "գնացք", "գոհար", "գրպան", "դաժան", "դեղին", "դիմակ", "դժվար", "դպրոց", "դրախտ", "դրամա",
  "դոլար", "դուդուկ", "դուքան", "եռանդ", "երաշտ", "երկաթ", "երկար", "երկիր", "երդիկ", "երշիկ",
  "զավակ", "զգեստ", "զգույշ", "զեբրա", "զվարթ", "զրույց", "էկրան", "ընտիր", "թանաք", "թաքուն",
  "թենիս", "թիրախ", "թռչուն", "թոնիր", "թոշակ", "ժողով", "իմաստ", "իշխան", "լեցուն", "լինել",
  "լյարդ", "լողալ", "լուցկի", "խաղաղ", "խանութ", "խավար", "խելոք", "խիզախ", "խնդիր", "խոնավ",
  "խոշոր", "խոսել", "խուճապ", "խրճիթ", "ծամոն", "ծանոթ", "ծավալ", "ծարավ", "ծիծաղ", "ծնկել",
  "կաթիլ", "կաթսա", "կամար", "կայան", "կայուն", "կանաչ", "կանոն", "կապիկ", "կատակ", "կատար",
  "կարոտ", "կացին", "կիթառ", "կլիմա", "կմախք", "կյանք", "կոճակ", "կոպիտ", "կուրծք", "կտրիճ",
  "կրկես", "կրկին", "հազար", "հաճախ", "համեղ", "հավատ", "հատուկ", "հարավ", "հեղեղ", "հեղուկ",
  "հերոս", "հիմար", "հիսուն", "հովիվ", "հովիտ", "հուլիս", "հումոր", "հունիս", "հպարտ", "հստակ",
  "հրաշք", "հրդեհ", "հրթիռ", "ձավար", "ճահիճ", "ճամփա", "մաքուր", "մայիս", "մանեթ", "մասին",
  "մեդալ", "մենակ", "մետաղ", "մետրո", "միայն", "միջատ", "միջին", "մկրատ", "մոխիր", "մոտիկ",
  "մորուք", "մուրազ", "մռայլ", "նամակ", "նավակ", "նետել", "նիզակ", "նիհար", "նյարդ", "նորմա",
  "նպաստ", "շապիկ", "շեփոր", "շնորհ", "շուտով", "շքերթ", "ոլորտ", "ոչինչ", "ոսկյա", "որտեղ",
  "որքան", "ուղերձ", "ուրբաթ", "չափել", "չեզոք", "չմուշկ", "չնչին", "պալատ", "պակաս", "պահակ",
  "պարոն", "պարտք", "պիտակ", "պղինձ", "պտույտ", "ջաղաց", "ջութակ", "ջրվեժ", "ռադիո", "ռետին",
  "սալաթ", "սափոր", "սեզոն", "սիրուն", "սկիզբ", "սնունդ", "սովոր", "սպորտ", "սպունգ", "ստվեր",
  "ստրուկ", "սրինգ", "վագոն", "վահան", "վայրի", "վիճակ", "վիշապ", "վրձին", "վտանգ", "վստահ",
  "տաբատ", "տակառ", "տաճար", "տանիք", "տապակ", "տարազ", "տարիք", "տաքսի", "տեսակ", "տեքստ",
  "տիկին", "տոմատ", "ցորեն", "ցուցակ", "փաթեթ", "փական", "փարոս", "փափուկ", "փետուր", "փողոց",
  "փուչիկ", "փրփուր", "քամոտ", "քանակ", "քարոզ", "քացախ", "քիմիա", "քնքուշ", "օգնել", "օրենք",
  "օպերա", "օրգան", "ֆերմա", "ֆիրմա",
];

/** Split a word into alphabet units ("ու" is one). Lowercases first. */
export function letters(word: string): string[] {
  const w = word.toLocaleLowerCase("hy").normalize("NFC");
  const out: string[] = [];
  for (let i = 0; i < w.length; i++) {
    if (w[i] === "ո" && w[i + 1] === "ւ") {
      out.push("ու");
      i++;
    } else {
      out.push(w[i]);
    }
  }
  return out;
}

export type Mark = "correct" | "present" | "absent";

/**
 * Score a guess against the answer. Handles repeated letters the usual way:
 * exact hits first, then each remaining answer letter can mark one more
 * "present" tile, left to right.
 */
export function scoreGuess(guess: string, answer: string): Mark[] {
  const g = letters(guess);
  const a = letters(answer);
  const marks: Mark[] = g.map(() => "absent");
  const left = new Map<string, number>();
  g.forEach((ch, i) => {
    if (ch === a[i]) marks[i] = "correct";
    else left.set(a[i], (left.get(a[i]) ?? 0) + 1);
  });
  g.forEach((ch, i) => {
    if (marks[i] === "correct") return;
    const n = left.get(ch) ?? 0;
    if (n > 0) {
      marks[i] = "present";
      left.set(ch, n - 1);
    }
  });
  return marks;
}

const RANK: Record<Mark, number> = { absent: 0, present: 1, correct: 2 };

/** Best mark seen so far for each letter, for colouring the keyboard. */
export function keyboardMarks(guesses: string[], answer: string): Record<string, Mark> {
  const out: Record<string, Mark> = {};
  for (const guess of guesses) {
    const marks = scoreGuess(guess, answer);
    letters(guess).forEach((ch, i) => {
      const prev = out[ch];
      if (!prev || RANK[marks[i]] > RANK[prev]) out[ch] = marks[i];
    });
  }
  return out;
}

/** Yerevan is UTC+4 all year. */
const YEREVAN_OFFSET_MS = 4 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Day 1 of the daily puzzle: 2026-12-11 in Yerevan. */
export const EPOCH_DAY = Math.floor(Date.UTC(2026, 11, 11) / DAY_MS);

/** Whole days since 1970-01-01 in Yerevan time. */
export function yerevanDay(now: Date = new Date()): number {
  return Math.floor((now.getTime() + YEREVAN_OFFSET_MS) / DAY_MS);
}

/** Puzzle number shown to players (1-based). */
export function puzzleNumber(now: Date = new Date()): number {
  return yerevanDay(now) - EPOCH_DAY + 1;
}

/** Small deterministic PRNG (mulberry32). */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let ORDER: number[] | null = null;
function order(): number[] {
  if (!ORDER) {
    const rnd = mulberry32(374);
    ORDER = ANSWERS.map((_, i) => i);
    for (let i = ORDER.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [ORDER[i], ORDER[j]] = [ORDER[j], ORDER[i]];
    }
  }
  return ORDER;
}

/** The answer for a puzzle number (cycles through the list). */
export function answerFor(puzzle: number): string {
  const o = order();
  const i = (((puzzle - 1) % o.length) + o.length) % o.length;
  return ANSWERS[o[i]];
}

/** A random answer for practice rounds, avoiding `avoid` when possible. */
export function randomAnswer(rnd: () => number = Math.random, avoid?: string): string {
  for (let tries = 0; tries < 5; tries++) {
    const w = ANSWERS[Math.floor(rnd() * ANSWERS.length)];
    if (w !== avoid) return w;
  }
  return ANSWERS[0];
}

/** Parse the accepted-guesses file (one word per line). */
export function parseWordList(text: string): Set<string> {
  const set = new Set<string>();
  for (const line of text.split(/\r?\n/)) {
    const w = line.trim();
    if (w && letters(w).length === WORD_LENGTH) set.add(w.normalize("NFC"));
  }
  for (const a of ANSWERS) set.add(a);
  return set;
}

const EMOJI: Record<Mark, string> = { correct: "🟩", present: "🟨", absent: "⬜" };

/** Spoiler-free result grid for sharing. */
export function shareText(opts: {
  title: string;
  puzzle: number | null;
  guesses: string[];
  answer: string;
  won: boolean;
  url?: string;
}): string {
  const head = `${opts.title}${opts.puzzle ? ` #${opts.puzzle}` : ""} ${opts.won ? opts.guesses.length : "X"}/${MAX_GUESSES}`;
  const grid = opts.guesses.map((g) => scoreGuess(g, opts.answer).map((m) => EMOJI[m]).join("")).join("\n");
  return [head, "", grid, ...(opts.url ? ["", opts.url] : [])].join("\n");
}

export interface WordGuessStats {
  played: number;
  wins: number;
  streak: number;
  maxStreak: number;
  /** dist[i] = wins in i+1 guesses. */
  dist: number[];
  /** Puzzle number of the last finished daily game. */
  lastPuzzle: number;
}

export interface DailyState {
  puzzle: number;
  guesses: string[];
  done: boolean;
  won: boolean;
}

export interface WordGuessData {
  stats: WordGuessStats;
  daily: DailyState | null;
}

export function emptyStats(): WordGuessStats {
  return { played: 0, wins: 0, streak: 0, maxStreak: 0, dist: [0, 0, 0, 0, 0, 0], lastPuzzle: 0 };
}

/** Record a finished daily game (idempotent per puzzle). */
export function recordResult(stats: WordGuessStats, puzzle: number, won: boolean, guessCount: number): WordGuessStats {
  if (puzzle <= stats.lastPuzzle) return stats;
  const dist = stats.dist.slice();
  const continues = stats.lastPuzzle === puzzle - 1;
  const streak = won ? (continues ? stats.streak + 1 : 1) : 0;
  if (won) dist[guessCount - 1] = (dist[guessCount - 1] ?? 0) + 1;
  return {
    played: stats.played + 1,
    wins: stats.wins + (won ? 1 : 0),
    streak,
    maxStreak: Math.max(stats.maxStreak, streak),
    dist,
    lastPuzzle: puzzle,
  };
}

export function loadData(): WordGuessData {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      const d = JSON.parse(raw);
      if (d && typeof d === "object" && d.stats) {
        return { stats: { ...emptyStats(), ...d.stats }, daily: d.daily ?? null };
      }
    }
  } catch {
    /* ignore */
  }
  return { stats: emptyStats(), daily: null };
}

export function saveData(d: WordGuessData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
  } catch {
    /* storage full or blocked */
  }
}
