export const formatNumber = (x: number | null | undefined, max = 2, min = 0): string =>
  x == null || !isFinite(x)
    ? '–'
    : Number(x).toLocaleString('de-DE', { maximumFractionDigits: max, minimumFractionDigits: min });

/** Reads what people type: comma or dot, spaces ignored. Null if it is not a number. */
export const parseNumber = (input: string | number | null | undefined, max = 9999): number | null => {
  const v = String(input ?? '')
    .trim()
    .replace(/\s/g, '')
    .replace(',', '.');
  if (v === '' || !isFinite(Number(v))) return null;
  const n = Number(v);
  return n < 0 ? 0 : Math.min(n, max);
};
export const withComma = (v: number | string | null | undefined): string =>
  v == null ? '' : String(v).replace('.', ',');
export const countLabel = (n: number, one: string, many: string): string =>
  formatNumber(n, 0) + ' ' + (n === 1 ? one : many);

export const minSec = (s: number): string => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
export const clockText = (t: number): string => {
  const hours = Math.floor(t / 3600);
  const rest = minSec(t % 3600);
  return hours ? hours + ':' + rest.padStart(5, '0') : rest;
};
export const formatDuration = (m: number): string =>
  m < 60 ? m + ' Min.' : Math.floor(m / 60) + ' Std.' + (m % 60 ? ' ' + (m % 60) + ' Min.' : '');
export const formatDurationShort = (m: number): string =>
  m < 60 ? m + ' min' : Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') + ' h';

export const weightLabel = (w: number | null | undefined): string =>
  w == null ? 'Gewicht offen' : w === 0 ? 'ohne Gewicht' : formatNumber(w) + ' kg';
export const setLabel = (s: { r: number | string | null; w?: number | null }): string =>
  s.w ? s.r + ' × ' + formatNumber(s.w) + ' kg' : s.r + ' Wdh.';
/** Repetitions: fixed or as a range. */
export const repRange = (from: number | null, to?: number | string | null): string =>
  to && from != null && Number(to) > from ? from + '–' + to : String(from);
/** Names count as equal regardless of case and spacing. */
export const nameKey = (s: string): string => String(s).trim().toLowerCase().replace(/\s+/g, ' ');
