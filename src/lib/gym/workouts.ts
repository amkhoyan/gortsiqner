// Workout tracker data model + pure helpers. Everything lives in the visitor's
// localStorage; nothing here touches the network. Weights are stored in kg and
// converted for display, so switching units never rewrites history.

export type Unit = "kg" | "lb";

export type MuscleGroup = "chest" | "back" | "legs" | "shoulders" | "arms" | "core" | "other";

export const MUSCLE_GROUPS: MuscleGroup[] = ["chest", "back", "legs", "shoulders", "arms", "core", "other"];

export interface Exercise {
  /** Preset ids are their i18n key; custom ids start with "c_". */
  id: string;
  muscle: MuscleGroup;
  /** Only set on custom exercises (presets are translated by id). */
  name?: string;
}

export interface WorkoutSet {
  /** Stored in kg. 0 = bodyweight. */
  weight: number;
  reps: number;
  done: boolean;
}

export interface WorkoutExercise {
  id: string;
  exerciseId: string;
  sets: WorkoutSet[];
}

export interface Workout {
  id: string;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  startedAt: number;
  finishedAt?: number;
  note?: string;
  exercises: WorkoutExercise[];
}

export interface GymData {
  version: 1;
  unit: Unit;
  restSeconds: number;
  workouts: Workout[];
  customExercises: Exercise[];
  active: Workout | null;
}

export const STORAGE_KEY = "bt_gym_workouts";

export const PRESET_EXERCISES: Exercise[] = [
  { id: "benchPress", muscle: "chest" },
  { id: "inclineBenchPress", muscle: "chest" },
  { id: "pushUp", muscle: "chest" },
  { id: "squat", muscle: "legs" },
  { id: "legPress", muscle: "legs" },
  { id: "lunge", muscle: "legs" },
  { id: "romanianDeadlift", muscle: "legs" },
  { id: "hipThrust", muscle: "legs" },
  { id: "calfRaise", muscle: "legs" },
  { id: "deadlift", muscle: "back" },
  { id: "pullUp", muscle: "back" },
  { id: "barbellRow", muscle: "back" },
  { id: "latPulldown", muscle: "back" },
  { id: "overheadPress", muscle: "shoulders" },
  { id: "lateralRaise", muscle: "shoulders" },
  { id: "bicepCurl", muscle: "arms" },
  { id: "tricepPushdown", muscle: "arms" },
  { id: "dip", muscle: "arms" },
  { id: "plank", muscle: "core" },
  { id: "crunch", muscle: "core" },
];

export const REST_OPTIONS = [60, 90, 120, 180];

export const LB_PER_KG = 2.2046226218;

export function emptyData(): GymData {
  return { version: 1, unit: "kg", restSeconds: 90, workouts: [], customExercises: [], active: null };
}

export function uid(prefix = ""): string {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

export function toDisplay(kg: number, unit: Unit): number {
  const v = unit === "kg" ? kg : kg * LB_PER_KG;
  return Math.round(v * 10) / 10;
}

export function fromDisplay(value: number, unit: Unit): number {
  return unit === "kg" ? value : value / LB_PER_KG;
}

export function dateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Epley estimate of a one-rep max. */
export function estimate1RM(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return weight * (1 + reps / 30);
}

export function completedSets(ex: WorkoutExercise): WorkoutSet[] {
  return ex.sets.filter((s) => s.done && s.reps > 0);
}

/** Total kg lifted (weight × reps) over completed sets. */
export function workoutVolume(w: Workout): number {
  let total = 0;
  for (const ex of w.exercises) for (const s of completedSets(ex)) total += s.weight * s.reps;
  return total;
}

export function completedSetCount(w: Workout): number {
  return w.exercises.reduce((n, ex) => n + completedSets(ex).length, 0);
}

/** Monday of the week containing `day` (YYYY-MM-DD). */
export function weekStart(day: string): string {
  const d = new Date(day + "T12:00:00");
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return dateStr(d);
}

export function workoutsThisWeek(workouts: Workout[], today: string): Workout[] {
  const start = weekStart(today);
  return workouts.filter((w) => w.date >= start && w.date <= today);
}

/** Consecutive weeks (ending this week or last week) with at least one workout. */
export function weekStreak(workouts: Workout[], today: string): number {
  const weeks = new Set(workouts.map((w) => weekStart(w.date)));
  const cursor = new Date(weekStart(today) + "T12:00:00");
  if (!weeks.has(dateStr(cursor))) cursor.setDate(cursor.getDate() - 7);
  let streak = 0;
  while (weeks.has(dateStr(cursor))) {
    streak++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}

export interface ExerciseProgress {
  exerciseId: string;
  sessions: number;
  best1RM: number;
  maxWeight: number;
  lastDate: string;
  /** Best estimated 1RM per session, oldest first. */
  history: { date: string; value: number }[];
}

export function exerciseProgress(workouts: Workout[]): ExerciseProgress[] {
  const map = new Map<string, ExerciseProgress>();
  const sorted = [...workouts].sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt);
  for (const w of sorted) {
    for (const ex of w.exercises) {
      const sets = completedSets(ex);
      if (sets.length === 0) continue;
      let p = map.get(ex.exerciseId);
      if (!p) {
        p = { exerciseId: ex.exerciseId, sessions: 0, best1RM: 0, maxWeight: 0, lastDate: w.date, history: [] };
        map.set(ex.exerciseId, p);
      }
      const top = Math.max(...sets.map((s) => estimate1RM(s.weight, s.reps)));
      p.sessions++;
      p.best1RM = Math.max(p.best1RM, top);
      p.maxWeight = Math.max(p.maxWeight, ...sets.map((s) => s.weight));
      p.lastDate = w.date;
      p.history.push({ date: w.date, value: top });
    }
  }
  return [...map.values()].sort((a, b) => b.lastDate.localeCompare(a.lastDate));
}

/** The sets done for an exercise in the most recent finished workout that had it. */
export function lastPerformance(workouts: Workout[], exerciseId: string): WorkoutSet[] | null {
  const sorted = [...workouts].sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt);
  for (const w of sorted) {
    const ex = w.exercises.find((e) => e.exerciseId === exerciseId);
    if (ex) {
      const sets = completedSets(ex);
      if (sets.length) return sets;
    }
  }
  return null;
}

export function newWorkout(today: string, now: number, template?: Workout): Workout {
  return {
    id: uid("w_"),
    date: today,
    startedAt: now,
    exercises: template
      ? template.exercises
          .filter((ex) => completedSets(ex).length > 0)
          .map((ex) => ({
            id: uid("e_"),
            exerciseId: ex.exerciseId,
            sets: completedSets(ex).map((s) => ({ weight: s.weight, reps: s.reps, done: false })),
          }))
      : [],
  };
}

/** A new set for an exercise: copy the previous set, or the last session's first set. */
export function nextSet(ex: WorkoutExercise, history: Workout[]): WorkoutSet {
  const prev = ex.sets[ex.sets.length - 1];
  if (prev) return { weight: prev.weight, reps: prev.reps, done: false };
  const last = lastPerformance(history, ex.exerciseId);
  if (last) return { weight: last[0].weight, reps: last[0].reps, done: false };
  return { weight: 0, reps: 10, done: false };
}

/** Drop unfinished sets and empty exercises; null if nothing was done. */
export function finishWorkout(w: Workout, now: number): Workout | null {
  const exercises = w.exercises
    .map((ex) => ({ ...ex, sets: completedSets(ex) }))
    .filter((ex) => ex.sets.length > 0);
  if (exercises.length === 0) return null;
  return { ...w, exercises, finishedAt: now };
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

function cleanSet(s: unknown): WorkoutSet | null {
  if (!s || typeof s !== "object") return null;
  const o = s as Record<string, unknown>;
  if (!isNum(o.weight) || !isNum(o.reps)) return null;
  return { weight: Math.max(0, o.weight), reps: Math.max(0, Math.round(o.reps)), done: o.done !== false };
}

function cleanWorkout(w: unknown): Workout | null {
  if (!w || typeof w !== "object") return null;
  const o = w as Record<string, unknown>;
  if (typeof o.id !== "string" || typeof o.date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(o.date)) return null;
  if (!Array.isArray(o.exercises)) return null;
  const exercises: WorkoutExercise[] = [];
  for (const e of o.exercises) {
    if (!e || typeof e !== "object") continue;
    const eo = e as Record<string, unknown>;
    if (typeof eo.exerciseId !== "string" || !Array.isArray(eo.sets)) continue;
    exercises.push({
      id: typeof eo.id === "string" ? eo.id : uid("e_"),
      exerciseId: eo.exerciseId,
      sets: eo.sets.map(cleanSet).filter((s): s is WorkoutSet => s !== null),
    });
  }
  return {
    id: o.id,
    date: o.date,
    startedAt: isNum(o.startedAt) ? o.startedAt : new Date(o.date + "T12:00:00").getTime(),
    finishedAt: isNum(o.finishedAt) ? o.finishedAt : undefined,
    note: typeof o.note === "string" ? o.note : undefined,
    exercises,
  };
}

/** Parse stored or imported JSON; throws on anything that isn't gym data. */
export function parseData(raw: string): GymData {
  const o = JSON.parse(raw) as Record<string, unknown>;
  if (!o || typeof o !== "object" || !Array.isArray(o.workouts)) throw new Error("not gym data");
  const base = emptyData();
  const custom = Array.isArray(o.customExercises)
    ? (o.customExercises as unknown[]).flatMap((c) => {
        if (!c || typeof c !== "object") return [];
        const co = c as Record<string, unknown>;
        if (typeof co.id !== "string" || typeof co.name !== "string") return [];
        const muscle = MUSCLE_GROUPS.includes(co.muscle as MuscleGroup) ? (co.muscle as MuscleGroup) : "other";
        return [{ id: co.id, name: co.name, muscle }];
      })
    : [];
  return {
    version: 1,
    unit: o.unit === "lb" ? "lb" : "kg",
    restSeconds: isNum(o.restSeconds) && o.restSeconds > 0 ? o.restSeconds : base.restSeconds,
    workouts: (o.workouts as unknown[]).map(cleanWorkout).filter((w): w is Workout => w !== null),
    customExercises: custom,
    active: o.active ? cleanWorkout(o.active) : null,
  };
}

/** Merge imported data into existing: union by id, imported wins on clash. */
export function mergeData(current: GymData, incoming: GymData): GymData {
  const workouts = new Map(current.workouts.map((w) => [w.id, w]));
  for (const w of incoming.workouts) workouts.set(w.id, w);
  const custom = new Map(current.customExercises.map((c) => [c.id, c]));
  for (const c of incoming.customExercises) custom.set(c.id, c);
  return {
    ...current,
    workouts: [...workouts.values()].sort((a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt),
    customExercises: [...custom.values()],
  };
}

export function loadData(storage: Pick<Storage, "getItem"> | undefined): GymData {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    return raw ? parseData(raw) : emptyData();
  } catch {
    return emptyData();
  }
}

export function saveData(storage: Pick<Storage, "setItem"> | undefined, data: GymData): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* quota or private mode: keep working in memory */
  }
}
