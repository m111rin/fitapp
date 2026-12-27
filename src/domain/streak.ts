import { store } from '../data/store';
import { addDays, isoDate } from '../lib/dates';
import { dayGoal, pointsState } from './points';

interface Streak {
  n: number;
  best: number;
  free: number;
  D: Record<string, 'on' | 'paused'>;
  lit: boolean;
}
let streakKey: unknown[] = [];

let streakCache: Streak;

export function dayStreak(): Streak {
  const P = pointsState(),
    g = dayGoal(),
    H = store.one.xp?.hit,
    K = [P, g, H];
  if (K.every((v, i) => v === streakKey[i])) return streakCache;
  const t = isoDate(),
    L = Object.keys(P.day)
      .filter((d) => P.day[d] > 0 && d <= t)
      .sort(),
    D: Streak['D'] = {};
  let n = 0,
    best = 0,
    free = 1;
  if (L.length)
    for (let d = L[0]; d <= t; d = addDays(d, 1)) {
      if (H?.[d] || P.day[d] >= g) {
        D[d] = 'on';
        best = Math.max(best, ++n);
        if (n % 7 === 0) free = Math.min(2, free + 1);
      } else if (d < t) {
        if (n && free) {
          free--;
          D[d] = 'paused';
        } else {
          n = 0;
          free = Math.max(1, free);
        }
      }
    }
  streakKey = K;
  return (streakCache = { n, best, free, D, lit: D[t] === 'on' });
}
