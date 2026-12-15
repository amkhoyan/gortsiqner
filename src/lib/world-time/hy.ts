// Armenian fallbacks. Chrome and other Chromium browsers ship ICU without
// Armenian locale data, so Intl prints English dates and country names for
// "hy". When the browser lacks it we format these few pieces ourselves.

import { zonedParts } from "./time";

const MONTHS = ["հնվ", "փտվ", "մրտ", "ապր", "մյս", "հնս", "հլս", "օգս", "սեպ", "հոկ", "նոյ", "դեկ"];
const WEEKDAYS = ["կիր", "երկ", "երք", "չրք", "հնգ", "ուր", "շբթ"];

export const HY_COUNTRIES: Record<string, string> = {
  AE: "ԱՄԷ", AM: "Հայաստան", AR: "Արգենտինա", AT: "Ավստրիա", AU: "Ավստրալիա", BE: "Բելգիա", BG: "Բուլղարիա",
  BR: "Բրազիլիա", BY: "Բելառուս", CA: "Կանադա", CH: "Շվեյցարիա", CL: "Չիլի", CN: "Չինաստան", CO: "Կոլումբիա",
  CZ: "Չեխիա", DE: "Գերմանիա", DK: "Դանիա", EG: "Եգիպտոս", ES: "Իսպանիա", FI: "Ֆինլանդիա", FR: "Ֆրանսիա",
  GB: "Միացյալ Թագավորություն", GE: "Վրաստան", GR: "Հունաստան", HK: "Հոնկոնգ", HU: "Հունգարիա", ID: "Ինդոնեզիա",
  IE: "Իռլանդիա", IL: "Իսրայել", IN: "Հնդկաստան", IQ: "Իրաք", IR: "Իրան", IT: "Իտալիա", JP: "Ճապոնիա",
  KE: "Քենիա", KR: "Հարավային Կորեա", KZ: "Ղազախստան", LB: "Լիբանան", MA: "Մարոկկո", MX: "Մեքսիկա",
  NG: "Նիգերիա", NL: "Նիդեռլանդներ", NO: "Նորվեգիա", NP: "Նեպալ", NZ: "Նոր Զելանդիա", PE: "Պերու",
  PH: "Ֆիլիպիններ", PK: "Պակիստան", PL: "Լեհաստան", PT: "Պորտուգալիա", QA: "Կատար", RO: "Ռումինիա",
  RU: "Ռուսաստան", SA: "Սաուդյան Արաբիա", SE: "Շվեդիա", SG: "Սինգապուր", SY: "Սիրիա", TH: "Թաիլանդ",
  TR: "Թուրքիա", TW: "Թայվան", UA: "Ուկրաինա", US: "ԱՄՆ", UY: "Ուրուգվայ", UZ: "Ուզբեկստան",
  ZA: "Հարավաֆրիկյան Հանրապետություն",
};

/** True when this engine has real Armenian Intl data. */
export function intlHasArmenian(): boolean {
  try {
    return Intl.DateTimeFormat.supportedLocalesOf(["hy"]).length > 0;
  } catch {
    return false;
  }
}

/** "դեկ 6, կիր", the same shape ICU uses for hy short dates. */
export function hyShortDate(tz: string, date: Date): string {
  const p = zonedParts(tz, date);
  const weekday = new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay();
  return `${MONTHS[p.month - 1]} ${p.day}, ${WEEKDAYS[weekday]}`;
}

export function hyRelativeDay(delta: number): string {
  if (delta === 1) return "վաղը";
  if (delta === -1) return "երեկ";
  return delta > 0 ? `${delta} օր հետո` : `${-delta} օր առաջ`;
}
