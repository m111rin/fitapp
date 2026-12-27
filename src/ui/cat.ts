import type { CatLook } from '../data/types';
import { prefersCalm } from '../lib/dom';

/* A pixel figure. Every pose is text, every letter a colour. Fur and accessories can be combined freely. */

export type CatMode = 'sitz' | 'froh' | 'schlaf' | 'lauf';
export type PoseName = 'sitz' | 'zu' | 'froh' | 'schlaf' | 'lauf1' | 'lauf2' | 'lauf3';
/** Rows of pixels and where they are placed. */
type Part = [string[], number, number];
/** p: parts, x: shift, cx: centre of the head, top: its upper edge, eyes and neck: places for accessories */
interface Pose {
  p: Part[];
  x: number;
  cx: number;
  top: number;
  eyes?: [number, number, number];
  neck: [number, number, number];
}
type Look = Pick<CatLook, 'f' | 'x'>;

  const P = {
      sitz: '.....kk..........kk/....kaak........kaak/....kapak......kapak/....kappakkkkkkappak/....kaaaaabbbbaaaaak/...kaaaaaaabbaaaaaaak/...kaaaaaaaaaaaaaaaak/...kaaaweaaaaaaweaaak/...kbaaeeaaaaaaeeaabk/...kaaaeeaaaaaaeeaaak/...kbappaacmmcaappabk/...kaaaaackcckcaaaaak/....kaaaacckkccaaaak/.....kkaaaccccaaakk/.......kkkkkkkkkk/......kaaaccccaaak....kk/.....kaaaccccccaaak..kaak/.....kabaccccccabak..kabk/.....kaaaccccccaaak.kaak/.....kabaccccccabakkabk/.....kaaaaccccaaaaaaak/.....kaccaakkaaccakkk/......kkkkkkkkkkkk',
      schlaf:
        '....kk........kk/...kaak......kaak/...kapakkkkkkapak.kkkkkkk/...kaaaabbbbaaaakkaabaabakk/..kaaaaaabbaaaaaakabaabaabak/..kaaaaaaaaaaaaaakabaabaabaak/..kakaakaaaakaakakaaaaaaaaaak/..kbakkaaaaaakkabkaaaaaaaaabk/..kappaaccccaappakaaaaaaaaabk/..kaaaaacmmcaaaaakaaaaaaaabbk/...kaaaaccccaaaakkkkkkkaaabk/....kkkkkkkkkkkkaaaaaaaaabbk/.....kcckaaaaaabbaabbaabbkk/......kkkkkkkkkkkkkkkkkkk',
      kopf: '................kk........kk/...............kaak......kaak/...............kapakkkkkkapak/...............kaaaaabbbbaaak/..............kaaaaaaabbaaaaak/..............kaaaaaaaaaaaaaak/..............kaaaaweaaaaweaak/..............kbaaaeeaaaaeeabk/..............kaaaaeeaaaaeeaak/..............kbaappaacmmcpaak/..............kaaaaaackcckaaak/...............kaaaaacckkcaak/................kkaaaaccaakk/..................kkkkkkkk',
      rumpf:
        '///..kk/.kaak/.kbak/.kaak/..kaak/..kbakkkkkkkkkk/...kaaabaabaabak/....kaabaabaabaa/....kaabaabaabaaa/....kaaaaaaaaaaaaa/....kaaaaaaaaaaaaaak/....kaaccccccccccaak',
      beine1:
        '....kaaakkkkkkkkaaak/...kaak.kbbk..kbbkaak/..kaak..kbbk..kbbk.kaak/..kcck..kbbk..kbbk.kcck/...kk....kk....kk...kk',
      beine2: '....kaaakkkkkkkkaaak/....kaak.......kkaak/....kaak........kaak/....kcck........kcck/.....kk..........kk',
      beine3:
        '....kaaakkkkkkkkaaak/...kbbkkaak..kaakkbbk/..kbbk.kaak..kaak.kbbk/..kbbk.kcck..kcck.kbbk/...kk...kk....kk...kk',
    },
    ZU = { 7: '...kaaaaaaaaaaaaaaaak', 8: '...kbaaaaaaaaaaaaaabk', 9: '...kaakkkkaaaakkkkaak' },
    FROH = {
      7: '...kaaakkaaaaaakkaaak',
      8: '...kbakaakaaaakaakabk',
      9: '...kaaaaaaaaaaaaaaaak',
      10: '...kbppaaccccccaappbk',
      11: '...kaaaaacoooocaaaaak',
      12: '....kaaaacorrocaaaak',
      13: '.....kkaaacoocaaakk..kk',
      14: '.......kkkkkkkkkk...kaak',
      15: '......kaaaccccaaak..kabk',
      16: '.....kaaaccccccaaak.kaak',
      17: '.....kabaccccccabak.kabk',
      18: '.....kaaaccccccaaakkaak',
      19: '.....kabaccccccabakabk',
      20: '.....kaaaaccccaaaaaak',
      21: '.....kaccaakkaaccakk',
    };
  /** Name, outline, fur, stripes, belly and, if not brown, eyes. */
  const FUR: Record<string, string[]> = {
    orange: ['Orange', '#5b3a29', '#f0a04b', '#d67f2c', '#fff3e0'],
    grau: ['Grau', '#3a4150', '#9ba7b8', '#76839a', '#f3f6fa'],
    schwarz: ['Schwarz', '#15161b', '#454955', '#30333d', '#dfe4ec', '#ffd55e'],
    weiss: ['Weiß', '#6d7280', '#fdfdfe', '#dde2ea', '#ffffff'],
    creme: ['Creme', '#5d4633', '#f3dfbf', '#d3ad82', '#fffaf0'],
    braun: ['Braun', '#35221a', '#8d6045', '#6b4531', '#f3e2cf'],
  };
  /** accessories, one per chapter */
  const GEAR: [string, string, number][] = [
    ['glocke', 'Glöckchen', 5],
    ['tuch', 'Halstuch', 10],
    ['band', 'Stirnband', 15],
    ['brille', 'Brille', 20],
    ['muetze', 'Wollmütze', 25],
    ['krone', 'Krone', 30],
  ];
  const W = 34,
    H = 31,
    rows = (s: string) => s.split('/'),
    mix = (s: string, d: Record<number, string>) => rows(s).map((r, i) => d[i] ?? r);
  const walkPose = (legs: string, up: number): Pose => ({
    p: [[rows(P.rumpf), 0, 0], [rows(legs), 0, 15], [rows(P.kopf), 0, up]],
    x: 1, cx: 21.5, top: 2 + up, eyes: [19, 25, 6 + up], neck: [18, 25, 13 + up],
  });
  const POSE: Record<PoseName, Pose> = {
    sitz: { p: [[rows(P.sitz), 0, 0]], x: 5, cx: 11.5, top: 3, eyes: [7, 15, 7], neck: [7, 16, 14] },
    zu: { p: [[mix(P.sitz, ZU), 0, 0]], x: 5, cx: 11.5, top: 3, eyes: [7, 15, 7], neck: [7, 16, 14] },
    froh: { p: [[mix(P.sitz, FROH), 0, 0]], x: 5, cx: 11.5, top: 3, eyes: [7, 15, 7], neck: [7, 16, 14] },
    schlaf: { p: [[rows(P.schlaf), 0, 0]], x: 1, cx: 9.5, top: 2, neck: [4, 15, 11] },
    lauf1: walkPose(P.beine1, 0),
    lauf2: walkPose(P.beine2, 1),
    lauf3: walkPose(P.beine3, 0),
  };
  /** draws a pose pixel by pixel, f(x, y, colour) sets one */
  function each(name: PoseName, look: Look, f: (x: number, y: number, color: string) => void) {
    const o = POSE[name],
      [, k, a, b, c, e = '#2b2320'] = FUR[look.f] || FUR.orange,
      C: Record<string, string> = { k, a, b, c, e, p: '#f49aa0', w: '#ffffff', m: '#dc6a6e', o: '#7a3630', r: '#ef8a86' };
    const h = Math.max(...o.p.map(([R, , y]) => R.length + y)),
      dy = H - h,
      put = (x: number, y: number, q: string) => f(x + o.x, y + dy, q);
    for (const [R, x0, y0] of o.p)
      R.forEach((r, y) => {
        for (let x = 0; x < r.length; x++) if (C[r[x]]) put(x + x0, y + y0, C[r[x]]);
      });
    const box = (x: number, y: number, w: number, n: number, q: string) => {
        for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) put(x + i, y + j, q);
      },
      {
        cx,
        top,
        eyes,
        neck: [n1, n2, ny],
      } = o,
      mid = Math.floor(cx);
    if (look.x === 'glocke') {
      box(n1, ny, n2 - n1 + 1, 1, '#d9485f');
      box(mid, ny + 1, 2, 2, '#ffcf4a');
      put(mid + 1, ny + 2, '#b98516');
    }
    if (look.x === 'tuch') {
      box(n1, ny, n2 - n1 + 1, 1, '#2f63d6');
      for (let i = 1; i < 4; i++) box(mid + 1 - (4 - i), ny + i, (4 - i) * 2, 1, i === 2 ? '#2f63d6' : '#4f82f2');
      put(mid - 1, ny + 1, '#fff');
      put(mid + 2, ny + 1, '#fff');
    }
    if (look.x === 'band') {
      const l = name === 'schlaf' ? 3 : name[0] === 'l' ? 15 : 4,
        w = name === 'schlaf' ? 14 : name[0] === 'l' ? 14 : 16;
      box(l, top + 2, w, 2, '#e8496a');
      box(l, top + 2, w, 1, '#ff7d96');
      box(mid, top + 2, 2, 2, '#fff');
    }
    if (look.x === 'brille' && eyes)
      for (const x of [eyes[0] - 1, eyes[1] - 1]) {
        box(x - 1, eyes[2], 5, 3, '#1d2028');
        put(x, eyes[2], '#7f93b5');
        put(x + 1, eyes[2] + 1, '#46526b');
      }
    if (look.x === 'brille' && eyes) box(eyes[0] + 3, eyes[2], eyes[1] - eyes[0] - 5, 1, '#1d2028');
    if (look.x === 'brille' && !eyes)
      for (const x of [mid - 5, mid + 2]) {
        box(x, 6, 5, 2, '#1d2028');
        put(x + 1, 6, '#7f93b5');
      }
    if (look.x === 'muetze') {
      box(mid, top - 5, 2, 2, '#fff');
      box(mid - 2, top - 3, 6, 1, '#c33f5c');
      box(mid - 3, top - 2, 8, 2, '#e0536f');
      box(mid - 4, top, 10, 2, '#fff');
      for (let i = 0; i < 10; i += 3) put(mid - 4 + i, top + 1, '#d8dee8');
    }
    if (look.x === 'krone') {
      const Y = '#ffcf4a',
        D = '#e0a521';
      [0, 4, 8].forEach((i) => put(mid - 3 + i - (i > 4 ? 1 : 0), top - 4, Y));
      box(mid - 3, top - 3, 2, 1, Y);
      box(mid, top - 3, 2, 1, Y);
      box(mid + 3, top - 3, 2, 1, Y);
      box(mid - 3, top - 2, 8, 2, Y);
      box(mid - 3, top, 8, 1, D);
      put(mid - 1, top - 1, '#e8496a');
      put(mid + 2, top - 1, '#4f82f2');
    }
  }
  function paint(cv: HTMLCanvasElement, name: PoseName, look: Look, s: number, flip = false, lift = 0) {
    const c = cv.getContext('2d');
    if (!c) return;
    if (cv.width !== W * s) {
      cv.width = W * s;
      cv.height = H * s;
    }
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    if (flip) c.setTransform(-1, 0, 0, 1, W * s, 0);
    each(name, look, (x, y, q) => {
      c.fillStyle = q;
      c.fillRect(x * s, (y - lift) * s, s, s);
    });
  }
  /** still picture for dialogs and the selection */
  const still: Record<string, string> = {};
  const img = (name: PoseName, look: Look, s = 6): string => {
    const k = [name, look.f, look.x, s].join();
    if (!still[k]) {
      const cv = document.createElement('canvas');
      paint(cv, name, look, s);
      still[k] = cv.toDataURL();
    }
    return still[k];
  };
  /** the living cat: one canvas that keeps drawing */
  /** Pictures of every mode: pose, duration in ms, height in pixels. */
  const SEQ: Record<CatMode, [PoseName, number, number?][]> = {
    sitz: [
      ['sitz', 2400],
      ['zu', 130],
      ['sitz', 1700],
      ['zu', 110],
      ['sitz', 130],
      ['zu', 110],
    ],
    froh: [
      ['froh', 900],
      ['froh', 110, 1],
      ['froh', 110, 2],
      ['froh', 110, 1],
    ],
    schlaf: [['schlaf', 4000]],
    lauf: [
      ['lauf1', 110],
      ['lauf2', 110, 1],
      ['lauf3', 110],
      ['lauf2', 110, 1],
    ],
  };
  let canvas: HTMLCanvasElement | null = null;
  let mode: CatMode | null = null;
  let frame = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let left = false;
  let look: Look = { f: 'orange', x: '' };
  let zoom = 3;
  const show = (): void => {
    clearTimeout(timer);
    if (!canvas?.isConnected || !mode) return;
    const L = SEQ[mode];
    const [n, ms, up = 0] = L[frame % L.length];
    paint(canvas, n, look, Math.max(1, Math.round(zoom * (devicePixelRatio || 1))), left, prefersCalm() ? 0 : up);
    if (!prefersCalm() && !document.hidden)
      timer = setTimeout(() => {
        frame++;
        show();
      }, ms);
  };
  /** Changes what the cat does. */
  const be = (m: CatMode, l: Look = look, toLeft = left): void => {
    const same = m === mode && l.f === look.f && l.x === look.x && toLeft === left;
    mode = m;
    look = l;
    left = toLeft;
    if (!same) {
      frame = 0;
      show();
    }
  };
  /** Puts the cat into a place of the page. */
  const mount = (slot: HTMLElement, z = 3): void => {
    zoom = z;
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
    }
    if (canvas.parentNode !== slot) {
      slot.append(canvas);
      show();
    }
  };

export const Cat = { W, H, FUR, GEAR, img, be, mount, wake: show };
