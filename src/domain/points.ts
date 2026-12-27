import { saveEntry, settings, store } from '../data/store';
import type { PointTriple, Reward, Todo } from '../data/types';
import { isoDate } from '../lib/dates';
import { eatenOn, foodItems } from './food';
import { allRecords } from './records';
import { doneSets, sortedSessions } from './sessions';
import { allTodos, isDoneOn, isDueOn } from './todos';
import { weightEntries } from './weight';

/** What happened on one day, as counts or 0/1. */
interface DayCounts {
  train: number;
  best: number;
  food: number;
  prot: number;
  weigh: number;
  daily: number;
  all: number;
  todo: number;
  early: number;
}
export interface Level {
  n: number;
  have: number;
  need: number;
}
interface Points {
  raw: Record<string, number[]>;
  /** strength, body, discipline */
  sum: PointTriple;
  day: Record<string, number>;
  now: DayCounts;
  total: number;
  today: number;
}
/** All points are calculated from the entries. store.one.xp keeps what the entries can no longer tell, see Progress. */
export const pointsFor = (q: DayCounts): PointTriple => [
  Math.min(2, q.train) * 50 + Math.min(3, q.best) * 10,
  Math.min(3, q.food) * 5 + q.prot * 15 + q.weigh * 5,
  Math.min(10, q.daily) * 10 + q.all * 20 + Math.min(5, q.todo) * 5 + q.early * 10,
];

/** Something done between 4 and 9 am. */
export const isEarly = (ms: number | undefined, d: string) => {
  if (!ms) return false;
  const x = new Date(ms),
    u = x.getHours();
  return ms > 1 && u > 3 && u < 9 && isoDate(x) === d;
};
let pointsKey: unknown[] = [];

let pointsCache: Points;

export function pointsState(): Points {
  const t = isoDate(),
    x = store.one.xp || {},
    K = [t, store.sessions, store.todos, store.weights, store.food, store.one.xp, store.one.settings];
  if (K.every((v, i) => v === pointsKey[i])) return pointsCache;
  const D: Record<string, DayCounts> = {},
    at = (d: string) => (D[d] = D[d] || { train: 0, best: 0, food: 0, prot: 0, weigh: 0, daily: 0, all: 0, todo: 0, early: 0 }),
    wake = (ms: number | undefined, d: string) => {
      if (isEarly(ms, d)) at(d).early = 1;
    },
    g = settings().prot,
    L = allTodos(),
    R = L.filter((y) => y.r);
  at(t);
  for (const s of sortedSessions())
    if (s.kind === 'run' || doneSets(s).length) {
      const q = at(s.date);
      q.train++;
      q.best += allRecords().r[s.id].length;
      wake(s.end, s.date);
    }
  for (const d in store.weights) {
    at(d).weigh = 1;
    wake(store.weights[d].at, d);
  }
  for (const d in store.food) {
    const I = foodItems(d).filter((y) => y.k != null),
      n = I.length;
    I.forEach((y) => wake(y.t, d));
    if (n) {
      at(d).food = n;
      if (g && eatenOn(d).p >= g) at(d).prot = 1;
    }
  }
  for (const y of L) {
    for (const [d, ms] of Object.entries(y.log || {})) {
      at(d).daily++;
      wake(ms, d);
    }
    if (!y.r && y.d) {
      const d = isoDate(new Date(y.d));
      at(d).todo++;
      wake(y.d, d);
    }
  }
  for (const [d, n] of Object.entries(x.gone || {})) at(d).todo += n;
  for (const d in D)
    if (D[d].daily) {
      const due = R.filter((y) => isoDate(new Date(y.c)) <= d && isDueOn(y, d));
      if (due.length && due.every((y) => isDoneOn(y, d))) D[d].all = 1;
    }
  const raw: Record<string, number[]> = {},
    day: Record<string, number> = {},
    sum: PointTriple = [0, 0, 0],
    B = x.days || {},
    best = (d: string) => ([0, 1, 2] as const).map((i) => Math.max(raw[d]?.[i] || 0, B[d]?.[i] || 0));
  for (const d in D) raw[d] = pointsFor(D[d]).map((v, i) => Math.max(0, v - (x.off?.[d]?.[i] || 0)));
  for (const d of new Set([...Object.keys(raw), ...Object.keys(B)]))
    day[d] = best(d).reduce((a, v, i) => {
      sum[i as 0 | 1 | 2] += v;
      return a + v;
    }, 0);
  // chest points count as discipline, not towards the goal of the day
  for (const n of Object.values(x.box || {})) sum[2] += n;
  pointsKey = K;
  return (pointsCache = { raw, sum, day, now: D[t], total: sum[0] + sum[1] + sum[2], today: day[t] });
}

export const levelOf = (p: number, first: number, more: number): Level => {
  let n = 1,
    need = first;
  while (p >= need) {
    p -= need;
    need += more;
    n++;
  }
  return { n, have: p, need };
};

export const currentLevel = () => levelOf(pointsState().total, 100, 40);

/** Points from level n to the next. */
export const pointsNeeded = (n: number) => 100 + (n - 1) * 40;

/** Chapters: level 1 to 4, 5 to 9, 10 to 14 and so on. A personal reward waits at the end of each. */
export const CHAPTERS = [
  'Der Anfang',
  'Dranbleiben',
  'Im Flow',
  'Durchziehen',
  'Nicht zu stoppen',
  'Maschine',
  'Vorbild',
  'Legende',
];

export const chapterOf = (n: number) => Math.floor(n / 5);

export const chapterName = (c: number) => CHAPTERS[Math.min(c, CHAPTERS.length - 1)];

/** Level of the next reward. */
export const nextMilestone = (n: number) => (chapterOf(n) + 1) * 5;

export const rewardAt = (m: number): Reward => store.one.xp?.rew?.[m] || {};

/** Days in a row with the goal reached. A streak starts with one rest day, every seven days add one, two at most. */
export const dayGoal = () => settings().pts || 30;

/** Daily chest: mostly few extra points, rarely many. */
export const rollChest = () => {
  const z = Math.random();
  return z < 0.4 ? 10 : z < 0.7 ? 15 : z < 0.88 ? 20 : z < 0.97 ? 30 : 50;
};

/** Writes past days down so that deleting entries does not take their points. Before deleting, today as well. */
export function settlePastDays(all?: boolean) {
  const X = store.one.xp || {},
    B = X.days || {},
    t = isoDate(),
    days: Record<string, number[]> = {},
    hit: Record<string, number> = {},
    g = dayGoal(),
    P = pointsState();
  for (const d in P.day) if (d < t && P.day[d] >= g && !X.hit?.[d]) hit[d] = 1;
  for (const [d, v] of Object.entries(P.raw))
    if ((all || d < t) && v.some((x, i) => x > (B[d]?.[i] || 0)))
      days[d] = v.map((x, i) => Math.max(x, B[d]?.[i] || 0));
  if (Object.keys(days).length + Object.keys(hit).length) saveEntry('one', 'xp', { days, hit }, 'merge');
}

export const countDeletedTodos = (L: Todo[], n: number) => {
  const g: Record<string, number> = {};
  for (const x of L)
    if (!x.r && x.d) {
      const d = isoDate(new Date(x.d));
      g[d] = (g[d] ?? store.one.xp?.gone?.[d] ?? 0) + n;
    }
  if (Object.keys(g).length) saveEntry('one', 'xp', { gone: g }, 'merge');
};

export const progressCounts = () => ({
  tr: sortedSessions().length,
  we: weightEntries().length,
  fo: Object.keys(store.food).reduce((a, d) => a + foodItems(d).length, 0),
  td: allTodos().reduce((a, x) => a + (x.r ? Object.keys(x.log || {}).length : x.d ? 1 : 0), 0),
});

export const gainLabel = (f: () => void) => {
  const a = pointsState().total;
  f();
  const n = pointsState().total - a;
  return n > 0 ? `, +${n} Punkte` : '';
};
