import { describe, it, expect } from "vitest";
import {
  estimate1RM,
  workoutVolume,
  weekStart,
  weekStreak,
  workoutsThisWeek,
  exerciseProgress,
  finishWorkout,
  newWorkout,
  nextSet,
  parseData,
  mergeData,
  emptyData,
  toDisplay,
  fromDisplay,
  type Workout,
} from "@/lib/gym/workouts";

const w = (id: string, date: string, sets: [number, number][], exerciseId = "squat"): Workout => ({
  id,
  date,
  startedAt: new Date(date + "T10:00:00").getTime(),
  exercises: [{ id: "e" + id, exerciseId, sets: sets.map(([weight, reps]) => ({ weight, reps, done: true })) }],
});

describe("gym workouts", () => {
  it("estimates 1RM with Epley", () => {
    expect(estimate1RM(100, 1)).toBe(100);
    expect(estimate1RM(100, 10)).toBeCloseTo(133.33, 1);
    expect(estimate1RM(0, 10)).toBe(0);
  });

  it("sums volume over completed sets only", () => {
    const x = w("1", "2026-12-01", [[100, 5], [100, 5]]);
    x.exercises[0].sets.push({ weight: 200, reps: 5, done: false });
    expect(workoutVolume(x)).toBe(1000);
  });

  it("weeks start on Monday", () => {
    expect(weekStart("2026-12-06")).toBe("2026-11-30"); // Sunday
    expect(weekStart("2026-11-30")).toBe("2026-11-30");
  });

  it("counts this week and week streaks", () => {
    const list = [w("a", "2026-12-02", [[50, 5]]), w("b", "2026-11-25", [[50, 5]]), w("c", "2026-11-11", [[50, 5]])];
    expect(workoutsThisWeek(list, "2026-12-06").map((x) => x.id)).toEqual(["a"]);
    expect(weekStreak(list, "2026-12-06")).toBe(2);
    // No workout yet this week still keeps last week's streak alive.
    expect(weekStreak(list.slice(1), "2026-12-06")).toBe(1);
  });

  it("tracks per-exercise progress oldest first", () => {
    const p = exerciseProgress([w("2", "2026-12-03", [[110, 3]]), w("1", "2026-12-01", [[100, 5]])]);
    expect(p).toHaveLength(1);
    expect(p[0].sessions).toBe(2);
    expect(p[0].maxWeight).toBe(110);
    expect(p[0].history.map((h) => h.date)).toEqual(["2026-12-01", "2026-12-03"]);
  });

  it("finishing drops unfinished sets and returns null when empty", () => {
    const x = newWorkout("2026-12-06", 0);
    x.exercises.push({ id: "e", exerciseId: "squat", sets: [{ weight: 50, reps: 5, done: false }] });
    expect(finishWorkout(x, 1)).toBeNull();
    x.exercises[0].sets.push({ weight: 60, reps: 5, done: true });
    expect(finishWorkout(x, 1)!.exercises[0].sets).toHaveLength(1);
  });

  it("repeating a workout copies sets as not done", () => {
    const copy = newWorkout("2026-12-06", 0, w("1", "2026-12-01", [[100, 5]]));
    expect(copy.exercises[0].sets).toEqual([{ weight: 100, reps: 5, done: false }]);
  });

  it("new sets copy the previous set or last session", () => {
    const history = [w("1", "2026-12-01", [[80, 8]])];
    expect(nextSet({ id: "x", exerciseId: "squat", sets: [] }, history)).toEqual({ weight: 80, reps: 8, done: false });
    expect(nextSet({ id: "x", exerciseId: "deadlift", sets: [] }, history)).toEqual({ weight: 0, reps: 10, done: false });
  });

  it("parses and merges imported data, rejecting junk", () => {
    expect(() => parseData('{"foo":1}')).toThrow();
    const d = parseData(JSON.stringify({ workouts: [w("1", "2026-12-01", [[100, 5]]), { id: 3 }], unit: "lb" }));
    expect(d.workouts).toHaveLength(1);
    expect(d.unit).toBe("lb");
    const merged = mergeData({ ...emptyData(), workouts: [w("0", "2026-11-01", [[1, 1]])] }, d);
    expect(merged.workouts.map((x) => x.id)).toEqual(["1", "0"]);
  });

  it("converts units for display", () => {
    expect(toDisplay(100, "lb")).toBe(220.5);
    expect(fromDisplay(220.46226218, "lb")).toBeCloseTo(100, 5);
  });
});
