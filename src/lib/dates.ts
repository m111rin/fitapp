/** Days are plain local dates in the form YYYY-MM-DD. */
export const isoDate = (d = new Date()): string =>
  d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

export const parseDate = (s: string): Date => {
  const [y = 0, m = 1, d = 1] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number): string => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};
export const daysBetween = (a: string, b: string): number =>
  Math.round((parseDate(b).getTime() - parseDate(a).getTime()) / 864e5);
export const mondayOf = (s: string): string => addDays(s, -((parseDate(s).getDay() + 6) % 7));

export const WEEKDAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export const formatDay = (
  s: string,
  o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long' },
): string => parseDate(s).toLocaleDateString('de-DE', o);
export const relativeDay = (s: string): string =>
  s === isoDate()
    ? 'Heute'
    : s === addDays(isoDate(), -1)
      ? 'Gestern'
      : formatDay(s, { weekday: 'short', day: 'numeric', month: 'short' });
export const relativeDayLower = (s: string): string =>
  relativeDay(s).replace(/^(H|G)(?=eute|estern)/, (c) => c.toLowerCase());
