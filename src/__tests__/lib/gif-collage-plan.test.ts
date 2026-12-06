import { describe, expect, it } from "vitest";
import { assignment, cellStates, COLLAGE_LAYOUTS, stepCount } from "@/lib/gif-collage/plan";

describe("gif collage planning", () => {
  it("cycle moves every photo one cell per step and loops after n steps", () => {
    expect(assignment("cycle", 0, 5, 4)).toEqual([0, 1, 2, 3]);
    expect(assignment("cycle", 1, 5, 4)).toEqual([1, 2, 3, 4]);
    expect(assignment("cycle", 5, 5, 4)).toEqual(assignment("cycle", 0, 5, 4));
    expect(stepCount("cycle", 5, 4)).toBe(5);
  });

  it("repeats photos when there are fewer photos than cells", () => {
    expect(assignment("pulse", 0, 2, 4)).toEqual([0, 1, 0, 1]);
  });

  it("shuffle is deterministic and uses the given photos only", () => {
    const a = assignment("shuffle", 3, 4, 4);
    expect(assignment("shuffle", 3, 4, 4)).toEqual(a);
    expect([...a].sort()).toEqual([0, 1, 2, 3]);
  });

  it("reveal hides later cells, fades in the current one, then holds", () => {
    const mid = cellStates("reveal", 1, 0.1, 4, 4);
    expect(mid[0].alpha).toBe(1);
    expect(mid[1].alpha).toBeGreaterThan(0);
    expect(mid[1].alpha).toBeLessThan(1);
    expect(mid[2].alpha).toBe(0);
    const hold = cellStates("reveal", 4, 0.5, 4, 4);
    expect(hold.every((c) => c.alpha === 1)).toBe(true);
  });

  it("crossfades from the previous photo during the transition", () => {
    const st = cellStates("cycle", 1, 0, 3, 2);
    expect(st[0].prevPhoto).toBe(0);
    expect(st[0].photo).toBe(1);
    expect(st[0].mix).toBe(0);
    expect(cellStates("cycle", 1, 0.9, 3, 2)[0].mix).toBe(1);
  });

  it("layout cells stay inside their grid", () => {
    for (const l of COLLAGE_LAYOUTS) {
      for (const c of l.cells) {
        expect(c.c + c.cs).toBeLessThanOrEqual(l.cols);
        expect(c.r + c.rs).toBeLessThanOrEqual(l.rows);
      }
    }
  });
});
