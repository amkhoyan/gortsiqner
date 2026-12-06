/**
 * Morse code playback timing (PARIS standard): dot = 1 unit, dash = 3,
 * gap inside a letter = 1, between letters = 3, between words = 7.
 */
export interface Beep {
  start: number; // seconds from playback start
  duration: number;
}

export function morseTimeline(morse: string, wpm = 18): { beeps: Beep[]; total: number } {
  const unit = 1.2 / wpm;
  const beeps: Beep[] = [];
  let t = 0;
  const words = morse.trim().split(/\s*\/\s*|\s{3,}/).filter(Boolean);
  words.forEach((word, wi) => {
    if (wi > 0) t += 7 * unit;
    const letters = word.split(/\s+/).filter(Boolean);
    letters.forEach((letter, li) => {
      if (li > 0) t += 3 * unit;
      let first = true;
      for (const sym of letter) {
        if (sym !== "." && sym !== "-") continue;
        if (!first) t += unit;
        first = false;
        const d = sym === "." ? unit : 3 * unit;
        beeps.push({ start: t, duration: d });
        t += d;
      }
    });
  });
  return { beeps, total: t };
}

/** Play the code through Web Audio. Returns a stop function. */
export function playMorse(morse: string, onEnd: () => void, wpm = 18, freq = 600): () => void {
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctx();
  const { beeps, total } = morseTimeline(morse, wpm);
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(ctx.destination);
  const osc = ctx.createOscillator();
  osc.frequency.value = freq;
  osc.connect(gain);
  const t0 = ctx.currentTime + 0.05;
  const ramp = 0.004; // short ramps avoid clicks
  for (const b of beeps) {
    gain.gain.setValueAtTime(0, t0 + b.start);
    gain.gain.linearRampToValueAtTime(0.4, t0 + b.start + ramp);
    gain.gain.setValueAtTime(0.4, t0 + b.start + b.duration - ramp);
    gain.gain.linearRampToValueAtTime(0, t0 + b.start + b.duration);
  }
  osc.start(t0);
  osc.stop(t0 + total + 0.05);
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    void ctx.close();
    onEnd();
  };
  osc.onended = finish;
  return () => {
    try {
      osc.stop();
    } catch {
      /* already stopped */
    }
    finish();
  };
}
