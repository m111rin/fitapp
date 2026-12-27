import { memoize, settings, store } from '../data/store';
import type { ActiveWorkout, LiveExercise, PlanExercise, Session, TrainingSet } from '../data/types';
import { addDays, isoDate, mondayOf, relativeDayLower } from '../lib/dates';
import { formatDuration, formatNumber, nameKey } from '../lib/format';

/** Best set of an exercise: repetitions and weight. */
export interface Lift {
  r: number;
  w: number | null;
}
/** n: name, a: best set per training day, oldest first */
export interface ExerciseProgress {
  n: string;
  a: (Lift & { d: string })[];
}
export const sortedSessions = memoize('sessions', () =>
  Object.entries(store.sessions)
    .map(([i, s]) => ({ id: i, ...s }))
    .sort((a, b) => b.start - a.start),
);

export const doneSets = (s: Session | ActiveWorkout) => s.ex.flatMap((e) => e.sets.filter((x) => x.done));

export const volumeOf = (s: Session | ActiveWorkout) => doneSets(s).reduce((a, x) => a + x.r * (x.w || 0), 0);

export const minutesOf = (s: { start: number; end: number }) => Math.max(1, Math.round((s.end - s.start) / 6e4));

export const lastSets = (name: string) => {
  const k = nameKey(name);
  for (const s of sortedSessions())
    for (const e of s.ex)
      if (nameKey(e.name) === k) {
        const d = e.sets.filter((x) => x.done);
        if (d.length) return d;
      }
  return null;
};

/** 3 trainings unless set otherwise, 0 means no goal. */
export const weekGoal = () => {
  const w = settings().week;
  return w === undefined ? 3 : w || 0;
};

/** Estimated maximum for a single repetition. */
export const oneRepMax = (x: Lift) => (x.w || 0) * (1 + x.r / 30);
/** Comparable value, also for exercises without weight. */
export const strengthOf = (x: Lift) => (x.w ? oneRepMax(x) : x.r / 1000);

export const bestSet = (e: { sets: TrainingSet[] }): TrainingSet | null =>
  e.sets.filter((x) => x.done).reduce<TrainingSet | null>((a, x) => (!a || strengthOf(x) > strengthOf(a) ? x : a), null);

/** Best set per exercise and day, oldest first. */
export const strengthProgress = (from: string) => {
  const by: Record<string, ExerciseProgress> = {};
  sortedSessions()
    .filter((s) => s.date >= from)
    .slice()
    .reverse()
    .forEach((s) =>
      s.ex.forEach((e) => {
        const b = bestSet(e);
        if (!b) return;
        const x = (by[nameKey(e.name)] = by[nameKey(e.name)] || { n: e.name, a: [] }),
          l = x.a.at(-1);
        if (l?.d === s.date) {
          if (strengthOf(b) > strengthOf(l)) x.a[x.a.length - 1] = { r: b.r, w: b.w, d: s.date };
        } else x.a.push({ r: b.r, w: b.w, d: s.date });
      }),
    );
  return Object.values(by).sort((a, b) => b.a.length - a.a.length);
};

export const strengthDelta = (a: Lift, b: Lift) => {
  const w = (b.w || 0) - (a.w || 0),
    r = b.r - a.r,
    s = Math.sign(Math.round((strengthOf(b) - strengthOf(a)) * 1e6));
  return Math.abs(w) > 0.001
    ? { t: `${w > 0 ? '+' : '−'}${formatNumber(Math.abs(w))} kg`, s }
    : r
      ? { t: `${r > 0 ? '+' : '−'}${Math.abs(r)} Wdh.`, s }
      : { t: 'gleich', s: 0 };
};

export const trainingsThisWeek = () => sortedSessions().filter((s) => mondayOf(s.date) === mondayOf(isoDate())).length;

/** Weeks in a row with at least one training. The current week counts once there was one and does not break the row before. */
export const weekStreak = () => {
  const W = new Set(sortedSessions().map((s) => mondayOf(s.date)));
  let m = mondayOf(isoDate()),
    n = 0;
  const live = W.has(m);
  if (!live) m = addDays(m, -7);
  for (; W.has(m); m = addDays(m, -7)) n++;
  return { n, live };
};

export const firstOpenSet = (a: ActiveWorkout, from = 0): [number, number] | null => {
  for (let q = 0; q < a.ex.length; q++) {
    const i = (from + q) % a.ex.length,
      j = a.ex[i].sets.findIndex((s) => !s.done);
    if (j >= 0) return [i, j];
  }
  return null;
};

export const elapsedLabel = (a: ActiveWorkout) => {
  const m = Math.max(0, Math.floor((Date.now() - a.start) / 6e4)),
    d = new Date(a.start);
  return m < 360
    ? formatDuration(m)
    : `seit ${isoDate(d) === isoDate() ? '' : relativeDayLower(isoDate(d)) + ', '}${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`;
};

export const exerciseHistory = (name: string) => {
  const a = strengthProgress('0').find((x) => nameKey(x.n) === nameKey(name))?.a || [];
  return { a, w: a.some((x) => x.w) };
};

/** With a range it continues where the last training with this weight ended. */
export const makeSets = (e: PlanExercise, n = e.sets): TrainingSet[] => {
  const L = lastSets(e.name);
  return Array.from({ length: n }, (_, j) => {
    const l = L && (L[j] || L.at(-1)),
      w = e.weight ?? l?.w ?? null;
    return {
      pr: e.reps,
      ...(e.to ? { pm: e.to } : {}),
      pw: e.weight,
      r: e.to && l && l.w === w ? Math.min(e.to, Math.max(e.reps, l.r)) : e.reps,
      w,
      done: false,
    };
  });
};

export const liveExercise = (e: PlanExercise): LiveExercise => ({
  name: e.name,
  rest: e.rest,
  step: e.step || 2.5,
  sets: makeSets(e),
});

export const endOfWorkout = (a: ActiveWorkout) => (a.last && Date.now() - a.last > 18e5 ? a.last : Date.now());
