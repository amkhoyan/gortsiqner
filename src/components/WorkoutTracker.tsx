"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Check, Copy, Download, Plus, Timer, Trash2, Trophy, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { ToolShell } from "@/components/template/tool-shell";
import { SettingsCard } from "@/components/shared/SettingsCard";
import { StatStrip } from "@/components/shared/StatStrip";
import { ModePicker } from "@/components/shared/ModePicker";
import { downloadText } from "@/lib/download";
import {
  MUSCLE_GROUPS,
  PRESET_EXERCISES,
  REST_OPTIONS,
  completedSetCount,
  dateStr,
  emptyData,
  exerciseProgress,
  finishWorkout,
  fromDisplay,
  lastPerformance,
  loadData,
  mergeData,
  newWorkout,
  nextSet,
  parseData,
  saveData,
  toDisplay,
  uid,
  weekStreak,
  workoutVolume,
  workoutsThisWeek,
  type Exercise,
  type GymData,
  type MuscleGroup,
  type Unit,
  type Workout,
  type WorkoutExercise,
  type WorkoutSet,
} from "@/lib/gym/workouts";

const SLUG = "workout-tracker";
const CUSTOM_PREFIX = "c_";

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** Number field that keeps the raw text while typing ("62." stays "62."). */
function NumberCell({
  value,
  onCommit,
  step,
  ariaLabel,
}: {
  value: number;
  onCommit: (v: number) => void;
  step: number;
  ariaLabel: string;
}) {
  const [text, setText] = useState(String(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(String(value));
  }, [value]);
  return (
    <Input
      type="number"
      inputMode="decimal"
      min={0}
      step={step}
      dir="ltr"
      aria-label={ariaLabel}
      className="h-9 w-20 text-center tabular-nums"
      value={text}
      onFocus={(e) => {
        focused.current = true;
        e.currentTarget.select();
      }}
      onBlur={() => {
        focused.current = false;
        setText(String(value));
      }}
      onChange={(e) => {
        setText(e.target.value);
        const n = parseFloat(e.target.value);
        if (Number.isFinite(n) && n >= 0) onCommit(n);
      }}
    />
  );
}

/** Tiny inline trend line for the progress tab. */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return null;
  const w = 120;
  const h = 32;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values
    .map((v, i) => `${((i / (values.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - min) / span) * (h - 4)).toFixed(1)}`)
    .join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden className="text-primary shrink-0">
      <polyline points={pts} fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

export default function WorkoutTracker() {
  const t = useTranslations("Tools.WorkoutTracker");
  const tc = useTranslations("ToolsConfig");
  const locale = useLocale();

  const [data, setData] = useState<GymData>(emptyData);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [view, setView] = useState<"history" | "progress">("history");
  const [pickExercise, setPickExercise] = useState<string>("");
  const [customName, setCustomName] = useState("");
  const [customMuscle, setCustomMuscle] = useState<MuscleGroup>("other");
  const [openWorkout, setOpenWorkout] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setData(loadData(typeof window !== "undefined" ? window.localStorage : undefined));
    setLoaded(true);
  }, []);

  const update = useCallback((fn: (d: GymData) => GymData) => {
    setData((prev) => {
      const next = fn(prev);
      saveData(window.localStorage, next);
      return next;
    });
  }, []);

  const active = data.active;
  const unit = data.unit;
  const today = dateStr(new Date(now));

  // One clock drives both the workout timer and the rest countdown.
  useEffect(() => {
    if (!active && restEndsAt === null) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [active, restEndsAt]);

  useEffect(() => {
    if (restEndsAt !== null && now >= restEndsAt) {
      setRestEndsAt(null);
      toast.success(t("restOver"));
      try {
        navigator.vibrate?.([200, 100, 200]);
      } catch {
        /* vibration not supported */
      }
    }
  }, [now, restEndsAt, t]);

  const exercises = useMemo<Exercise[]>(() => [...PRESET_EXERCISES, ...data.customExercises], [data.customExercises]);

  const exerciseName = useCallback(
    (id: string) => {
      if (id.startsWith(CUSTOM_PREFIX)) {
        return data.customExercises.find((c) => c.id === id)?.name ?? id;
      }
      return t(`exercises.${id}` as never) as string;
    },
    [data.customExercises, t],
  );

  const numberFmt = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }), [locale]);
  const dateFmt = useMemo(
    () => new Intl.DateTimeFormat(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" }),
    [locale],
  );
  const fmtWeight = (kg: number) => `${numberFmt.format(toDisplay(kg, unit))} ${t(unit === "kg" ? "unitKg" : "unitLb")}`;
  const fmtDate = (d: string) => dateFmt.format(new Date(d + "T12:00:00"));

  const history = data.workouts;
  const stats = useMemo(() => {
    const week = workoutsThisWeek(history, today);
    return {
      week: week.length,
      weekVolume: week.reduce((v, w) => v + workoutVolume(w), 0),
      streak: weekStreak(history, today),
      total: history.length,
    };
  }, [history, today]);
  const progress = useMemo(() => exerciseProgress(history), [history]);

  // ── active workout actions ────────────────────────────────────────────────
  const setActive = (fn: (w: Workout) => Workout) =>
    update((d) => (d.active ? { ...d, active: fn(d.active) } : d));

  const updateExercise = (exId: string, fn: (ex: WorkoutExercise) => WorkoutExercise) =>
    setActive((w) => ({ ...w, exercises: w.exercises.map((ex) => (ex.id === exId ? fn(ex) : ex)) }));

  const updateSet = (exId: string, i: number, patch: Partial<WorkoutSet>) =>
    updateExercise(exId, (ex) => ({ ...ex, sets: ex.sets.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));

  const startWorkout = (template?: Workout) => {
    const at = Date.now();
    setNow(at);
    update((d) => ({ ...d, active: newWorkout(dateStr(new Date(at)), at, template) }));
  };

  const addExercise = (exerciseId: string) => {
    if (!exerciseId) return;
    setActive((w) => {
      const ex: WorkoutExercise = { id: uid("e_"), exerciseId, sets: [] };
      ex.sets = [nextSet(ex, history)];
      return { ...w, exercises: [...w.exercises, ex] };
    });
    setPickExercise("");
  };

  const addCustomExercise = () => {
    const name = customName.trim();
    if (!name) {
      toast.error(t("enterExerciseName"));
      return;
    }
    const existing = data.customExercises.find((c) => c.name?.toLowerCase() === name.toLowerCase());
    const id = existing?.id ?? uid(CUSTOM_PREFIX);
    if (!existing) {
      update((d) => ({ ...d, customExercises: [...d.customExercises, { id, name, muscle: customMuscle }] }));
    }
    addExercise(id);
    setCustomName("");
  };

  const toggleSetDone = (exId: string, i: number, done: boolean) => {
    updateSet(exId, i, { done });
    if (done) {
      const at = Date.now();
      setNow(at);
      setRestEndsAt(at + data.restSeconds * 1000);
    }
  };

  const finish = () => {
    if (!active) return;
    const done = finishWorkout(active, Date.now());
    if (!done) {
      toast.error(t("nothingToSave"));
      return;
    }
    update((d) => ({ ...d, active: null, workouts: [done, ...d.workouts] }));
    setRestEndsAt(null);
    toast.success(t("workoutSaved"));
  };

  const discard = () => {
    if (!confirm(t("confirmDiscard"))) return;
    update((d) => ({ ...d, active: null }));
    setRestEndsAt(null);
  };

  const deleteWorkout = (id: string) => {
    if (!confirm(t("confirmDelete"))) return;
    update((d) => ({ ...d, workouts: d.workouts.filter((w) => w.id !== id) }));
    toast.success(t("workoutDeleted"));
  };

  // ── backup ────────────────────────────────────────────────────────────────
  const exportJson = () => {
    downloadText(JSON.stringify({ ...data, active: null }, null, 2), `workouts-${today}.json`, "application/json");
  };

  const importJson = async (file: File | undefined) => {
    if (!file) return;
    try {
      const incoming = parseData(await file.text());
      update((d) => mergeData(d, incoming));
      toast.success(t("imported", { count: incoming.workouts.length }));
    } catch {
      toast.error(t("importFailed"));
    }
    if (fileRef.current) fileRef.current.value = "";
  };

  const lastWorkout = history[0];
  const unitLabel = t(unit === "kg" ? "unitKg" : "unitLb");
  const restLeft = restEndsAt !== null ? (restEndsAt - now) / 1000 : 0;

  const renderExercisePicker = () => (
    <SettingsCard title={t("addExercise")}>
      <div className="flex flex-col sm:flex-row gap-2">
        <Select value={pickExercise} onValueChange={(v) => addExercise(v)}>
          <SelectTrigger className="sm:flex-1" aria-label={t("chooseExercise")}>
            <SelectValue placeholder={t("chooseExercise")} />
          </SelectTrigger>
          <SelectContent>
            {MUSCLE_GROUPS.map((m) => {
              const items = exercises.filter((e) => e.muscle === m);
              if (items.length === 0) return null;
              return (
                <SelectGroup key={m}>
                  <SelectLabel>{t(`muscles.${m}` as never)}</SelectLabel>
                  {items.map((e) => (
                    <SelectItem key={e.id} value={e.id}>
                      {exerciseName(e.id)}
                    </SelectItem>
                  ))}
                </SelectGroup>
              );
            })}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="gym-custom-name">{t("customExercise")}</Label>
        <div className="flex flex-col sm:flex-row gap-2">
          <Input
            id="gym-custom-name"
            placeholder={t("customExercisePlaceholder")}
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomExercise()}
            className="sm:flex-1"
          />
          <Select value={customMuscle} onValueChange={(v) => setCustomMuscle(v as MuscleGroup)}>
            <SelectTrigger className="sm:w-40" aria-label={t("muscleGroup")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MUSCLE_GROUPS.map((m) => (
                <SelectItem key={m} value={m}>
                  {t(`muscles.${m}` as never)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={addCustomExercise}>
            <Plus className="w-4 h-4 me-1" />
            {t("add")}
          </Button>
        </div>
      </div>
    </SettingsCard>
  );

  const renderActive = (w: Workout) => (
    <div className="space-y-4" data-testid="gym-active-workout">
      <Card>
        <CardContent className="pt-4 pb-4 flex flex-wrap items-center gap-3 justify-between">
          <div>
            <div className="font-semibold">{t("currentWorkout")}</div>
            <div className="text-sm text-muted-foreground">
              {fmtDate(w.date)} · <span dir="ltr" className="tabular-nums">{formatClock((now - w.startedAt) / 1000)}</span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={discard}>
              {t("discard")}
            </Button>
            <Button onClick={finish} data-testid="gym-finish">
              <Check className="w-4 h-4 me-1" />
              {t("finishWorkout")}
            </Button>
          </div>
        </CardContent>
      </Card>

      {restEndsAt !== null && (
        <div
          className="sticky top-2 z-10 flex items-center justify-between gap-3 rounded-lg border bg-background/95 px-4 py-3 shadow-sm"
          role="timer"
          aria-live="off"
        >
          <span className="flex items-center gap-2 font-medium">
            <Timer className="w-4 h-4" />
            {t("rest")} <span dir="ltr" className="tabular-nums">{formatClock(Math.ceil(restLeft))}</span>
          </span>
          <div className="flex gap-1">
            <Button size="sm" variant="outline" onClick={() => setRestEndsAt((r) => (r ?? Date.now()) + 30000)}>
              +30 {t("secondsShort")}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setRestEndsAt(null)}>
              {t("skipRest")}
            </Button>
          </div>
        </div>
      )}

      {w.exercises.length === 0 && (
        <p className="text-sm text-muted-foreground text-center py-4">{t("noExercisesYet")}</p>
      )}

      {w.exercises.map((ex) => {
        const last = lastPerformance(history, ex.exerciseId);
        return (
          <Card key={ex.id}>
            <CardContent className="pt-4 pb-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium">{exerciseName(ex.exerciseId)}</div>
                  {last && (
                    <div className="text-xs text-muted-foreground">
                      {t("lastTime")}{" "}
                      <span dir="ltr">
                        {last.map((s) => `${numberFmt.format(toDisplay(s.weight, unit))}×${s.reps}`).join(", ")}
                      </span>
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="w-8 h-8 text-destructive hover:text-destructive"
                  aria-label={t("removeExercise")}
                  title={t("removeExercise")}
                  onClick={() => setActive((cur) => ({ ...cur, exercises: cur.exercises.filter((e) => e.id !== ex.id) }))}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>

              <div className="grid grid-cols-[2rem_auto_auto_1fr_auto] items-center gap-x-2 gap-y-2 text-sm">
                <span className="text-xs text-muted-foreground">{t("set")}</span>
                <span className="text-xs text-muted-foreground">{unitLabel}</span>
                <span className="text-xs text-muted-foreground">{t("reps")}</span>
                <span />
                <span />
                {ex.sets.map((s, i) => (
                  <SetRow
                    key={i}
                    index={i}
                    set={s}
                    unit={unit}
                    labels={{ weight: unitLabel, reps: t("reps"), done: t("markDone"), remove: t("removeSet") }}
                    onWeight={(v) => updateSet(ex.id, i, { weight: fromDisplay(v, unit) })}
                    onReps={(v) => updateSet(ex.id, i, { reps: Math.round(v) })}
                    onToggle={() => toggleSetDone(ex.id, i, !s.done)}
                    onRemove={() => updateExercise(ex.id, (cur) => ({ ...cur, sets: cur.sets.filter((_, j) => j !== i) }))}
                  />
                ))}
              </div>

              <Button
                variant="outline"
                size="sm"
                onClick={() => updateExercise(ex.id, (cur) => ({ ...cur, sets: [...cur.sets, nextSet(cur, history)] }))}
              >
                <Plus className="w-4 h-4 me-1" />
                {t("addSet")}
              </Button>
            </CardContent>
          </Card>
        );
      })}

      {renderExercisePicker()}
    </div>
  );

  const renderHistory = () =>
    history.length === 0 ? (
      <p className="text-sm text-muted-foreground text-center py-8">{t("noWorkoutsYet")}</p>
    ) : (
      <div className="space-y-3" data-testid="gym-history">
        {history.map((w) => {
          const open = openWorkout === w.id;
          const minutes = w.finishedAt ? Math.round((w.finishedAt - w.startedAt) / 60000) : null;
          return (
            <Card key={w.id}>
              <CardContent className="pt-4 pb-4">
                <div className="flex items-start justify-between gap-2">
                  <button
                    className="text-start flex-1 min-w-0"
                    onClick={() => setOpenWorkout(open ? null : w.id)}
                    aria-expanded={open}
                  >
                    <div className="font-medium">{fmtDate(w.date)}</div>
                    <div className="text-xs text-muted-foreground">
                      {t("summary", {
                        exercises: w.exercises.length,
                        sets: completedSetCount(w),
                      })}
                      {" · "}
                      {fmtWeight(workoutVolume(w))}
                      {minutes !== null && minutes > 0 && <> · {t("minutes", { count: minutes })}</>}
                    </div>
                    {!open && (
                      <div className="text-xs text-muted-foreground truncate mt-1">
                        {w.exercises.map((e) => exerciseName(e.exerciseId)).join(", ")}
                      </div>
                    )}
                  </button>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-8 h-8"
                      aria-label={t("repeatWorkout")}
                      title={t("repeatWorkout")}
                      disabled={!!active}
                      onClick={() => startWorkout(w)}
                    >
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="w-8 h-8 text-destructive hover:text-destructive"
                      aria-label={t("deleteWorkout")}
                      title={t("deleteWorkout")}
                      onClick={() => deleteWorkout(w.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
                {open && (
                  <ul className="mt-3 space-y-1 text-sm">
                    {w.exercises.map((e) => (
                      <li key={e.id} className="flex flex-wrap gap-x-2">
                        <span className="font-medium">{exerciseName(e.exerciseId)}</span>
                        <span className="text-muted-foreground" dir="ltr">
                          {e.sets.map((s) => `${numberFmt.format(toDisplay(s.weight, unit))}×${s.reps}`).join(", ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>
    );

  const renderProgress = () =>
    progress.length === 0 ? (
      <p className="text-sm text-muted-foreground text-center py-8">{t("noProgressYet")}</p>
    ) : (
      <div className="space-y-2" data-testid="gym-progress">
        {progress.map((p) => (
          <Card key={p.exerciseId}>
            <CardContent className="pt-3 pb-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-medium truncate">{exerciseName(p.exerciseId)}</div>
                <div className="text-xs text-muted-foreground flex flex-wrap gap-x-3">
                  <span className="inline-flex items-center gap-1">
                    <Trophy className="w-3 h-3 text-yellow-500" />
                    {t("heaviest", { value: fmtWeight(p.maxWeight) })}
                  </span>
                  {p.best1RM > 0 && (
                    <span>{t("est1RM", { value: fmtWeight(p.best1RM) })}</span>
                  )}
                  <span>{t("sessions", { count: p.sessions })}</span>
                </div>
              </div>
              <Sparkline values={p.history.map((h) => h.value)} />
            </CardContent>
          </Card>
        ))}
        <p className="text-xs text-muted-foreground">{t("est1RMHint")}</p>
      </div>
    );

  return (
    <ToolShell
      slug={SLUG}
      title={tc(`tools.${SLUG}.name`)}
      sub={tc(`tools.${SLUG}.description`)}
      width="wide"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <StatStrip
          items={[
            { label: t("thisWeek"), value: stats.week },
            { label: t("weekVolume"), value: fmtWeight(stats.weekVolume) },
            { label: t("weekStreak"), value: stats.streak },
            { label: t("totalWorkouts"), value: stats.total },
          ]}
        />

        {active ? (
          renderActive(active)
        ) : (
          <Card>
            <CardContent className="pt-6 pb-6 flex flex-col items-center gap-3 text-center">
              <div className="text-4xl" aria-hidden>
                🏋️
              </div>
              <p className="text-muted-foreground text-sm max-w-md">{t("intro")}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => startWorkout()} disabled={!loaded} data-testid="gym-start">
                  <Plus className="w-4 h-4 me-1" />
                  {t("startWorkout")}
                </Button>
                {lastWorkout && (
                  <Button variant="outline" onClick={() => startWorkout(lastWorkout)}>
                    <Copy className="w-4 h-4 me-1" />
                    {t("repeatLast")}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <div className="space-y-3">
          <ModePicker
            aria-label={t("view")}
            options={[
              { value: "history", label: t("history") },
              { value: "progress", label: t("progress") },
            ]}
            value={view}
            onChange={setView}
          />
          {view === "history" ? renderHistory() : renderProgress()}
        </div>

        <SettingsCard title={t("settings")}>
          <div className="flex flex-wrap items-center gap-4">
            <div className="space-y-1.5">
              <Label>{t("units")}</Label>
              <ModePicker
                aria-label={t("units")}
                options={[
                  { value: "kg" as Unit, label: t("unitKg") },
                  { value: "lb" as Unit, label: t("unitLb") },
                ]}
                value={unit}
                onChange={(u) => update((d) => ({ ...d, unit: u }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("restTimer")}</Label>
              <ModePicker
                aria-label={t("restTimer")}
                options={REST_OPTIONS.map((s) => ({ value: String(s), label: formatClock(s) }))}
                value={String(data.restSeconds)}
                onChange={(v) => update((d) => ({ ...d, restSeconds: Number(v) }))}
              />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={exportJson} disabled={history.length === 0}>
              <Download className="w-4 h-4 me-1" />
              {t("exportBackup")}
            </Button>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
              <Upload className="w-4 h-4 me-1" />
              {t("importBackup")}
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => importJson(e.target.files?.[0])}
            />
          </div>
          <p className="text-xs text-muted-foreground">{t("storageNote")}</p>
        </SettingsCard>
      </div>
    </ToolShell>
  );
}

function SetRow({
  index,
  set,
  unit,
  labels,
  onWeight,
  onReps,
  onToggle,
  onRemove,
}: {
  index: number;
  set: WorkoutSet;
  unit: Unit;
  labels: { weight: string; reps: string; done: string; remove: string };
  onWeight: (v: number) => void;
  onReps: (v: number) => void;
  onToggle: () => void;
  onRemove: () => void;
}) {
  return (
    <>
      <span className="tabular-nums text-muted-foreground" dir="ltr">
        {index + 1}
      </span>
      <NumberCell value={toDisplay(set.weight, unit)} step={unit === "kg" ? 2.5 : 5} onCommit={onWeight} ariaLabel={labels.weight} />
      <NumberCell value={set.reps} step={1} onCommit={onReps} ariaLabel={labels.reps} />
      <button
        onClick={onToggle}
        aria-pressed={set.done}
        aria-label={labels.done}
        title={labels.done}
        className={`justify-self-start w-9 h-9 rounded-full border-2 flex items-center justify-center transition-colors ${
          set.done ? "bg-green-500 border-transparent text-white" : "border-border hover:border-primary"
        }`}
        data-testid="gym-set-done"
      >
        <Check className="w-4 h-4" />
      </button>
      <Button variant="ghost" size="icon" className="w-8 h-8" aria-label={labels.remove} title={labels.remove} onClick={onRemove}>
        <X className="w-4 h-4" />
      </Button>
    </>
  );
}
