import { removeEntry, saveEntry, store } from '../data/store';
import { gainLabel } from '../domain/points';
import { weightEntries } from '../domain/weight';
import { addDays, isoDate } from '../lib/dates';
import { blurInput, inputById } from '../lib/dom';
import { formatNumber, parseNumber } from '../lib/format';
import { showDialog } from '../ui/dialog';
import { render } from '../ui/render';
import { draftOf, ui } from '../ui/state';
import { showToast } from '../ui/toast';
import { bump } from './workout';

export function stepTodayWeight(v: string) {
  const c = parseNumber(inputById('i-w').value, 500) ?? weightEntries().at(-1)?.v;
  if (c == null) return inputById('i-w').focus();
  ui.w = bump(c, +v, 0.1);
  inputById('i-w').value = formatNumber(ui.w, 1, 1);
}

export function saveTodayWeight() {
  const v = parseNumber(inputById('i-w').value, 500);
  if (!v || v < 20) return showToast('Trag dein Gewicht in kg ein.');
  const t = isoDate(),
    b = store.weights[t],
    n = gainLabel(() => saveEntry('weights', t, { kg: Math.round(v * 10) / 10, at: b?.at || Date.now() }));
  ui.w = null;
  blurInput();
  render();
  showToast('Gewicht eingetragen' + n, () => (b ? saveEntry('weights', t, b) : removeEntry('weights', t)));
}

export function enterTodayWeight() {
  showDialog({ type: 'weight', date: isoDate(), kg: weightEntries().at(-1)?.v ?? '' });
}

export function addPastWeight() {
  showDialog({ type: 'weight', date: addDays(isoDate(), -1), kg: weightEntries().at(-1)?.v ?? '' });
}

export function editWeight(v: string) {
  showDialog({ type: 'weight', old: v, date: v, kg: store.weights[v].kg });
}

export function deleteWeight() {
  const i = draftOf('weight').old;
  if (!i) return;
  const b = store.weights[i];
  removeEntry('weights', i);
  showDialog(null);
  render();
  showToast('Eintrag gelöscht', () => saveEntry('weights', i, b));
}

export function showMoreWeights() {
  ui.wmore += 30;
  render();
}

export function setRange(v: string) {
  ui.range = +v;
  render();
}
