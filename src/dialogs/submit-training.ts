import { scrollToCurrentSet } from '../actions/workout';
import { activeWorkout, clearPendingActive, removeEntry, requireWorkout, saveActive, saveEntry, store } from '../data/store';
import { cleanExercise, joinTurns, trainingName, trainingTurns } from '../domain/plans';
import { gainLabel } from '../domain/points';
import { draftKm, draftSeconds, draftTimes } from '../domain/runs';
import { endOfWorkout, firstOpenSet, liveExercise, minutesOf } from '../domain/sessions';
import { isoDate } from '../lib/dates';
import { formatNumber, parseNumber, repRange } from '../lib/format';
import { clone, newId } from '../lib/util';
import { showDialog, showError } from '../ui/dialog';
import { render } from '../ui/render';
import { type DraftOf, ui } from '../ui/state';
import { showToast } from '../ui/toast';

export function submitPlan(d: DraftOf<'plan'>) {
  if (d.x) {
    const x = cleanExercise(d.x);
    if (!x) return;
    if (d.xi == null) d.ex.push(x);
    else d.ex[d.xi] = x;
    d.x = null;
    return showDialog(d);
  }
  const n = d.name.trim();
  if (!n) return showError('Gib dem Plan einen Namen.');
  if (!d.ex.length) return showError('Füge mindestens eine Übung hinzu.');
  const i = d.id || newId();
  saveEntry('plans', i, { name: n, ex: d.ex, order: d.order || Date.now() });
  if (!d.id) joinTurns([i]);
  showDialog(null);
  render();
  showToast('Plan gespeichert');
}

export function submitOrder(d: DraftOf<'order'>) {
  if (!d.l.length) return showError('Nimm mindestens ein Training in die Liste.');
  saveEntry(
    'one',
    'settings',
    {
      rota: {
        l: d.l.map((x) => x.id).join(),
        d: d.l.map((x) => +x.d).join(''),
        // a running workout still counts
        t: activeWorkout()?.start || Date.now(),
      },
    },
    'merge',
  );
  showDialog(null);
  render();
  showToast(`Reihenfolge gespeichert. Als Nächstes: ${trainingName(trainingTurns().up[0])}`);
}

export function submitLiveExercise(d: DraftOf<'wex'>) {
  const x = cleanExercise(d.x);
  if (!x) return;
  const a = clone(requireWorkout());
  if (d.xi == null) {
    a.ex.push(liveExercise(x));
    ui.cur = ui.cur || [a.ex.length - 1, 0];
  } else {
    const e = a.ex[d.xi],
      dn = e.sets.filter((s) => s.done),
      op = e.sets.filter((s) => !s.done);
    e.name = x.name;
    e.rest = x.rest;
    e.step = x.step;
    const n = Math.max(x.sets, dn.length) - dn.length,
      same = repRange(x.reps, x.to) === d.was,
      pm = x.to ? { pm: x.to } : {};
    e.sets = [
      ...dn,
      ...Array.from({ length: n }, (_, j) => {
        const o = op[j];
        return {
          ...(same && o ? { pr: o.pr, ...(o.pm ? { pm: o.pm } : {}), r: o.r } : { pr: x.reps, ...pm, r: x.reps }),
          pw: o ? o.pw : x.weight,
          w: x.weight,
          done: false,
        };
      }),
    ];
    ui.cur = firstOpenSet(a, d.xi);
  }
  saveActive(a);
  showDialog(null);
  render();
  scrollToCurrentSet();
}

export function submitFinish(d: DraftOf<'finish'>) {
  clearPendingActive();
  const a = clone(requireWorkout()),
    i = newId();
  if (d.take && d.up.length && a.plan && store.plans[a.plan]) {
    const p = clone(store.plans[a.plan]);
    d.up.forEach((u) => {
      const e = p.ex.find((x) => x.name === u.name);
      if (e) e.weight = u.to;
    });
    saveEntry('plans', a.plan, p);
  }
  const n = gainLabel(() =>
    saveEntry('sessions', i, {
      name: a.name,
      plan: a.plan,
      date: a.date,
      start: a.start,
      end: endOfWorkout(a),
      ex: a.ex.filter((e) => e.sets.some((s) => s.done)).map((e) => ({ name: e.name, sets: e.sets })),
    }),
  );
  removeEntry('one', 'active');
  ui.tab = ui.back = 'heute';
  showDialog(null);
  render();
  showToast(`Stark! Training gespeichert${n}`);
}

export function submitRun(d: DraftOf<'run'>) {
  const km = draftKm(d);
  if (!draftSeconds(d)) return showError('Trag ein, wie lange du gelaufen bist.');
  if (!/^\d{4}-\d\d-\d\d$/.test(d.date) || d.date > isoDate()) return showError('Wähle heute oder einen Tag davor.');
  const n = gainLabel(() =>
    saveEntry('sessions', d.id || newId(), {
      name: 'Laufen',
      kind: 'run',
      plan: null,
      date: d.date,
      ...draftTimes(d),
      km,
      ex: [],
    }),
  );
  if (d.live) {
    clearPendingActive();
    if (activeWorkout()) removeEntry('one', 'active');
    ui.tab = ui.back = 'heute';
  }
  showDialog(null);
  render();
  showToast(d.id ? 'Lauf geändert' : `Stark! ${km ? formatNumber(km) + ' km' : 'Lauf'} gespeichert${n}`);
}

export function submitSession(d: DraftOf<'sess'>) {
  for (const e of d.s.ex)
    for (const s of e.sets)
      if (s.done) {
        s.r = Math.round(parseNumber(s.r, 999) || 0);
        s.w = parseNumber(s.w, 999) ?? 0;
        if (!s.r) return showError('Jeder Satz braucht mindestens eine Wiederholung.');
      }
  const m = Math.round(parseNumber(d.min) || 0);
  if (!m) return showError('Trag die Dauer in Minuten ein.');
  if (m !== minutesOf(d.s)) d.s.end = d.s.start + m * 6e4;
  saveEntry('sessions', d.id, d.s);
  showDialog(null);
  render();
  showToast('Training geändert');
}
