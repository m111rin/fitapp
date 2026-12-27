import { store } from '../data/store';
import type { ActiveWorkout, Session } from '../data/types';
import { isoDate, parseDate } from '../lib/dates';
import { clockText, formatNumber, minSec, parseNumber } from '../lib/format';
import type { DraftOf } from '../ui/state';
import { sortedSessions } from './sessions';

export type RunDraft = DraftOf<'run'>;
/** km and pace in seconds per km */
export interface PastRun {
  km: number;
  p: number;
}
/** A run is a session of kind "run" with km and no exercises. */
export const sortedRuns = () => sortedSessions().filter((s) => s.kind === 'run');

export const runSeconds = (a: ActiveWorkout) =>
  Math.floor((a.sec ?? 0) + (a.from ? Math.max(0, Date.now() - a.from) / 1e3 : 0));

export const secondsOf = (s: Session) => Math.max(1, Math.round((s.end - s.start) / 1e3));

export const paceOf = (sec: number, km: number) => Math.round(sec / km);

export const runLabel = (s: Session) => {
  const t = secondsOf(s);
  return s.km
    ? `${formatNumber(s.km)}\u00a0km in ${clockText(t)}, ${minSec(paceOf(t, s.km))}\u00a0min/km`
    : clockText(t) + (t < 3600 ? '\u00a0Min.' : '\u00a0Std.');
};

/** Records compared with earlier runs R. Pace only counts against runs that were not much shorter. */
export const runRecords = (km: number, p: number, R: PastRun[]) => {
  const like = R.filter((x) => x.km >= km * 0.8);
  return [
    ...(R.length && R.every((x) => x.km < km) ? ['Weiteste Strecke'] : []),
    ...(like.length && like.every((x) => x.p > p) ? ['Bestes Tempo auf die Distanz'] : []),
  ];
};

export const draftKm = (d: RunDraft) => Math.round((parseNumber(d.km, 500) || 0) * 100) / 100 || null;

export const draftSeconds = (d: RunDraft) =>
  Math.round((parseNumber(d.min, 2880) || 0) * 60 + (parseNumber(d.sek, 3599) || 0));

export const lastKm = () => sortedRuns().find((s) => s.km)?.km;

export const draftTimes = (d: RunDraft) => {
  const old = d.id ? store.sessions[d.id] : undefined,
    end = d.stop
      ? d.stop
      : old?.date === d.date
        ? old.end
        : d.date === isoDate()
          ? Date.now()
          : // runs added later are set to noon
            parseDate(d.date).getTime() + 432e5;
  return { start: end - draftSeconds(d) * 1e3, end };
};
