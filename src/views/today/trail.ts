import { activeWorkout, store } from '../../data/store';
import {
  chapterName,
  chapterOf,
  dayGoal,
  type Level,
  nextMilestone,
  pointsNeeded,
  pointsState,
  rewardAt,
} from '../../domain/points';
import { dayStreak } from '../../domain/streak';
import { isoDate } from '../../lib/dates';
import { formatNumber } from '../../lib/format';
import { esc } from '../../lib/html';
import { Cat } from '../../ui/cat';
import { actionAttr, button, catImage, catLook, type Point, progressRing } from '../../ui/components';
import { iconSvg } from '../../ui/icons';
import { nextSteps, todaySteps } from './steps';

export interface Station {
  n: number;
  x: number;
  y: number;
}
export type Curve = [Point, Point, Point, Point];
/** N: stations, A and B: the ones before and after the cat, s: its side, m: level at the end, h: height, c: its way */
export interface Layout {
  N: Station[];
  A: Station;
  B: Station;
  s: number;
  m: number;
  h: number;
  c: Curve;
}
const SCENE_HEIGHT = 322;

const STATION_GAP = 112;

/** Positions of the stations. The cat walks on one side, its speech bubble has room on the other. */
export function layoutChapter(l: Level): Layout {
  const m = nextMilestone(l.n),
    s = l.n % 2 ? -1 : 1,
    N: Station[] = [],
    back = [96, 2, -76, -34, 50],
    fwd = [82, -14, -84, -42, 40];
  let y = 52;
  for (let n = Math.max(1, m - 5); n <= m; n++) {
    const d = n - l.n;
    N.push({ n, x: Math.round(s * (d < 1 ? back[-d] : fwd[d - 1])), y });
    y += n === l.n ? SCENE_HEIGHT : STATION_GAP;
  }
  const i = N.findIndex((q) => q.n === l.n),
    A = N[i],
    B = N[i + 1];
  return {
    N,
    A,
    B,
    s,
    m,
    h: N[N.length - 1].y + 62,
    c: [
      [A.x, A.y],
      [A.x - s * 50, A.y + SCENE_HEIGHT * 0.36],
      [B.x + s * 30, B.y - SCENE_HEIGHT * 0.36],
      [B.x, B.y],
    ],
  };
}

export const straightCurve = (a: Station, b: Station): Curve => [
  [a.x, a.y],
  [a.x, (a.y + b.y) / 2],
  [b.x, (a.y + b.y) / 2],
  [b.x, b.y],
];

/** point and direction on a curve */
export const bezierPoint = ([a, b, c, d]: Curve, t: number): [number, number, number] => {
  const u = 1 - t,
    f = (i: 0 | 1) => u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i],
    g = (i: 0 | 1) => 3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  return [f(0), f(1), Math.atan2(g(1), g(0))];
};

/** where the paws are: 0 right below the last station, 1 at the next one */
export const catPosition = (p: number) =>
  (120 + (SCENE_HEIGHT - 120 - 48) * Math.min(1, Math.max(0, p))) / SCENE_HEIGHT;

export const PAW_PATH =
  'M-4.2 2.2a4.2 3.4 0 1 0 8.4 0a4.2 3.4 0 1 0-8.4 0M-5.9-2.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0M-3.3-4.9a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M-.3-4.9a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M2.5-2.6a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0-3.4 0';

/** Paw prints where the cat has been, dots where it still has to go. */
export function trailMarks(c: Curve, kind: 'done' | 'cur' | 'todo', cur = 0, r1 = 40, r2 = 40) {
  const len = Math.hypot(c[3][0] - c[0][0], c[3][1] - c[0][1]) * 1.05,
    o: string[] = [],
    own = (t: number, on: boolean) => (kind === 'cur' ? ` data-t="${t.toFixed(3)}"${on ? '' : ' style="opacity:0"'}` : '');
  const paw = (t: number, i: number) => {
    const [x, y, r] = bezierPoint(c, t),
      k = i % 2 ? 6.5 : -6.5;
    return `<path class="paw" d="${PAW_PATH}"${own(t, t <= cur)} transform="translate(${(x - Math.sin(r) * k).toFixed(1)} ${(y + Math.cos(r) * k).toFixed(1)}) rotate(${(r * 57.3 + 90).toFixed(0)}) scale(1.1)"/>`;
  };
  const dot = (t: number) => {
    const [x, y] = bezierPoint(c, t);
    return `<circle class="peb" r="4.5" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}"${own(t, t >= cur)}/>`;
  };
  const from = (r1 + 14) / len,
    to = 1 - (r2 + 14) / len,
    row = (gap: number, f: (t: number, i: number) => string) => {
      const n = Math.max(1, Math.round(((to - from) * len) / gap));
      for (let i = 0; i <= n; i++) o.push(f(from + ((to - from) * i) / n, i));
    };
  if (kind !== 'todo') row(17, paw);
  if (kind !== 'done') row(20, dot);
  return o.join('');
}

export const stationStyle = (x: number, y: number, w = 0) => ` style="--x:${x}px;--y:${y}px;--w:${w}px"`;

export const pointsToLevel = (l: Level, n: number) => {
  let q = l.need - l.have;
  for (let j = l.n + 1; j < n; j++) q += pointsNeeded(j);
  return q;
};

export const lockedStation = (l: Level, { n, x, y }: Station) => {
  const q = formatNumber(pointsToLevel(l, n), 0);
  return `<button type="button" class="stop locked num"${actionAttr('hint', `Noch ${q} Punkte bis Level ${n}`)}${stationStyle(x, y)} aria-label="Level ${n}, noch ${q} Punkte">${n}</button>`;
};

export const giftStation = (m: number, x: number, y: number) =>
  `<button type="button" class="stop gift-stop"${actionAttr('rew', m)}${stationStyle(x, y)} aria-label="Belohnung bei Level ${m}: ${rewardAt(m).t ? esc(rewardAt(m).t) : 'noch nichts ausgesucht'}">${iconSvg('gift', 32)}</button>`;

export const stationSign = (x: number, y: number, w: number, a: string, b: string) =>
  `<p class="sign${x > 0 ? ' left' : ''}"${stationStyle(x, y, w)}><b>${a}</b>${b}</p>`;

export const rewardLabel = (m: number) => (rewardAt(m).t ? esc(rewardAt(m).t) : 'Belohnung aussuchen');

export const isCatAsleep = () => {
  const u = new Date().getHours();
  return (
    (!!catLook().n || !!store.one.xp?.hi) &&
    pointsState().today >= dayGoal() &&
    !!store.one.xp?.box?.[isoDate()] &&
    (!nextSteps().length || u > 21 || u < 5)
  );
};

export function catSpeech(): [string, string, string] {
  const X = store.one.xp || {},
    P = pointsState(),
    hit = P.today >= dayGoal(),
    u = new Date().getHours(),
    s = nextSteps()[0],
    n = catLook().n,
    plus = (q: number | undefined) => (q ? ` <span class="num">+${q}</span>` : '');
  const a = activeWorkout();
  if (!a || (!n && !X.hi && a.kind !== 'run' && Date.now() - (a.last || a.start) > 9e5)) {
    // a running workout comes first, only an abandoned one waits for the name
    if (!n && !X.hi)
      return [
        'Miau!',
        'Ich laufe ab jetzt mit dir mit. Wie soll ich heißen?',
        button('Namen geben', 'cat', { kind: 'primary' }),
      ];
    if (hit && !X.box?.[isoDate()])
      return [
        'Tagesziel geschafft',
        'In deiner Truhe klappert etwas.',
        button('Truhe öffnen', 'box', { kind: 'primary', icon: 'chest' }),
      ];
    if (isCatAsleep()) return ['Zzz …', `${n ? esc(n) : 'Deine Katze'} schläft schon. Bis morgen!`, ''];
    if (!s)
      return [
        'Nichts mehr offen',
        'Nimm dir noch etwas vor, dann schaffst du dein Tagesziel.',
        button('To-do', 'tnew', { kind: 'primary', icon: 'plus' }),
      ];
  }
  return [
    s.k === 'act'
      ? 'Du bist dran'
      : hit
        ? 'Bonusrunde'
        : u > 18 && dayStreak().n
          ? 'Rette deine Serie'
          : u > 3 && u < 11 && !P.today
            ? 'Guten Morgen'
            : 'Als Nächstes',
    s.x ? esc(s.x.t) : (s.t ?? ''),
    s.x
      ? button('Geschafft' + plus(s.p), 'sayok', { v: s.x.id, kind: 'primary' })
      : button((s.go || 'Los') + plus(s.p), s.a ?? '', { v: s.v, kind: 'primary' }),
  ];
}

/** The current chapter: finished stations, the cat on its way to the next one, the reward at the end. */
export function chapterView(l: Level) {
  const g = layoutChapter(l),
    { A, B, m, s } = g,
    p = l.have / l.need,
    k = bezierPoint(g.c, catPosition(p)),
    c = chapterOf(l.n),
    mid = k[1] - 36,
    y = Math.max(A.y + 58, Math.min(mid, B.y - 176)),
    [a, b, go] = catSpeech(),
    left = l.need - l.have,
    todo = left ? `Noch ${formatNumber(left, 0)} Punkte` : 'Geschafft',
    upTo = (n: number) => (left ? 'bis Level ' : 'Level ') + n,
    side = s < 0 ? 'r' : 'l',
    more = todaySteps().filter((q) => !q.on).length;
  const road = g.N.slice(0, -1)
    .map((q, i) => {
      const z = g.N[i + 1];
      return q.n < l.n
        ? trailMarks(straightCurve(q, z), 'done', 0, 33, z.n === l.n ? 49 : 33)
        : q.n === l.n
          ? trailMarks(g.c, 'cur', catPosition(p), 49, 46)
          : trailMarks(straightCurve(q, z), 'todo', 0, q.n === l.n + 1 ? 46 : 33, z.n === m ? 39 : 33);
    })
    .join('');
  return `<section class="world" aria-label="Kapitel ${c + 1}, ${chapterName(c)}"><button type="button" class="world-head"${actionAttr('go', 'level')}><span class="grow"><span class="kap">Kapitel ${c + 1}</span><b>${chapterName(c)}</b></span><span class="lv num">Level ${l.n}${iconSvg('right', 17)}</span></button>
  <div class="trail" style="--h:${g.h}px"><button type="button" class="cat-slot" data-own${actionAttr('pet')} aria-label="Katze streicheln"></button><svg class="road" aria-hidden="true"><svg x="50%" overflow="visible">${road}</svg></svg>
    ${g.N.map((q) => (q.n <= l.n && q.n % 5 === 0 ? `<button type="button" class="stop ${q.n < l.n ? 'done' : 'now num'}"${actionAttr('rew', q.n)}${stationStyle(q.x, q.y)} aria-label="${q.n < l.n ? 'Geschafft' : 'Du bist hier'}: Level ${q.n}. Belohnung: ${rewardAt(q.n).t ? esc(rewardAt(q.n).t) : 'noch nichts ausgesucht'}">${q.n < l.n ? iconSvg('gift', 27) : q.n}</button>` : q.n <= l.n ? `<span class="stop ${q.n < l.n ? 'done' : 'now'} num"${stationStyle(q.x, q.y)}><span class="sr">${q.n < l.n ? 'Geschafft' : 'Du bist hier'}: Level </span>${q.n}</span>` : q.n === l.n + 1 ? `<button type="button" class="stop next${q.n === m ? ' warm' : ''}"${q.n === m ? actionAttr('rew', m) : actionAttr('go', 'level')}${stationStyle(q.x, q.y)} aria-label="Nächstes Ziel: Level ${q.n}, ${todo}${q.n === m ? '. Belohnung: ' + rewardLabel(m) : ''}">${progressRing(p, q.n === m ? iconSvg('gift', 32) : `<b class="num">${q.n}</b>`, 't')}</button>` + stationSign(q.x, q.y, 58, q.n === m ? rewardLabel(m) : todo, q.n === m ? todo : upTo(q.n)) : q.n === m ? giftStation(m, q.x, q.y) + stationSign(q.x, q.y, 52, rewardLabel(m), `bei Level ${m}`) : lockedStation(l, q))).join('')}
    <div class="say ${side}" style="--y:${y.toFixed(0)}px"><p class="hey">${a}</p><p class="what">${b}</p>${go}${button(more ? `Alle Schritte <span class="num">(${more})</span>` : 'Alle Schritte', 'steps', { kind: 'plain' })}</div><i class="beak ${side}" style="--y:${mid.toFixed(0)}px"></i></div></section>`;
}

/** The next chapter, still locked. */
export function nextChapterView(l: Level) {
  const a = nextMilestone(l.n),
    m = a + 5,
    c = chapterOf(a),
    N = [a, a + 1, a + 2, a + 3, a + 4, m].map((n, i) => ({ n, x: [70, -6, -78, -40, 44, 84][i], y: 44 + i * 104 })),
    G = Cat.GEAR.find((q) => q[2] === a),
    e = N[5];
  return `<section class="world far" aria-label="Kapitel ${c + 1}, ${chapterName(c)}, noch verschlossen"><div class="world-head"><span class="grow"><span class="kap">Kapitel ${c + 1}</span><b>${chapterName(c)}</b></span><span class="lv num">${iconSvg('lock', 16)}ab Level ${a}</span></div>
  ${G ? `<div class="gear">${catImage('sitz', 2, { ...catLook(), x: G[0] })}<p class="grow"><span class="kap">Neu für ${catLook().n ? esc(catLook().n) : 'deine Katze'}</span><b>${G[1]}</b></p></div>` : ''}
  <div class="trail" style="--h:${e.y + 58}px"><svg class="road" aria-hidden="true"><svg x="50%" overflow="visible">${N.slice(
    0,
    -1,
  )
    .map((q, i) => trailMarks(straightCurve(q, N[i + 1]), 'todo', 0, 33, i === 4 ? 39 : 33))
    .join('')}</svg></svg>${N.slice(0, -1)
    .map((q) => lockedStation(l, q))
    .join(
      '',
    )}${giftStation(m, e.x, e.y)}${stationSign(e.x, e.y, 52, rewardLabel(m), `bei Level ${m}`)}</div></section>`;
}
