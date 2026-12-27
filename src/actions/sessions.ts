import { removeEntry, saveEntry, store } from '../data/store';
import { secondsOf } from '../domain/runs';
import { minutesOf } from '../domain/sessions';
import { clone } from '../lib/util';
import { showDialog } from '../ui/dialog';
import { render } from '../ui/render';
import { ui } from '../ui/state';
import { showToast } from '../ui/toast';

export function showCalendarMonth(v: string) {
  ui.cal = v;
  render();
}

export function showTrainingDay(v: string) {
  showDialog({ type: 'sday', date: v });
}

export function showMoreSessions() {
  ui.more += 20;
  render();
}

export function openSession(v: string) {
  const s = store.sessions[v];
  if (s.kind === 'run') {
    const t = secondsOf(s);
    return showDialog({ type: 'run', id: v, km: s.km ?? '', min: Math.floor(t / 60), sek: t % 60, date: s.date });
  }
  showDialog({ type: 'sess', id: v, s: clone(s), min: minutesOf(s) });
}

export function openExercise(v: string) {
  showDialog({ type: 'ex', name: v });
}

export function deleteSession() {
  const d = ui.draft;
  // runs have their own dialog
  const i = d?.type === 'sess' || d?.type === 'run' ? d.id : undefined;
  if (!i) return;
  const b = store.sessions[i];
  removeEntry('sessions', i);
  showDialog(null);
  render();
  showToast(b.kind === 'run' ? 'Lauf gelöscht' : 'Training gelöscht', () => saveEntry('sessions', i, b));
}
