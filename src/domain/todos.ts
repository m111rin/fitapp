import { memoize, store } from '../data/store';
import type { Todo } from '../data/types';
import { addDays, isoDate, parseDate, WEEKDAYS } from '../lib/dates';

/** Just ticked off: stays in place until the tapping stops, so nothing moves under the finger. */
export const justDone = new Set<string>();

export const allTodos = memoize('todos', () => Object.entries(store.todos).map(([i, x]) => ({ id: i, ...x })));

export const isDueOn = (x: Todo, d: string) => (x.r ?? '').includes(String(((parseDate(d).getDay() + 6) % 7) + 1));

export const isDoneOn = (x: Todo, d = isoDate()) => (x.r ? !!x.log?.[d] : !!x.d);

export const dailyTodos = () =>
  allTodos()
    .filter((x) => x.r)
    .sort((a, b) => Number(isDueOn(b, isoDate())) - Number(isDueOn(a, isoDate())) || a.c - b.c);

export const openTodos = () => [
  ...dailyTodos().filter((x) => (isDoneOn(x) ? justDone.has(x.id) : isDueOn(x, isoDate()))),
  ...allTodos()
    .filter((x) => !x.r && (!x.d || justDone.has(x.id)))
    .sort((a, b) => b.c - a.c),
];

export const doneTodos = () =>
  allTodos()
    .filter((x) => !x.r && x.d && !justDone.has(x.id))
    .sort((a, b) => (b.d ?? 0) - (a.d ?? 0));

export const doneTodayCount = () =>
  allTodos().filter((x) => (x.r ? isDoneOn(x) : x.d && isoDate(new Date(x.d)) === isoDate())).length;

/** Days in a row: only planned days count. Today counts once done and does not break the row before. */
export const currentChain = (x: Todo) => {
  const first = Object.keys(x.log || {}).sort()[0],
    t = isoDate();
  let n = 0;
  if (first)
    for (let d = t; d >= first; d = addDays(d, -1)) {
      if (isDoneOn(x, d)) n++;
      else if (isDueOn(x, d) && d !== t) break;
    }
  return n;
};

export const longestChain = (x: Todo) => {
  const first = Object.keys(x.log || {}).sort()[0],
    t = isoDate();
  let n = 0,
    m = 0;
  if (first)
    for (let d = first; d <= t; d = addDays(d, 1)) {
      if (isDoneOn(x, d)) m = Math.max(m, ++n);
      else if (isDueOn(x, d) && d !== t) n = 0;
    }
  return m;
};

export const weekdaysLabel = (r: string) => {
  const a = [...r].map((x) => WEEKDAYS[Number(x) - 1]);
  return a.length === 7
    ? ''
    : a.length > 2 && Number(r.at(-1)) - Number(r[0]) === a.length - 1
      ? `${a[0]} bis ${a.at(-1)}`
      : a.join(', ');
};
