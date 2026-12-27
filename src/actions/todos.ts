import { removeEntry, saveEntry, store } from '../data/store';
import { countDeletedTodos, pointsState, settlePastDays } from '../domain/points';
import { currentChain, doneTodos, isDoneOn, justDone } from '../domain/todos';
import { isoDate } from '../lib/dates';
import { findById } from '../lib/dom';
import { countLabel } from '../lib/format';
import { showDialog } from '../ui/dialog';
import { render } from '../ui/render';
import { draftOf, ui } from '../ui/state';
import { showToast } from '../ui/toast';
import { openTab } from './navigation';

let justTimer: ReturnType<typeof setTimeout> | undefined;

export function focusNewTodo() {
  openTab('todos');
  findById('tn')?.focus();
}

export function setTodoKind(v: string) {
  ui.tr = v;
  render();
}

export function newDailyTodo() {
  focusNewTodo();
  ui.tr = '1';
  render();
  findById('tn')?.focus();
}

export function showSteps() {
  showDialog({ type: 'steps' });
}

export function toggleDoneSteps() {
  ui.sd = !ui.sd;
  render();
}

export function toggleTodo(i: string, quiet = false): string {
  const x = store.todos[i],
    t = isoDate();
  let msg = '';
  if (!x) return '';
  const on = isDoneOn(x);
  if (on) justDone.delete(i);
  else justDone.add(i);
  clearTimeout(justTimer);
  justTimer = setTimeout(() => {
    justDone.clear();
    render();
  }, 900);
  if (x.r) {
    const log = { ...x.log };
    if (on) delete log[t];
    else log[t] = Date.now();
    const y = { ...x, log },
      n = on ? 0 : currentChain(y);
    saveEntry('todos', i, y);
    if ([3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 250, 300, 365].includes(n)) msg = `${n} Tage in Folge: ${x.t}`;
    else if (!on && pointsState().now.all) msg = 'Alle täglichen To-dos geschafft, +20 Punkte';
  } else saveEntry('todos', i, { ...x, d: on ? null : Date.now() });
  if (msg && !quiet) showToast(msg);
  render();
  return msg;
}

export function completeFromSpeech(i: string) {
  const t = store.todos[i]?.t,
    m = toggleTodo(i, true);
  showToast(m || 'Geschafft: ' + t, () => {
    if (store.todos[i] && isDoneOn(store.todos[i])) toggleTodo(i);
  });
}

export function editTodo(i: string) {
  const x = store.todos[i];
  showDialog({ type: 'todo', id: i, t: x.t, c: x.c, r: x.r || '', log: { ...x.log } });
}

export function switchTodoKind(v: string) {
  const d = draftOf('todo');
  if (v) d.r = d.r || d.keep || '1234567';
  else {
    d.keep = d.r;
    d.r = '';
  }
  showDialog();
}

export function toggleWeekday(v: string) {
  const d = draftOf('todo'),
    n = d.r.includes(v) ? d.r.replace(v, '') : [...(d.r + v)].sort().join('');
  if (n) d.r = n;
  showDialog();
}

export function toggleLogDay(v: string) {
  const l = draftOf('todo').log;
  if (l[v]) delete l[v];
  else l[v] = 1;
  showDialog();
}

export function showTodoMonth(v: string) {
  draftOf('todo').m = v;
  showDialog();
}

export function deleteTodo() {
  const i = draftOf('todo').id,
    b = store.todos[i];
  if (b.log) settlePastDays(true);
  countDeletedTodos([b], 1);
  removeEntry('todos', i);
  showDialog(null);
  render();
  showToast('To-do gelöscht', () => {
    saveEntry('todos', i, b);
    countDeletedTodos([b], -1);
  });
}

export function clearDoneTodos() {
  const b = doneTodos();
  countDeletedTodos(b, 1);
  b.forEach((x) => removeEntry('todos', x.id));
  render();
  showToast(countLabel(b.length, 'erledigtes To-do entfernt', 'erledigte To-dos entfernt'), () => {
    b.forEach(({ id, ...x }) => saveEntry('todos', id, x));
    countDeletedTodos(b, -1);
  });
}

export function showMoreTodos() {
  ui.tmore += 30;
  render();
}
