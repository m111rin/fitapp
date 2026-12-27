import { addFood } from '../actions/food';
import { activeWorkout, clearPendingActive, removeEntry, restoreEntry, saveEntry, settings, store } from '../data/store';
import type { Todo } from '../data/types';
import { saveFood } from '../domain/food';
import { gainLabel, pointsState, rewardAt } from '../domain/points';
import { allTodos, justDone } from '../domain/todos';
import { isoDate } from '../lib/dates';
import { nameKey, parseNumber } from '../lib/format';
import { clone, newId } from '../lib/util';
import { catLook } from '../ui/components';
import { showDialog, showError } from '../ui/dialog';
import { render } from '../ui/render';
import { type DraftOf, ui } from '../ui/state';
import { showToast } from '../ui/toast';
import { catWalk } from '../views/today/walk';

export function submitTodo(d: DraftOf<'todo'>) {
  const t = d.t.trim();
  if (!t) return showError('Schreib auf, was du dir vornimmst.');
  const x: Todo = { ...store.todos[d.id], t };
  if (d.r) Object.assign(x, { r: d.r, log: d.log, d: null });
  else if (x.r) x.r = '';
  saveEntry('todos', d.id, x);
  showDialog(null);
  render();
}

export function submitWeight(d: DraftOf<'weight'>) {
  const v = parseNumber(d.kg, 500);
  if (!/^\d{4}-\d\d-\d\d$/.test(d.date) || d.date > isoDate()) return showError('Wähle heute oder einen Tag davor.');
  if (!v || v < 20) return showError('Trag dein Gewicht in kg ein.');
  if (d.old && d.old !== d.date) removeEntry('weights', d.old);
  const n = gainLabel(() =>
    saveEntry('weights', d.date, {
      kg: Math.round(v * 10) / 10,
      ...(d.date === isoDate() && !store.weights[d.date]
        ? { at: Date.now() }
        : store.weights[d.date]?.at
          ? { at: store.weights[d.date].at }
          : {}),
    }),
  );
  showDialog(null);
  render();
  showToast('Gewicht gespeichert' + n);
}

/** Restart: deletes what is switched on. Entries that are kept stay in the history but no longer give points. */
export function submitReset(d: DraftOf<'reset'>) {
  const old = clone({
      sessions: store.sessions,
      weights: store.weights,
      food: store.food,
      todos: store.todos,
      one: { xp: store.one.xp || null, active: activeWorkout(), settings: store.one.settings || null },
    }),
    X = store.one.xp || {},
    c = catLook(),
    clear = (k: 'sessions' | 'weights' | 'food') => Object.keys(store[k]).forEach((i) => removeEntry(k, i));
  clearPendingActive();
  justDone.clear();
  if (d.tr) {
    clear('sessions');
    if (activeWorkout()) removeEntry('one', 'active');
    if (settings().rota) saveEntry('one', 'settings', { rota: { d: '', t: 0 } }, 'merge');
  }
  if (d.we) clear('weights');
  if (d.fo) clear('food');
  if (d.td)
    for (const x of allTodos()) {
      const { id, ...y } = x;
      if (x.r) {
        if (Object.keys(x.log || {}).length) saveEntry('todos', id, { ...y, log: {} });
      } else if (x.d) removeEntry('todos', id);
    }
  saveEntry('one', 'xp', {
    seen: 1,
    ...(X.hi ? { hi: 1 } : {}),
    rew: Object.fromEntries(
      Object.entries(X.rew || {})
        .filter(([, r]) => r.t)
        .map(([m, r]) => [m, { t: r.t, d: null }]),
    ),
  });
  if (c.x) saveEntry('one', 'settings', { cat: { x: '' } }, 'merge');
  const off = Object.fromEntries(Object.entries(pointsState().raw).filter(([, v]) => v.some(Boolean)));
  if (Object.keys(off).length) saveEntry('one', 'xp', { off }, 'merge');
  ui.tab = ui.back = 'heute';
  ui.w = ui.cal = null;
  catWalk.lastSeen = null;
  showDialog(null);
  render();
  scrollTo(0, 0);
  showToast(
    'Alles auf null. ' + (new Date().getHours() > 17 ? 'Morgen geht es frisch los!' : 'Los geht es!'),
    () => {
      for (const [c, list] of Object.entries(old) as [keyof typeof old, Record<string, object | null>][])
        for (const [i, x] of Object.entries(list))
          if (x) restoreEntry(c, i, x);
          else if (i in store[c]) removeEntry(c, i);
      catWalk.lastSeen = null;
    },
    12e3,
  );
}

export function submitCat(d: DraftOf<'cat'>) {
  saveEntry('one', 'settings', { cat: { n: d.n.trim(), f: d.f, x: d.x } }, 'merge');
  showDialog(null);
  render();
}

export function submitReward(d: DraftOf<'rew'> | DraftOf<'up'>) {
  const t = d.t.trim();
  saveEntry('one', 'xp', { rew: { [d.m]: { t, d: rewardAt(d.m).d || null } } }, 'merge');
  showDialog(null);
  render();
  if (t) showToast(`Belohnung für Level ${d.m} gemerkt`);
}

export function submitLevelUp(d: DraftOf<'up'>) {
  submitReward(d);
}

export function submitGoals(d: DraftOf<'goals'>) {
  const k = parseNumber(d.kcal, 20000),
    p = parseNumber(d.prot, 1000);
  if (k && k < 1200 && !d.sure) {
    d.sure = true;
    return showError(
      'Unter 1.200 kcal am Tag ist für Erwachsene sehr wenig. Sprich so ein Ziel besser vorher ärztlich ab. Zum Speichern noch einmal tippen.',
    );
  }
  saveEntry(
    'one',
    'settings',
    {
      pts: Math.min(200, Math.max(5, Math.round(parseNumber(d.pts) || 30))),
      week: Math.min(7, Math.round(parseNumber(d.week) || 0)),
      kcal: k || null,
      prot: p || null,
      dir: d.dir || null,
    },
    'merge',
  );
  showDialog(null);
  render();
  showToast('Ziele gespeichert');
}

export function submitFood(d: DraftOf<'food'>) {
  const n = d.n.trim(),
    k = parseNumber(d.k, 20000),
    p = parseNumber(d.p, 2000);
  if (!n || k == null) return showError(n ? 'Trag noch die Kalorien ein.' : 'Gib dem Essen einen Namen.');
  if (d.fav) {
    saveEntry('favs', d.fav, { ...store.favs[d.fav], n, k, p });
    showDialog(null);
    return render();
  }
  const f = Object.keys(store.favs).find((i) => nameKey(store.favs[i].n) === nameKey(n));
  if (d.star && !f) saveEntry('favs', newId(), { n, k, p, u: 1 });
  else if (!d.star && d.was && f) removeEntry('favs', f);
  showDialog(null);
  if (!d.id || !d.day) {
    addFood({ n, k, p });
    return;
  }
  const o = store.food[d.day].items[d.id];
  if (!o) return render();
  saveFood(d.day, d.id, o.k === k && (o.p ?? null) === p ? { n } : { n, k, p });
  render();
}

export function submitFavorites() {
  showDialog(null);
}

export function submitExercise() {
  showDialog(null);
}
