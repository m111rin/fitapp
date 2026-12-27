import {
  activeWorkout,
  clearPendingActive,
  flushPendingActive,
  removeEntry,
  requireWorkout,
  saveActive,
  saveActiveSoon,
  saveEntry,
  store,
} from '../data/store';
import type { ActiveWorkout } from '../data/types';
import { newExercise } from '../domain/plans';
import { newRecords } from '../domain/records';
import { runSeconds } from '../domain/runs';
import { doneSets, endOfWorkout, firstOpenSet, liveExercise, minutesOf, volumeOf } from '../domain/sessions';
import { isoDate } from '../lib/dates';
import { blurInput, byId, findById, inputById, prefersCalm } from '../lib/dom';
import { nameKey, parseNumber, repRange, withComma } from '../lib/format';
import { clone } from '../lib/util';
import { showDialog } from '../ui/dialog';
import { isMainTab, render, tick } from '../ui/render';
import { draftOf, type Input, ui, type WeightStep } from '../ui/state';
import { keepAwake, renderDock, setRest, unlockSound } from '../ui/timer';
import { showToast } from '../ui/toast';
import { closeForNavigation } from './navigation';

/** The open set. Only called by controls that belong to it. */
export const currentSet = (a: ActiveWorkout) => {
  const [i, j] = openSet();
  return a.ex[i].sets[j];
};
const openSet = (): [number, number] => {
  if (!ui.cur) throw new Error('No open set');
  return ui.cur;
};

export const scrollToCurrentSet = (jump = false) => {
  const c = findById('cur');
  if (!c) return;
  const r = c.getBoundingClientRect(),
    t = 84,
    b = innerHeight - 120;
  if (jump || r.top < t || r.bottom > b)
    scrollBy({ top: r.top - Math.max(t, (t + b - r.height) / 2), behavior: jump || prefersCalm() ? 'auto' : 'smooth' });
};

export const bump = (v: Input, dir: number, step: number, min = 0) =>
  Math.max(min, Math.round(((parseNumber(v) ?? 0) + dir * step) * 100) / 100);

export function resumeWorkout() {
  closeForNavigation();
  if (isMainTab(ui.tab)) ui.back = ui.tab;
  ui.tab = 'workout';
  ui.cur = null;
  render();
  scrollToCurrentSet(true);
  void keepAwake();
}

export function leaveWorkout() {
  ui.tab = ui.back || 'heute';
  render();
}

export function startWorkout(v: string) {
  unlockSound();
  closeForNavigation();
  if (activeWorkout()) return resumeWorkout();
  const p = store.plans[v];
  saveEntry('one', 'active', {
    name: p ? p.name : 'Freies Training',
    plan: p ? v : null,
    start: Date.now(),
    date: isoDate(),
    ex: p ? p.ex.map(liveExercise) : [],
    rest: null,
  });
  ui.back = isMainTab(ui.tab) ? ui.tab : 'training';
  ui.tab = 'workout';
  ui.cur = null;
  render();
  void keepAwake();
  if (!p) addLiveExercise();
}

export function selectSet(v: string) {
  const [i, j] = v.split(',').map(Number);
  ui.cur = [i, j];
  render();
  scrollToCurrentSet();
}

export function stepReps(v: string) {
  const a = clone(requireWorkout()),
    s = currentSet(a);
  s.r = bump(s.r, +v, 1);
  saveActiveSoon(a);
  inputById('i-s-r').value = String(s.r);
}

export function stepWeight(v: string) {
  const a = clone(requireWorkout()),
    s = currentSet(a);
  s.w = bump(s.w, +v, a.ex[openSet()[0]].step || 2.5);
  saveActiveSoon(a);
  inputById('i-s-w').value = withComma(s.w);
}

export function completeSet() {
  unlockSound();
  const a = clone(requireWorkout()),
    [i, j] = openSet(),
    s = a.ex[i].sets[j],
    was = s.done;
  s.r = Math.round(parseNumber(inputById('i-s-r').value, 999) || 0);
  s.w = parseNumber(inputById('i-s-w').value, 999);
  if (!s.r) return showToast('Trag mindestens eine Wiederholung ein.');
  if (s.w == null) {
    inputById('i-s-w').focus();
    return showToast('Trag das Gewicht ein. Ohne Zusatzgewicht: 0');
  }
  s.done = true;
  a.last = Date.now();
  byId('toast').hidden = true;
  if (!was) {
    ui.freshSet = i + '-' + j;
    setTimeout(() => (ui.freshSet = null), 600);
    a.ex[i].sets.forEach((x, q) => {
      if (q > j && !x.done && (x.w == null || x.w === x.pw || x.pw == null)) x.w = s.w;
    });
  }
  ui.cur = firstOpenSet(a, i);
  if (!was) {
    if (ui.cur) setRest(a, a.ex[i].rest);
    else a.rest = null;
  }
  saveActive(a);
  blurInput();
  render();
  if (ui.cur) scrollToCurrentSet();
  else if (!was) finishWorkout();
}

export function reopenSet() {
  const a = clone(requireWorkout());
  currentSet(a).done = false;
  saveActive(a);
  render();
}

export function addSet(v: string) {
  const a = clone(requireWorkout()),
    q = a.ex[+v].sets,
    l = q.at(-1);
  q.push({ pr: null, pw: null, r: l?.r || 10, w: l?.w ?? null, done: false });
  ui.cur = [+v, q.length - 1];
  saveActive(a);
  render();
  scrollToCurrentSet();
}

export function adjustRest(v: string) {
  const a = clone(requireWorkout()),
    r = a.rest,
    n = Date.now();
  if (!r) return;
  if (n >= r.end) {
    if (+v < 0) return;
    r.start = n;
    r.end = n + 15e3;
  } else r.end = Math.max(n, r.end + Number(v) * 1e3);
  saveActive(a);
  tick();
}

export function stopRest() {
  const a = clone(requireWorkout());
  a.rest = null;
  saveActive(a);
  renderDock();
}

export function startRest(v: string) {
  unlockSound();
  const a = clone(requireWorkout());
  setRest(a, +v);
  saveActive(a);
  renderDock();
  tick();
}

export function addLiveExercise() {
  showDialog({ type: 'wex', xi: null, x: newExercise() });
}

export function editLiveExercise(v: string) {
  const e = requireWorkout().ex[+v],
    o = e.sets.find((s) => !s.done) || e.sets.at(-1);
  const reps = o?.pr || o?.r || 10,
    to = o?.pm || '';
  showDialog({
    type: 'wex',
    xi: +v,
    was: repRange(reps, to),
    x: { name: e.name, sets: e.sets.length, reps, to, weight: o?.w ?? null, rest: e.rest, step: e.step },
  });
}

export function removeLiveExercise() {
  const a = clone(requireWorkout()),
    b = clone(a);
  const { xi } = draftOf('wex');
  if (xi == null) return;
  a.ex.splice(xi, 1);
  ui.cur = null;
  saveActive(a);
  showDialog(null);
  render();
  showToast('Übung entfernt', () => {
    if (activeWorkout()) saveActive(b);
  });
}

export function finishWorkout() {
  flushPendingActive();
  const a = requireWorkout(),
    p = a.plan ? store.plans[a.plan] : undefined,
    up: WeightStep[] = [];
  if (a.kind === 'run') {
    const t = runSeconds(a);
    return showDialog({
      type: 'run',
      live: true,
      stop: Date.now(),
      date: a.date,
      km: '',
      min: Math.floor(t / 60),
      sek: t % 60,
    });
  }
  if (p)
    a.ex.forEach((e) => {
      const q = p.ex.find((x) => nameKey(x.name) === nameKey(e.name)),
        d = e.sets.filter((s) => s.done);
      if (!q || !d.length || d.length < e.sets.length) return;
      const m = Math.min(...d.map((s) => s.w || 0));
      if (q.to && m > 0 && m >= (q.weight || 0) && d.every((s) => s.r >= (q.to ?? 0))) {
        up.push({ name: q.name, from: q.weight, to: bump(m, 1, q.step || 2.5), top: q.to });
        return;
      }
      if (m > (q.weight ?? -1) && (m > 0 || q.weight == null) && d.every((s) => s.r >= q.reps || q.weight == null))
        up.push({ name: q.name, from: q.weight, to: m });
    });
  showDialog({
    type: 'finish',
    dn: doneSets(a).length,
    tot: a.ex.reduce((x, e) => x + e.sets.length, 0),
    vol: volumeOf(a),
    min: minutesOf({ start: a.start, end: endOfWorkout(a) }),
    rec: newRecords(a),
    up,
    take: true,
  });
}

export function discardWorkout() {
  const b = clone(requireWorkout());
  clearPendingActive();
  removeEntry('one', 'active');
  ui.tab = 'training';
  showDialog(null);
  render();
  showToast(b.kind === 'run' ? 'Lauf verworfen' : 'Training verworfen', () => {
    saveEntry('one', 'active', b);
    ui.tab = 'workout';
  });
}

export function startRun() {
  closeForNavigation();
  if (activeWorkout()) return resumeWorkout();
  saveEntry('one', 'active', {
    kind: 'run',
    name: 'Laufen',
    plan: null,
    start: Date.now(),
    date: isoDate(),
    ex: [],
    sec: 0,
    from: Date.now(),
  });
  ui.back = isMainTab(ui.tab) ? ui.tab : 'training';
  ui.tab = 'workout';
  render();
}

export function toggleRunPause() {
  const a = clone(requireWorkout());
  if (a.from) {
    a.sec = (a.sec ?? 0) + (Date.now() - a.from) / 1e3;
    a.from = null;
  } else a.from = Date.now();
  saveActive(a);
  render();
}

export function addRun() {
  showDialog({ type: 'run', km: '', min: '', sek: '', date: isoDate() });
}
