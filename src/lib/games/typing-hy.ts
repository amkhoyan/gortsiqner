/**
 * Armenian Typing Test: texts and scoring (no DOM).
 * Texts are original, plain Eastern Armenian in reformed spelling.
 */

export const STORAGE_KEY = "bt_games_typing_hy";

export const PASSAGES: readonly string[] = [
  "Երևանը Հայաստանի մայրաքաղաքն է և աշխարհի ամենահին քաղաքներից մեկը։ Քաղաքի շատ շենքեր կառուցված են վարդագույն տուֆից, ուստի նրան հաճախ անվանում են վարդագույն քաղաք։",
  "Արարատը երևում է Երևանի գրեթե բոլոր բարձր կետերից։ Պարզ առավոտներին լեռան ձյունապատ գագաթը կարծես կախված է քաղաքի վրա, և մարդիկ կանգ են առնում նրան նայելու։",
  "Սևանա լիճը Հայաստանի ամենամեծ լիճն է։ Ամռանը շատերն են գնում այնտեղ լողալու, ձուկ ուտելու և ափին նստած մայրամուտը դիտելու։",
  "Լավ սուրճ պատրաստելու համար պետք է թարմ աղացած սուրճ, սառը ջուր և մի քիչ համբերություն։ Ջազվեն դրեք կրակին և սպասեք, մինչև փրփուրը բարձրանա։",
  "Գարնանը ծիրանենիները ծաղկում են սպիտակ ու վարդագույն ծաղիկներով։ Իսկ ամռանը շուկաները լցվում են քաղցր, արևից տաքացած ծիրանով։",
  "Նարդին հայկական բակերի սիրված խաղն է։ Երկու ընկեր նստում են սեղանի շուրջ, զառերը գլորում են տախտակին, և շուտով նրանց շուրջ հավաքվում են խորհուրդ տվողները։",
  "Մեսրոպ Մաշտոցը հայոց այբուբենը ստեղծել է 405 թվականին։ Սկզբում այն ուներ երեսունվեց տառ, իսկ ավելի ուշ ավելացան օ և ֆ տառերը։",
  "Լավաշը թխում են թոնիրում, գետնի մեջ կառուցված կավե վառարանում։ Բարակ խմորը փռում են բարձիկի վրա և արագ կպցնում թոնիրի տաք պատին։",
  "Արագ տպելը հմտություն է, որը ձեռք է բերվում ամենօրյա վարժությամբ։ Մի նայեք ստեղնաշարին, պահեք մեջքը ուղիղ և մի շտապեք, արագությունը կգա ճշտությունից հետո։",
  "Գյումրին հայտնի է իր հումորով, վարպետներով և սև տուֆից կառուցված հին տներով։ Այստեղ ամեն փողոց իր պատմությունն ունի։",
  "Դիլիջանը հաճախ անվանում են Հայաստանի Շվեյցարիա։ Անտառապատ լեռները, մաքուր օդը և հանքային ջրերը ամեն տարի հազարավոր զբոսաշրջիկներ են բերում այս փոքրիկ քաղաք։",
  "Ձմռանը Ծաղկաձորում հավաքվում են դահուկորդներն ու սահնակով սահողները։ Երեկոյան բոլորը տաքանում են թեյով և պատմում օրվա արկածների մասին։",
  "Գիրք կարդալը նման է ճանապարհորդության, որի համար տոմս պետք չէ։ Բավական է բացել առաջին էջը, և դուք արդեն այլ աշխարհում եք։",
  "Տատիկի խոհանոցից միշտ գալիս էր թարմ հացի ու դաղձի բույրը։ Կիրակի օրերին ամբողջ ընտանիքը հավաքվում էր մեծ սեղանի շուրջ։",
  "Գառնիի տաճարը կառուցվել է առաջին դարում։ Մոտակա կիրճում կարելի է տեսնել բազալտե սյուներ, որոնց անվանում են Քարերի սիմֆոնիա։",
  "Աշնանը այգիներում խաղող են քաղում։ Հյութալի ողկույզները դնում են մեծ զամբյուղների մեջ, իսկ երեկոյան սեղանին հայտնվում է թարմ քաղցր գինի։",
];

/** Every distinct word in the passages, punctuation stripped, for word mode. */
export const WORDS: readonly string[] = Array.from(
  new Set(
    PASSAGES.join(" ")
      .replace(/[։,՝.]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 1 && !/\d/.test(w))
      .map((w) => w.toLocaleLowerCase("hy")),
  ),
);

export type TypingMode = "text" | "words";

/** Build a target text long enough for `seconds` of fast typing. */
export function buildTarget(mode: TypingMode, rnd: () => number = Math.random, minChars = 600): string {
  const parts: string[] = [];
  let len = 0;
  if (mode === "words") {
    while (len < minChars) {
      const w = WORDS[Math.floor(rnd() * WORDS.length)];
      parts.push(w);
      len += w.length + 1;
    }
    return parts.join(" ");
  }
  const order = PASSAGES.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  for (let k = 0; len < minChars; k++) {
    const p = PASSAGES[order[k % order.length]];
    parts.push(p);
    len += p.length + 1;
  }
  return parts.join(" ");
}

/** Characters treated as the same when typed (Latin colon for the Armenian full stop, etc.). */
const SAME: Record<string, string[]> = {
  "։": [":", "։"],
  "՝": ["`", "՝"],
  "և": ["և"],
};

export function charMatches(expected: string, typed: string): boolean {
  if (expected === typed) return true;
  return SAME[expected]?.includes(typed) ?? false;
}

export interface TypingResult {
  /** Words per minute, 5 characters = 1 word, correct characters only. */
  wpm: number;
  /** Characters per minute, correct characters only. */
  cpm: number;
  /** 0..100 */
  accuracy: number;
  correct: number;
  errors: number;
}

/**
 * Score a run. `typed` is what is on screen now; `keystrokes` and `mistakes`
 * count every character typed and every wrong one, including those later
 * erased, so accuracy reflects corrections too.
 */
export function scoreRun(target: string, typed: string, elapsedMs: number, keystrokes: number, mistakes: number): TypingResult {
  let correct = 0;
  for (let i = 0; i < typed.length; i++) if (charMatches(target[i], typed[i])) correct++;
  const minutes = Math.max(elapsedMs, 1000) / 60000;
  const cpm = Math.round(correct / minutes);
  return {
    wpm: Math.round(correct / 5 / minutes),
    cpm,
    accuracy: keystrokes ? Math.max(0, Math.round(((keystrokes - mistakes) / keystrokes) * 100)) : 100,
    correct,
    errors: mistakes,
  };
}

export interface TypingBest {
  [duration: string]: { wpm: number; cpm: number; accuracy: number; date: string } | undefined;
}

export function loadBest(): TypingBest {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const d = raw ? JSON.parse(raw) : null;
    return d && typeof d === "object" ? d : {};
  } catch {
    return {};
  }
}

export function saveBest(b: TypingBest): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(b));
  } catch {
    /* ignore */
  }
}
