import { storage } from '../data/store';
import type { ColorRole, Design } from '../data/types';

/** Three numbers: red, green, blue or hue, saturation, lightness. */
type RGB = [number, number, number];
export type Palette = Record<ColorRole | 'acc', string>;

/* A theme has four base colours per mode. tokens() derives all other tones from them and keeps text
   readable on every surface, also with colours the user has picked. */
type Quad = [string, string, string, string];
interface Preset {
  n: string;
  l: Quad;
  d: Quad;
}
const LIST: Record<string, Preset> & { minze: Preset } = {
  // [background, card, text, accent] for light (l) and dark (d)
  minze: {
    n: 'Minze',
    l: ['#f4f6f8', '#ffffff', '#101413', '#118f66'],
    d: ['#0f1514', '#18211f', '#eef5f3', '#5fdcb0'],
  },
  petrol: {
    n: 'Petrol',
    l: ['#f3f4f4', '#ffffff', '#15191a', '#0b6e6b'],
    d: ['#0e1515', '#192222', '#eef3f2', '#57c6bd'],
  },
  graphit: {
    n: 'Graphit',
    l: ['#f2f2f3', '#ffffff', '#17171a', '#2b2b30'],
    d: ['#000000', '#1c1c1e', '#f5f5f7', '#e9e9ec'],
  },
  ozean: {
    n: 'Ozean',
    l: ['#eef2f8', '#ffffff', '#101b2b', '#1a5fd0'],
    d: ['#0b1524', '#152238', '#ebf1fa', '#7aacff'],
  },
  wald: {
    n: 'Wald',
    l: ['#f0f4ed', '#ffffff', '#182018', '#2c6e45'],
    d: ['#0f1812', '#1a261e', '#eef4ee', '#7bcb98'],
  },
  sand: {
    n: 'Sand',
    l: ['#f3ede3', '#fffdf8', '#272119', '#8c5a24'],
    d: ['#1a1611', '#27211a', '#f6efe4', '#e0b27a'],
  },
  beere: {
    n: 'Beere',
    l: ['#f8f0f3', '#ffffff', '#26141c', '#9c2a58'],
    d: ['#1a0f15', '#2a1a22', '#f8ecf1', '#f293b8'],
  },
  lavendel: {
    n: 'Lavendel',
    l: ['#f2f0fa', '#ffffff', '#1c1930', '#5746b5'],
    d: ['#13111f', '#201d31', '#f0edfb', '#b3a7fa'],
  },
  pur: { n: 'Pur', l: ['#ffffff', '#f3f3f3', '#0a0a0a', '#c7430b'], d: ['#000000', '#161616', '#ffffff', '#ff8f57'] },
};
const ACCENTS: [string, string, string][] = [
  // [for light, for dark, name]; the light value is the one that is saved
  ['#0b6e6b', '#57c6bd', 'Petrol'],
  ['#0a7ea4', '#5cc3e6', 'Türkis'],
  ['#1a5fd0', '#7aacff', 'Blau'],
  ['#5746b5', '#b3a7fa', 'Violett'],
  ['#9c2a58', '#f293b8', 'Beere'],
  ['#c22f35', '#ff8b8b', 'Rot'],
  ['#c7430b', '#ff8f57', 'Orange'],
  ['#8c5a24', '#e0b27a', 'Bronze'],
  ['#8a6100', '#e8c05f', 'Gold'],
  ['#118f66', '#5fdcb0', 'Minze'],
  ['#2c6e45', '#7bcb98', 'Grün'],
  ['#2b2b30', '#e9e9ec', 'Graphit'],
];
const SWATCHES: Record<'l' | 'd', Record<ColorRole, string[]>> = {
  l: {
    bg: ['#ffffff', '#f3f4f4', '#eef2f8', '#f0f4ed', '#f3ede3', '#e4e6e8'],
    card: ['#ffffff', '#fffdf8', '#f3f3f3', '#f6f9fd', '#f7faf5', '#fdf5f8'],
    ink: ['#000000', '#15191a', '#101b2b', '#182018', '#272119', '#26141c'],
  },
  d: {
    bg: ['#000000', '#0e1515', '#0b1524', '#0f1812', '#1a1611', '#1a0f15'],
    card: ['#161616', '#1c1c1e', '#192222', '#152238', '#1a261e', '#27211a'],
    ink: ['#ffffff', '#f5f5f7', '#eef3f2', '#ebf1fa', '#f6efe4', '#d8dadb'],
  },
};
const valid = (x: string | null | undefined): string | null =>
  x && /^#[0-9a-f]{6}$/i.test(x) ? x.toLowerCase() : null;
const rgb = (x: string): RGB => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)) as RGB;
const hex = (c: number[]): string =>
  '#' +
  c
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const mix = (a: string, b: string, t: number): string => {
  const B = rgb(b);
  return hex(rgb(a).map((v, i) => v + ((B[i] ?? v) - v) * t));
};
const lum = (x: string): number => {
  const linear = (c: number) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const [r, g, b] = rgb(x).map(linear) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const con = (a: string, b: string): number => {
  const x = lum(a) + 0.05,
    y = lum(b) + 0.05;
  return x > y ? x / y : y / x;
};
/** Moves a colour as far as needed until it has the contrast "min" on all surfaces in "on". */
const fit = (c: string, on: string | string[], min: number): string => {
  const B = Array.isArray(on) ? on : [on],
    first = B[0] ?? c,
    ok = (x: string) => B.every((b) => con(x, b) >= min);
  if (ok(c)) return c;
  const to = con('#000000', first) > con('#ffffff', first) ? '#000000' : '#ffffff';
  for (let t = 0.04; t < 1; t += 0.04) {
    const x = mix(c, to, t);
    if (ok(x)) return x;
  }
  return to;
};
const toHsl = (x: string): RGB => {
  const [r, g, b] = rgb(x).map((v) => v / 255) as RGB,
    M = Math.max(r, g, b),
    m = Math.min(r, g, b),
    l = (M + m) / 2,
    d = M - m;
  let h = 0;
  if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round(h * 60) % 360, d ? Math.round((d / (1 - Math.abs(2 * l - 1))) * 100) : 0, Math.round(l * 100)];
};
const fromHsl = (h: number, sPercent: number, lPercent: number): string => {
  const s = sPercent / 100,
    l = lPercent / 100;
  const a = s * Math.min(l, 1 - l),
    f = (n: number) => {
      const k = (n + h / 30) % 12;
      return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
    };
  return hex([f(0), f(8), f(4)]);
};
const root = document.documentElement,
  mq = matchMedia('(prefers-color-scheme:dark)');
const dark = (d: Design = {}): boolean => d.mode === 'dark' || (d.mode !== 'light' && mq.matches);
const accent = (x: string | null, dk: boolean): string | null => (x && dk && ACCENTS.find((a) => a[0] === x)?.[1]) || x;
const palette = (d: Design = {}, dk = dark(d)): Palette => {
  const t = LIST[d.theme ?? 'minze'] ?? LIST.minze,
    b = dk ? t.d : t.l,
    o = d[dk ? 'dark' : 'light'] || {};
  return {
    bg: valid(o.bg) || b[0],
    card: valid(o.card) || b[1],
    ink: valid(o.ink) || b[2],
    acc: accent(valid(d.acc), dk) || b[3],
  };
};
const tokens = (p: Palette) => {
  const dk = lum(p.card) < 0.2,
    ink = fit(p.ink, p.card, 4.5),
    inkb = fit(p.ink, p.bg, 4.5);
  const fill = mix(p.card, ink, dk ? 0.1 : 0.055),
    fill2 = mix(p.card, ink, dk ? 0.2 : 0.12),
    acc = fit(p.acc, p.card, dk ? 3 : 1.4),
    pill = dk ? mix(p.card, ink, 0.18) : p.card;
  const [hu, sa, li] = toHsl(acc),
    fresh = dk || sa < 12 ? acc : fromHsl(hu, Math.min(sa, 64), Math.max(li, 48)); // in light mode the tinted surface is mixed from a brighter tone
  const tint = (c: string) => {
    let t = dk ? 0.16 : 0.14,
      x = mix(p.card, c, t);
    while (con(x, p.bg) < (dk ? 1.09 : 1.05) && t < 0.36) x = mix(p.card, c, (t += 0.02));
    return x;
  }; // strong enough to stand out from the background
  let soft = tint(fresh);
  if (con(soft, p.bg) < 1.045) soft = tint(acc);
  const fire = fit(dk ? '#ffa24a' : '#ef7d17', p.card, 2.4),
    fires = mix(p.card, fire, dk ? 0.17 : 0.12);
  const nearBlack = '#0b0d0e',
    edge = (c: string, t: number) => (lum(c) < 0.03 ? mix(c, '#ffffff', 0.2) : mix(c, '#000000', t)),
    tab = mix(p.card, ink, dk ? 0.15 : 0.08); // edge: a little darker than the surface, lighter for almost black colours
  const white = con('#ffffff', acc),
    line = mix(p.card, ink, dk ? 0.16 : 0.1);
  return {
    bg: p.bg,
    card: p.card,
    ink,
    inkb,
    mut: fit(mix(ink, p.card, 0.36), [p.card, fill], 4.5),
    mutb: fit(mix(inkb, p.bg, 0.36), p.bg, 4.5),
    softm: fit(mix(ink, soft, 0.32), soft, 4.5),
    line,
    lineb: mix(p.bg, inkb, lum(p.bg) < 0.2 ? 0.16 : 0.1),
    fill,
    fill2,
    rim: fit(mix(p.card, ink, dk ? 0.2 : 0.14), p.card, 1.18),
    rimb: mix(p.bg, inkb, lum(p.bg) < 0.2 ? 0.2 : 0.14),
    off: fit(mix(p.card, ink, 0.3), p.card, dk ? 2.6 : 2.2),
    tab,
    tabt: fit(acc, tab, 4.5),
    pilr: mix(p.card, ink, dk ? 0.34 : 0.14),
    mutc: fit(mix(ink, p.card, 0.36), [p.card, fill], 4.5),
    pill,
    pillt: fit(ink, pill, 4.5),
    track: fill2,
    acc,
    accd: edge(acc, dk ? 0.28 : 0.22),
    acch: mix(acc, '#ffffff', dk ? 0.45 : 0.32),
    onacc: white >= 4 || white > con(nearBlack, acc) ? '#ffffff' : nearBlack,
    accg: fit(acc, [p.card, fill2], 1.8),
    acct: fit(acc, p.card, 4.5),
    acctb: fit(acc, p.bg, 4.5),
    soft,
    softi: fit(ink, soft, 4.5),
    softt: fit(acc, soft, 4.5),
    softtr: dk ? mix(soft, ink, 0.18) : mix(soft, acc, 0.24),
    fire,
    fired: edge(fire, 0.24),
    fireh: mix(fire, '#ffe67a', 0.75),
    firel: mix(p.card, fire, dk ? 0.3 : 0.26),
    firet: fit(fire, [p.card, fires], 4.5),
    fires,
    firei: fit(ink, fires, 4.5),
    firem: fit(mix(ink, fires, 0.32), fires, 4.5),
    onfire: con('#ffffff', fire) >= 3 ? '#ffffff' : nearBlack,
    bad: fit('#cf2f36', p.card, 4.5),
  };
};

let last = '';
let timer: ReturnType<typeof setTimeout> | undefined;
/** Sets all colours of the page. "soft" fades from the old to the new ones. */
const paint = (d: Design = {}, soft = false): void => {
  const p = palette(d);
  const T = tokens(p);
  const s = JSON.stringify(T);
  if (s === last) return;
  if (soft && last) {
    root.classList.add('fade');
    clearTimeout(timer);
    timer = setTimeout(() => root.classList.remove('fade'), 340);
  }
  last = s;
  for (const [k, v] of Object.entries(T)) root.style.setProperty('--' + k, v);
  root.style.colorScheme = lum(p.card) < 0.2 ? 'dark' : 'light';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', p.bg);
  // public/boot.js sets these before the first paint of the next start
  storage.set('tokens', { css: root.style.cssText, bg: p.bg });
};

export const Theme = { LIST, ACCENTS, SWATCHES, valid, con, dark, palette, tokens, paint, toHsl, fromHsl, mq };
