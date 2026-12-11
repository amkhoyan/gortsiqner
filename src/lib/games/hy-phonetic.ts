/**
 * Windows "Armenian Phonetic" layout (kbdarmph), keyed by KeyboardEvent.code,
 * so people without an Armenian layout installed can still type Armenian:
 * the games map the physical key to the letter it carries on that layout.
 * Source: https://kbdlayout.info/kbdarmph/ (checked 2026-12-11).
 */
export const PHONETIC: Record<string, [lower: string, upper: string]> = {
  Backquote: ["՝", "՜"],
  Digit1: ["է", "Է"],
  Digit2: ["թ", "Թ"],
  Digit3: ["փ", "Փ"],
  Digit4: ["ձ", "Ձ"],
  Digit5: ["ջ", "Ջ"],
  Digit6: ["ւ", "Ւ"],
  Digit7: ["և", "և"],
  Digit8: ["ր", "Ր"],
  Digit9: ["չ", "Չ"],
  Digit0: ["ճ", "Ճ"],
  Equal: ["ժ", "Ժ"],
  KeyQ: ["ք", "Ք"],
  KeyW: ["ո", "Ո"],
  KeyE: ["ե", "Ե"],
  KeyR: ["ռ", "Ռ"],
  KeyT: ["տ", "Տ"],
  KeyY: ["ը", "Ը"],
  KeyU: ["ւ", "Ւ"],
  KeyI: ["ի", "Ի"],
  KeyO: ["օ", "Օ"],
  KeyP: ["պ", "Պ"],
  BracketLeft: ["խ", "Խ"],
  BracketRight: ["ծ", "Ծ"],
  Backslash: ["շ", "Շ"],
  KeyA: ["ա", "Ա"],
  KeyS: ["ս", "Ս"],
  KeyD: ["դ", "Դ"],
  KeyF: ["ֆ", "Ֆ"],
  KeyG: ["գ", "Գ"],
  KeyH: ["հ", "Հ"],
  KeyJ: ["յ", "Յ"],
  KeyK: ["կ", "Կ"],
  KeyL: ["լ", "Լ"],
  Semicolon: [";", "։"],
  Quote: ["՛", "\""],
  KeyZ: ["զ", "Զ"],
  KeyX: ["ղ", "Ղ"],
  KeyC: ["ց", "Ց"],
  KeyV: ["վ", "Վ"],
  KeyB: ["բ", "Բ"],
  KeyN: ["ն", "Ն"],
  KeyM: ["մ", "Մ"],
  Comma: [",", "<"],
  Period: ["․", ">"],
  Slash: ["/", "՞"],
  Space: [" ", " "],
};

/** Reverse lookup: Armenian character -> [code, needsShift]. */
export const KEY_FOR_CHAR: Record<string, [code: string, shift: boolean]> = (() => {
  const out: Record<string, [string, boolean]> = {};
  for (const [code, [lo, up]] of Object.entries(PHONETIC)) {
    if (!(lo in out)) out[lo] = [code, false];
    if (!(up in out)) out[up] = [code, true];
  }
  // ւ is on both 6 and U; U is the one people learn.
  out["ւ"] = ["KeyU", false];
  out["Ւ"] = ["KeyU", true];
  return out;
})();

const ARMENIAN = /[Ա-և։՚-՟]/;

export function isArmenian(ch: string): boolean {
  return ARMENIAN.test(ch);
}

/**
 * The Armenian character a key press should produce: the typed character when
 * the user already has an Armenian layout, else the phonetic mapping of the
 * physical key. Returns null for keys that type nothing we care about.
 */
export function armenianFromKey(e: { key: string; code: string; shiftKey: boolean }): string | null {
  if (e.key.length === 1 && isArmenian(e.key)) return e.key;
  const m = PHONETIC[e.code];
  if (!m) return null;
  return e.shiftKey ? m[1] : m[0];
}

/** Physical keyboard rows for drawing the phonetic layout. */
export const LAYOUT_ROWS: readonly (readonly string[])[] = [
  ["Backquote", "Digit1", "Digit2", "Digit3", "Digit4", "Digit5", "Digit6", "Digit7", "Digit8", "Digit9", "Digit0", "Equal"],
  ["KeyQ", "KeyW", "KeyE", "KeyR", "KeyT", "KeyY", "KeyU", "KeyI", "KeyO", "KeyP", "BracketLeft", "BracketRight", "Backslash"],
  ["KeyA", "KeyS", "KeyD", "KeyF", "KeyG", "KeyH", "KeyJ", "KeyK", "KeyL", "Semicolon", "Quote"],
  ["KeyZ", "KeyX", "KeyC", "KeyV", "KeyB", "KeyN", "KeyM", "Comma", "Period", "Slash"],
];
