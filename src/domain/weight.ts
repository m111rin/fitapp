import { memoize, store } from '../data/store';
import { addDays, daysBetween } from '../lib/dates';
import { formatNumber } from '../lib/format';

/** d: day, v: kg */
export interface WeightPoint {
  d: string;
  v: number;
}
export const weightEntries = memoize('weights', () =>
  Object.entries(store.weights)
    .map(([d, x]) => ({ d, v: x.kg }))
    .filter((x) => x.v > 0)
    .sort((a, b) => (a.d < b.d ? -1 : 1)),
);

/** Average of the seven days up to d. There has to be an entry on d. */
export const weightAverage = (W: WeightPoint[], d: string) => {
  const f = addDays(d, -6),
    x = W.filter((w) => w.d >= f && w.d <= d);
  return x.reduce((a, w) => a + w.v, 0) / x.length;
};

export const weightTrend = (W: WeightPoint[]) => {
  const l = W.at(-1),
    p = l && W.filter((w) => w.d <= addDays(l.d, -7)).at(-1);
  return !l || !p || daysBetween(p.d, l.d) > 21
    ? null
    : ((weightAverage(W, l.d) - weightAverage(W, p.d)) / daysBetween(p.d, l.d)) * 7;
};

export const trendLabel = (t: number | null, unit = 'pro Woche') =>
  t == null ? '' : Math.abs(t) < 0.05 ? 'Stabil' : `${t > 0 ? '+' : '−'}${formatNumber(Math.abs(t), 1, 1)} kg ${unit}`;
