import { memoize } from '../data/store';
import type { ActiveWorkout } from '../data/types';
import type { BestLift } from '../ui/state';
import { nameKey } from '../lib/format';
import { paceOf, type PastRun, runRecords, secondsOf } from './runs';
import { bestSet, sortedSessions, strengthOf } from './sessions';

export const allRecords = memoize('sessions', () => {
  const top: Record<string, number> = {},
    r: Record<string, string[]> = {},
    R: PastRun[] = [];
  sortedSessions()
    .slice()
    .reverse()
    .forEach((s) => {
      r[s.id] = [];
      if (s.km) {
        const p = paceOf(secondsOf(s), s.km);
        r[s.id].push(...runRecords(s.km, p, R));
        R.push({ km: s.km, p });
      }
      s.ex.forEach((e) => {
        const b = bestSet(e);
        if (!b) return;
        const k = nameKey(e.name),
          v = strengthOf(b);
        if (k in top && v > top[k] + 1e-9) r[s.id].push(e.name);
        top[k] = Math.max(top[k] ?? -1, v);
      });
    });
  return { r, top };
});

export const newRecords = (a: ActiveWorkout): BestLift[] =>
  a.ex.flatMap((e) => {
    const b = bestSet(e);
    const t = allRecords().top[nameKey(e.name)];
    return b && t != null && strengthOf(b) > t + 1e-9 ? [{ name: e.name, r: b.r, w: b.w }] : [];
  });
