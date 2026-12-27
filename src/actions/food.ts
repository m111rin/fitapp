import { removeEntry, saveEntry, store } from '../data/store';
import type { FoodItem } from '../data/types';
import { knownFoods, parseTypedFood, saveFood } from '../domain/food';
import { gainLabel } from '../domain/points';
import { addDays, isoDate } from '../lib/dates';
import { inputById } from '../lib/dom';
import { nameKey } from '../lib/format';
import { newId } from '../lib/util';
import { showDialog } from '../ui/dialog';
import { render } from '../ui/render';
import { draftOf, ui } from '../ui/state';
import { showToast } from '../ui/toast';

export function addFood(x: Omit<FoodItem, 't'>, quiet = false) {
  const d = ui.fday || isoDate(),
    i = newId(),
    n = gainLabel(() => saveFood(d, i, { ...x, t: Date.now() }));
  render();
  if (!quiet) showToast(x.n + ' eingetragen' + n, () => saveFood(d, i, null));
  return i;
}

export function eatText(text: string) {
  const t = parseTypedFood(text),
    x = knownFoods()[nameKey(text)];
  if (t) addFood(t);
  else if (x) eatAgain(nameKey(text));
  else showDialog({ type: 'food', id: null, n: text, k: '', p: '' });
}

export function moveFoodDay(v: string) {
  const d = addDays(ui.fday || isoDate(), +v);
  ui.fday = d >= isoDate() ? null : d;
  render();
}

export function eatFavorite(v: string) {
  const x = store.favs[v];
  addFood({ n: x.n, k: x.k, p: x.p });
  saveEntry('favs', v, { ...x, u: (x.u || 0) + 1 });
}

export function showFavorites() {
  showDialog({ type: 'favs' });
}

export function editFavorite(v: string) {
  const x = store.favs[v];
  showDialog({ type: 'food', fav: v, n: x.n, k: x.k, p: x.p ?? '' });
}

export function editFood(v: string) {
  const d = ui.fday || isoDate(),
    x = store.food[d].items[v];
  if (!x) return;
  const f = Object.values(store.favs).some((y) => nameKey(y.n) === nameKey(x.n));
  showDialog({ type: 'food', id: v, day: d, n: x.n, k: x.k ?? '', p: x.p ?? '', star: f, was: f });
}

export function eatAgain(v: string) {
  const x = knownFoods()[v];
  if (x) addFood({ n: x.n, k: x.k, p: x.p ?? null });
}

export function newFood() {
  showDialog({ type: 'food', id: null, n: ui.fx.trim(), k: '', p: '' });
  ui.fx = '';
  inputById('fn').value = '';
}

export function deleteFood() {
  const d = draftOf('food');
  const { fav, day, id } = d;
  if (fav) {
    const b = store.favs[fav];
    removeEntry('favs', fav);
    showDialog(null);
    render();
    showToast('Favorit gelöscht', () => saveEntry('favs', fav, b));
  } else if (day && id) {
    const b = store.food[day].items[id];
    saveFood(day, id, null);
    showDialog(null);
    render();
    showToast('Eintrag gelöscht', () => saveFood(day, id, b));
  }
}
