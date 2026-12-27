import { hasAllData, saveEntry, store } from '../../data/store';
import { currentLevel, dayGoal, type Level, pointsNeeded, pointsState, settlePastDays } from '../../domain/points';
import { dayStreak } from '../../domain/streak';
import { justDone } from '../../domain/todos';
import { addDays, isoDate } from '../../lib/dates';
import { byId, prefersCalm } from '../../lib/dom';
import { countLabel } from '../../lib/format';
import { Cat, type CatMode } from '../../ui/cat';
import { catLook } from '../../ui/components';
import { isDialogOpen, showDialog } from '../../ui/dialog';
import { render } from '../../ui/render';
import { ui } from '../../ui/state';
import { showToast } from '../../ui/toast';
import { bezierPoint, catPosition, isCatAsleep, type Layout, layoutChapter } from './trail';

interface Walk {
  g: Layout;
  n: number;
  /** from, to and current position */
  a: number;
  b: number;
  p: number;
  /** on the way to a new level */
  up: boolean;
  ms: number;
  t0?: number;
  x?: number;
}
interface LastSeen {
  total: number;
  n: number;
  p: number;
  lit: boolean;
  /** still has to walk, although no points were added */
  wait?: boolean;
}
/** The cat stands where it was last seen and starts walking when points are added. On a new level it first
   finishes the old stretch, then the level dialog appears, then it goes on from the new station. */
export const catWalk = {
  lastSeen: null as LastSeen | null,
  walking: null as Walk | null,
  petTimer: undefined as ReturnType<typeof setTimeout> | undefined,
  celebrateTimer: undefined as ReturnType<typeof setTimeout> | undefined,
};

export const shownLevel = (): Level => {
  const l = currentLevel(),
    n = catWalk.lastSeen?.n;
  return n != null && n < l.n && !prefersCalm() ? { n, have: pointsNeeded(n), need: pointsNeeded(n) } : l;
};

export const catMood = (): CatMode => (isCatAsleep() ? 'schlaf' : pointsState().today >= dayGoal() ? 'froh' : 'sitz');

export const placeCat = (g: Layout, p: number, slot: HTMLElement) => {
  const t = catPosition(p),
    [x, y] = bezierPoint(g.c, t);
  slot.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  slot.parentElement?.querySelectorAll<SVGElement>('[data-t]').forEach((q) => {
    const a = Number(q.dataset.t);
    q.style.opacity = (q.nodeName === 'circle' ? a < t : a > t) ? '0' : '';
  });
  return x;
};

/** Scrolls just far enough to show the next station. If there is no room, the cat is centred. */
export const scrollToCat = (how?: 'jump' | 'tap') => {
  const box = (q: string) => document.querySelector(q)?.getBoundingClientRect(),
    c = box('.cat-slot');
  if (!c) return;
  const top = 74,
    bottom = innerHeight - 104,
    a = box('.stop.now')?.top ?? c.top,
    b = box('.stop.next')?.bottom ?? c.bottom;
  if (!how && c.top > top + 30 && c.bottom < bottom - 20) return;
  scrollBy({
    top: Math.max(-scrollY, b - a <= bottom - top ? b - bottom + 10 : c.top + c.height / 2 - (top + bottom) / 2),
    behavior: how === 'jump' || prefersCalm() ? 'auto' : 'smooth',
  });
};

function walkFrame(ts: number): void {
  const r = catWalk.walking,
    slot = document.querySelector<HTMLElement>('.cat-slot');
  if (!r) return;
  if (!slot) {
    catWalk.walking = null;
    return;
  }
  r.t0 ??= ts;
  const k = Math.min(1, (ts - r.t0) / r.ms),
    e = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
  r.p = r.a + (r.b - r.a) * e;
  const x = placeCat(r.g, r.p, slot);
  if (r.x != null && Math.abs(x - r.x) > 0.12) Cat.be('lauf', catLook(), x < r.x);
  r.x = x;
  if (k < 1) {
    requestAnimationFrame(walkFrame);
    return;
  }
  catWalk.walking = null;
  slot.parentElement?.classList.remove('walking');
  if (!r.up) return Cat.be(catMood(), catLook(), false);
  catWalk.lastSeen = { total: pointsState().total, n: currentLevel().n, p: 0, lit: dayStreak().lit, wait: true };
  clearTimeout(catWalk.celebrateTimer);
  celebrate();
  render();
  document.querySelector('.world .trail')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 420 });
  scrollToCat('jump');
}

export function poseCat(entering: boolean) {
  const slot = document.querySelector<HTMLElement>('.cat-slot');
  const trail = slot?.parentElement;
  if (!slot || !trail) return;
  const q = pointsState(),
    l = shownLevel(),
    n = currentLevel().n,
    up = l.n < n,
    g = layoutChapter(l),
    to = l.have / l.need,
    was = catWalk.lastSeen,
    seen = store.one.xp?.seen,
    now: LastSeen = { total: q.total, n: l.n, p: to, lit: dayStreak().lit };
  Cat.mount(slot);
  if (catWalk.walking && catWalk.walking.n === l.n && catWalk.walking.b === to) {
    trail.classList.add('walking');
    return;
  }
  const from = was?.n === l.n ? (catWalk.walking?.n === l.n ? catWalk.walking.p : was.p) : 0,
    stand = (p: number) => {
      placeCat(g, p, slot);
      if (!catWalk.petTimer) Cat.be(catMood(), catLook(), false);
    };
  if (!was || prefersCalm() || (!up && (to <= from || (q.total <= was.total && !was.wait && !catWalk.walking)))) {
    catWalk.walking = null;
    stand(to);
    catWalk.lastSeen = hasAllData() ? now : null;
  } else if (isDialogOpen() || (!up && seen != null && n > seen))
    // it waits behind a dialog, and before the dialog for a new level
    stand(from);
  else {
    placeCat(g, from, slot);
    trail.classList.add('walking');
    Cat.be('lauf', catLook(), false);
    if (!entering) scrollToCat();
    const run = !catWalk.walking;
    catWalk.walking = { g, n: l.n, a: from, b: to, p: from, up, ms: 750 + Math.min(1650, (to - from) * 3400) };
    if (run) requestAnimationFrame(walkFrame);
    if (q.total > was.total) {
      const f = document.createElement('span');
      f.className = 'fly num';
      f.textContent = '+' + (q.total - was.total);
      slot.append(f);
      setTimeout(() => f.remove(), 1500);
    }
    const hop = (e: Element | null, z: number) =>
      e?.animate([{ transform: 'scale(1)' }, { transform: `scale(${z})`, offset: 0.35 }, { transform: 'scale(1)' }], {
        duration: 640,
        easing: 'ease-out',
      });
    hop(document.querySelector('.goalpill'), 1.08);
    if (now.lit && !was.lit) hop(document.querySelector('.flame'), 1.22);
    catWalk.lastSeen = up ? { ...was, total: q.total } : now;
  }
  if (entering) scrollToCat('jump');
}

/** After every redraw: checks once things have settled. */
export function scheduleCelebration(): void {
  clearTimeout(catWalk.celebrateTimer);
  catWalk.celebrateTimer = setTimeout(celebrate, 650);
}

/** Celebrates the goal of the day and a new level: shortly after the action, never during a workout. */
export function celebrate() {
  if (catWalk.walking) {
    // let it arrive first
    catWalk.celebrateTimer = setTimeout(celebrate, 250);
    return;
  }
  if (ui.tab === 'workout' || !hasAllData()) return;
  settlePastDays();
  const x = store.one.xp || {},
    t = isoDate(),
    n = currentLevel().n;
  if (x.seen == null) saveEntry('one', 'xp', { seen: n }, 'merge');
  if (isDialogOpen() || justDone.size) return;
  if (pointsState().today >= dayGoal() && x.day !== t) {
    saveEntry('one', 'xp', { day: t }, 'merge');
    byId('toast').hidden = true;
    return showDialog({ type: 'day' });
  }
  if (x.seen == null || n <= x.seen) {
    const y = addDays(t, -1);
    if (dayStreak().D[y] === 'paused' && x.told !== y) {
      saveEntry('one', 'xp', { told: y }, 'merge');
      showToast(`Dein Pausentag hat die Serie gerettet: ${countLabel(dayStreak().n, 'Tag', 'Tage')}`);
    }
    return;
  }
  const was = x.seen,
    m = n - (n % 5) > was ? n - (n % 5) : 0,
    G = Cat.GEAR.filter((q) => q[2] > was && q[2] <= n).at(-1);
  saveEntry('one', 'xp', { seen: n, lv: { [n]: t } }, 'merge');
  if (G) saveEntry('one', 'settings', { cat: { x: G[0] } }, 'merge');
  byId('toast').hidden = true;
  showDialog({ type: 'up', n, was, m, t: '', g: G?.[1] });
}
