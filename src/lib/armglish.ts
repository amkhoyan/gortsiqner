/**
 * "Armglish": Armenian text with the English tech words people actually say
 * left in English — `Download անել screenshot-ը`, `copy արվեց`, `preview-ում`.
 *
 * Derived from the Armenian (`hy`) copy rather than translated separately:
 * nouns are swapped for the English term and keep their Armenian ending after
 * a hyphen; common verbs become the spoken "English verb + անել" form.
 * Used by scripts/build-armglish.ts (messages) and tool-content.ts (SEO prose).
 */

/** Inflectional endings a swapped noun may carry. Anything else (a derived
 *  word such as ձևաչափիչ) is left alone instead of producing a hybrid. */
const ENDINGS = [
  "", "ը", "ն", "ի", "ին", "ից", "ով", "ում", "ու", "ուն",
  "եր", "երը", "երն", "երի", "երին", "երից", "երով", "երում",
  "ներ", "ները", "ներն", "ների", "ներին", "ներից", "ներով", "ներում",
];

/** Armenian noun stem → English term. Longer stems are tried first. */
const NOUNS: Record<string, string> = {
  էկրանապատկեր: "screenshot",
  սեղմատախտակ: "clipboard",
  գաղտնաբառ: "password",
  բրաուզեր: "browser",
  ձևաչափիչ: "formatter",
  ձևաչափ: "format",
  կարգավորում: "setting",
  նախադիտում: "preview",
  ջրանիշ: "watermark",
  գեներատոր: "generator",
  փոխարկիչ: "converter",
  խմբագիր: "editor",
  սկաներ: "scanner",
  մակետ: "mockup",
  գծապատկեր: "chart",
  լուծաչափ: "resolution",
  թոքեն: "token",
  հեշ: "hash",
  հրահանգ: "prompt",
  ժամաչափ: "timer",
  էմոջի: "emoji",
  ֆավիկոն: "favicon",
  կոճակ: "button",
  ներդիր: "tab",
  հղում: "link",
  տեսախցիկ: "camera",
  խոսափող: "mic",
  ռեժիմ: "mode",
  ենթագիր: "subtitle",
  ենթագր: "subtitle",
  ծանուցում: "notification",
  ֆիլտր: "filter",
  տրանսկրիպցիա: "transcription",
  տառատեսակ: "font",
  մետատվյալ: "metadata",
  պիքսել: "pixel",
  սեսիա: "session",
  ԱԲ: "AI",
};

/** Whole-word verb forms → spoken Armglish. */
const VERBS: Record<string, string> = {};
function verb(stem: string, en: string) {
  const forms: Record<string, string> = {
    ել: `${en} անել`,
    եք: `${en} արեք`,
    վեց: `${en} արվեց`,
    վում: `${en} արվում`,
    վի: `${en} արվի`,
    ված: `${en} արված`,
    ելու: `${en} անելու`,
    ելիս: `${en} անելիս`,
    ում: en,
    ման: `${en}-ի`,
    ումը: `${en}-ը`,
    ումն: `${en}-ն`,
  };
  for (const [end, out] of Object.entries(forms)) {
    VERBS[stem + end] = out;
    const cap = stem[0].toUpperCase() + stem.slice(1) + end;
    VERBS[cap] = out[0].toUpperCase() + out.slice(1);
  }
}
verb("ներբեռն", "download");
verb("վերբեռն", "upload");
verb("պատճեն", "copy");
verb("արտահան", "export");
verb("ներմուծ", "import");
verb("սկանավոր", "scan");
verb("վերակայ", "reset");

/** Terms that end in a vowel sound when spoken. */
const VOWEL_END = new Set(["camera", "emoji", "preview", "metadata", "AI"]);

const ARM = "Ա-և";
const nounKeys = Object.keys(NOUNS).sort((a, b) => b.length - a.length);
const nounRe = new RegExp(
  `(?<![${ARM}])(${nounKeys.map((k) => `${k}|${k[0].toUpperCase()}${k.slice(1)}`).join("|")})(-?)([${ARM}]*)`,
  "g",
);
const verbRe = new RegExp(`(?<![${ARM}])(${Object.keys(VERBS).sort((a, b) => b.length - a.length).join("|")})(?![${ARM}])`, "g");

export function toArmglish(text: string): string {
  let out = text.replace(verbRe, (m) => VERBS[m] ?? m);
  out = out.replace(nounRe, (m, stem: string, hyphen: string, ending: string) => {
    if (!ENDINGS.includes(ending)) return m;
    const key = stem[0].toLowerCase() + stem.slice(1);
    const en = NOUNS[key] ?? NOUNS[stem];
    if (!en) return m;
    const word = stem[0] !== key[0] ? en[0].toUpperCase() + en.slice(1) : en;
    // Article after an English word follows its sound: -ն after a vowel
    // sound (camera-ն, preview-ն), -ը after a consonant (screenshot-ը).
    const fixed = VOWEL_END.has(en) && ending.startsWith("ը") ? "ն" + ending.slice(1) : ending;
    return fixed ? `${word}-${fixed}` : `${word}${hyphen}`;
  });
  return out;
}

/** Deep-maps every string in a messages object. */
export function armglishMessages<T>(value: T): T {
  if (typeof value === "string") return toArmglish(value) as T;
  if (Array.isArray(value)) return value.map(armglishMessages) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([k, v]) => [k, armglishMessages(v)]),
    ) as T;
  }
  return value;
}
