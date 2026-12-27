import { settings } from '../data/store';
import type { CatLook, SessionExercise } from '../data/types';
import { addDays, daysBetween, formatDay, isoDate, mondayOf, WEEKDAYS } from '../lib/dates';
import { countLabel, withComma } from '../lib/format';
import { esc } from '../lib/html';
import { Cat, type PoseName } from './cat';
import { type IconName, iconSvg } from './icons';
import type { Input } from './state';

export interface ButtonOptions {
  /** value for the action */
  v?: string | number | null;
  kind?: string;
  icon?: IconName;
  off?: boolean;
  /** spoken label */
  say?: string;
  type?: 'button' | 'submit';
}
interface TopBarOptions {
  back?: string;
  label?: string;
  sub?: string;
  end?: string;
  below?: string;
}
export type Point = [number, number];
export const actionAttr = (a: string, v?: string | number | null) =>
  (a ? ` data-a="${a}"` : '') + (v != null ? ` data-v="${esc(v)}"` : '');

/** kind: primary, tinted, plain, danger, raised (on the page background), plus wide or small */
export const button = (
  label: string,
  a: string,
  { v, kind = '', icon, off, say, type = 'button' }: ButtonOptions = {},
) =>
  `<button type="${type}" class="btn ${kind}"${actionAttr(a, v)}${say ? ` aria-label="${say}"` : ''}${off ? ' disabled' : ''}>${icon ? iconSvg(icon, 20) : ''}<span>${label}</span></button>`;

export const iconButton = (
  icon: IconName,
  a: string,
  label: string,
  { v, off }: Pick<ButtonOptions, 'v' | 'off'> = {},
) =>
  `<button type="button" class="icon-btn"${actionAttr(a, v)} aria-label="${esc(label)}" title="${esc(label)}"${off ? ' disabled' : ''}>${iconSvg(icon, 20)}</button>`;

export const badge = (t: string, icon?: IconName, quiet?: boolean) =>
  `<span class="badge${quiet ? ' quiet' : ''}">${icon ? iconSvg(icon, 14) : ''}${t}</span>`;

export const segmented = (
  a: string,
  opts: [string | number, string, IconName?][],
  cur: string | number | null,
  label: string,
) => {
  const i = opts.findIndex((o) => o[0] === cur);
  return `<div class="segmented${i < 0 ? ' none' : ''}" role="group" aria-label="${label}" style="--n:${opts.length};--i:${Math.max(0, i)}">${opts.map(([v, n, icon]) => `<button type="button"${actionAttr(a, v)} aria-pressed="${v === cur}">${icon ? iconSvg(icon, 17) : ''}${n}</button>`).join('')}</div>`;
};

export const inputId = (a: string) => 'i-' + a.replace(/\W/g, '-');

export const numberInput = (a: string, v: Input, label: string, ph: string) =>
  `<input id="${inputId(a)}" data-i="${a}" inputmode="decimal" autocomplete="off" value="${esc(typeof v === 'number' ? withComma(v) : (v ?? ''))}" placeholder="${ph}" aria-label="${label}">`;

const stepButton = (a: string, v: number, icon: IconName, say: string) =>
  `<button type="button"${actionAttr(a, v)} data-hold aria-label="${say}">${iconSvg(icon, 20)}</button>`;

export const stepButtons = (a: string, label: string): [string, string] => [
  stepButton(a, -1, 'minus', `${label} verringern`),
  stepButton(a, 1, 'plus', `${label} erhöhen`),
];

export const stepper = (a: string, v: Input, label: string, ph = '') => {
  const [m, p] = stepButtons(a, label);
  return `<div class="stepper">${m}${numberInput(a, v, label, ph)}${p}</div>`;
};

export const dial = (a: string, v: Input, title: string, label: string, ph = '') =>
  `<div class="dial"><label for="${inputId(a)}">${title}</label>${numberInput(a, v, label, ph)}<div>${stepButtons(a, label).join('')}</div></div>`;

export const field = (label: string, input: string) => `<label class="field"><span>${label}</span>${input}</label>`;

export const meterBar = (p: number) =>
  `<span class="meter" style="display:block"><i style="width:${Math.min(100, Math.max(0, p * 100)).toFixed(1)}%"></i></span>`;

export const setTrack = (ex: SessionExercise[]) => {
  const all = ex.flatMap((e) => e.sets);
  return `<div class="track" role="img" aria-label="${all.filter((s) => s.done).length} von ${all.length} Sätzen geschafft">${ex.map((e) => `<i style="flex:${e.sets.length}"><u style="width:${(e.sets.filter((s) => s.done).length / e.sets.length) * 100}%"></u></i>`).join('')}</div>`;
};

export const progressRing = (p: number, inner: string, size = '') => {
  const c = 2 * Math.PI * 62,
    q = Math.min(1, Math.max(0, p));
  return `<div class="ring ${size}"><svg viewBox="0 0 136 136" aria-hidden="true"><circle cx="68" cy="68" r="62"/><circle class="v" cx="68" cy="68" r="62" style="stroke-dasharray:${c.toFixed(1)};stroke-dashoffset:${(c * (1 - q)).toFixed(1)};opacity:${q ? 1 : 0}"/></svg><div>${inner}</div></div>`;
};

/** Smooth line that never overshoots the values. */
export const smoothPath = (P: Point[]) => {
  const f = (x: number) => x.toFixed(1),
    n = P.length;
  if (n < 3) return P.map((p, i) => (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1])).join('');
  const dx: number[] = [],
    m: number[] = [],
    t: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = P[i + 1][0] - P[i][0] || 1e-6;
    m[i] = (P[i + 1][1] - P[i][1]) / dx[i];
  }
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++)
    t[i] =
      m[i - 1] * m[i] <= 0
        ? 0
        : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / m[i - 1] + (dx[i] + 2 * dx[i - 1]) / m[i]);
  let s = 'M' + f(P[0][0]) + ' ' + f(P[0][1]);
  for (let i = 0; i < n - 1; i++) {
    const q = dx[i] / 3;
    s += `C${f(P[i][0] + q)} ${f(P[i][1] + q * t[i])} ${f(P[i + 1][0] - q)} ${f(P[i + 1][1] - q * t[i + 1])} ${f(P[i + 1][0])} ${f(P[i + 1][1])}`;
  }
  return s;
};

export const sparkline = (v: number[]) => {
  if (v.length < 2) return '';
  const lo = Math.min(...v),
    hi = Math.max(...v);
  return `<svg class="spark" viewBox="0 0 100 26" preserveAspectRatio="none" aria-hidden="true"><path d="${smoothPath(v.map((y, i) => [(i / (v.length - 1)) * 100, hi === lo ? 13 : 23 - ((y - lo) / (hi - lo)) * 20]))}"/></svg>`;
};

export const statTiles = (L: [string, string | number][]) =>
  `<div class="stats" style="--n:${L.length}">${L.map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>`;

export const pageHead = (t: string, s = '', end = '') =>
  `<header class="page-head"><div class="grow"><h1 id="ttl">${t}</h1>${s ? `<p class="mutedb">${s}</p>` : ''}</div>${end}${iconButton('gear', 'menu', 'Einstellungen')}</header>`;

export const topBar = (t: string, o: TopBarOptions = {}) =>
  `<header class="topbar"><div class="row">${iconButton('left', o.back || 'back', o.label || 'Zurück')}<div class="title"><b>${t}</b>${o.sub ? `<span class="mutedb small num">${o.sub}</span>` : ''}</div>${o.end || '<span class="spacer"></span>'}</div>${o.below || ''}</header>`;

export const sectionHead = (t: string, end = '') => `<div class="section"><h2>${t}</h2>${end}</div>`;

/** Arc of three quarters of a circle. At zero only its start is visible. */
export const progressArc = (p: number, inner: string) => {
  const L = 1.5 * Math.PI * 66,
    d = 'M32.3 125.7A66 66 0 1 1 125.7 125.7';
  return `<div class="arc"><svg viewBox="0 0 158 158" aria-hidden="true"><path d="${d}"/><path class="v" d="${d}" style="stroke-dasharray:${Math.max(0.1, L * Math.min(1, Math.max(0, p))).toFixed(1)} 999"/></svg>${inner}</div>`;
};

export const streakTag = (n: number) =>
  n
    ? `<span class="streak num" title="${countLabel(n, 'Tag', 'Tage')} in Folge">${iconSvg('flame', 17)}<span aria-hidden="true">${n}</span></span>`
    : '';

/** Month calendar: head with arrows, grid, and the row for a streak. */
export const monthHead = (m: string, first: string, sub: string, a: string) => {
  const s = m + '-01',
    now = isoDate().slice(0, 7);
  return `<div class="row"><div class="grow"><h3>${formatDay(s, { month: 'long', year: 'numeric' })}</h3><p class="muted small">${sub}</p></div>${first < now ? iconButton('left', a, 'Vorheriger Monat', { v: addDays(s, -1).slice(0, 7), off: m <= first }) + iconButton('right', a, 'Nächster Monat', { v: addDays(s, 32).slice(0, 7), off: m >= now }) : ''}</div>`;
};

export const monthGrid = (m: string, label: string, cell: (d: string, i: number) => string) => {
  const s = m + '-01';
  return `<div class="cal num" role="group" aria-label="${label}">${WEEKDAYS.map((d) => `<span class="wd" aria-hidden="true">${d}</span>`).join('')}${'<span aria-hidden="true"></span>'.repeat(daysBetween(mondayOf(s), s))}${Array.from({ length: new Date(+m.slice(0, 4), +m.slice(5), 0).getDate() }, (_, i) => cell(addDays(s, i), i + 1)).join('')}</div>`;
};

export const countRow = (t: string, sub: string, n: number) =>
  `<div class="row split"><p class="grow"><b>${t}</b><br><span class="muted small">${sub}</span></p><span class="figure num" style="font-size:34px">${n}</span></div>`;

export const catLook = (): CatLook => {
  const c = settings().cat || {};
  return { n: c.n || '', f: c.f && Cat.FUR[c.f] ? c.f : 'orange', x: c.x || '' };
};

export const catImage = (pose: PoseName, s = 6, l = catLook()) =>
  `<img class="px" src="${Cat.img(pose, l, s)}" width="${Cat.W * s}" height="${Cat.H * s}" alt="">`;
