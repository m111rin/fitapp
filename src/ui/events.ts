import { actions } from '../actions/index';
import { eatText } from '../actions/food';
import { saveTodayWeight } from '../actions/weight';
import { currentSet } from '../actions/workout';
import { repaint, saveDesign, setColor } from '../data/design';
import { activeWorkout, flushPendingActive, saveActiveSoon, saveEntry } from '../data/store';
import { refresh } from '../data/sync';
import { byId, inputById } from '../lib/dom';
import { parseNumber } from '../lib/format';
import { clone, newId } from '../lib/util';
import { Cat } from './cat';
import { drawCharts, probeChart, resetProbe } from './charts';
import { dialogInputChanged, isDialogOpen, LAYER, showDialog, stepDialog, submitDialog } from './dialog';
import { render, tick } from './render';
import { ui } from './state';
import { Theme } from './theme';
import { keepAwake } from './timer';

/* Buttons carry data-a (action) and data-v (value), inputs carry data-i (where their value belongs).
   One listener per event for the whole page, so redrawing never has to attach anything. */

const targetOf = (e: Event): HTMLElement | null =>
  e.target instanceof HTMLElement || e.target instanceof SVGElement ? (e.target as HTMLElement) : null;

function press(b: HTMLElement): void {
  const { a = '', v } = b.dataset;
  if (a.startsWith('d.')) stepDialog(a, Number(v));
  else actions[a]?.(v ?? '');
}

/* Holding + or − repeats it. */
let holdTimer: ReturnType<typeof setTimeout> | undefined;
let held = false;
const stopHolding = () => clearTimeout(holdTimer);

function setInputValue(path: string, input: HTMLInputElement | HTMLSelectElement): void {
  const v = input.value;
  if (path === 's.r' || path === 's.w') {
    const running = activeWorkout();
    if (!running) return;
    const a = clone(running);
    const s = currentSet(a);
    const n = parseNumber(v, 999);
    if (path === 's.r') s.r = Math.round(n ?? 0);
    else s.w = n;
    saveActiveSoon(a);
    return;
  }
  if (path.startsWith('hsl.') && ui.ed) {
    ui.hsl[Number(path[4])] = Number(v);
    setColor(ui.ed, Theme.fromHsl(...ui.hsl), 400);
    return;
  }
  if (path === 'hex') {
    const code = /^#?([0-9a-f]{6})$/i.exec(v.trim())?.[1];
    if (!code || !ui.ed) return;
    const c = '#' + code.toLowerCase();
    ui.hsl = Theme.toHsl(c);
    setColor(ui.ed, c, 400);
    return;
  }
  const value = input instanceof HTMLInputElement && input.type === 'checkbox' ? input.checked : v;
  const keys = path.split('.');
  const last = keys.pop() ?? '';
  let o: Record<string, unknown> = ui;
  for (const k of keys) o = o[k === 'd' ? 'draft' : k] as Record<string, unknown>;
  o[last] = value;
  dialogInputChanged();
}

function addTodo(): void {
  const t = ui.td.trim();
  if (t)
    saveEntry('todos', newId(), {
      t,
      c: Date.now(),
      d: null,
      ...(ui.tr ? { r: '1234567', log: {} } : {}),
    });
  ui.td = inputById('tn').value = '';
  render();
  // the field stays active, so several items can be added in a row
  inputById('tn').focus();
}
function addFoodText(): void {
  const input = inputById('fn');
  const t = ui.fx.trim();
  if (!t) return input.focus();
  ui.fx = input.value = '';
  input.blur();
  eatText(t);
}

export function listen(): void {
  document.addEventListener('pointerdown', (e) => {
    held = false;
    stopHolding();
    const b = targetOf(e)?.closest<HTMLElement>('[data-hold]');
    if (!b || e.button) return;
    const again = () => {
      held = true;
      press(b);
      holdTimer = setTimeout(again, 90);
    };
    holdTimer = setTimeout(again, 420);
  });
  for (const t of ['pointerup', 'pointercancel']) document.addEventListener(t, stopHolding);
  addEventListener('blur', stopHolding);
  document.addEventListener('contextmenu', (e) => {
    if (targetOf(e)?.closest('[data-hold]')) e.preventDefault();
  });
  document.addEventListener('click', (e) => {
    const b = targetOf(e)?.closest<HTMLElement>('[data-a]');
    if (held && b?.matches('[data-hold]')) {
      held = false;
      return;
    }
    if (b && !(b instanceof HTMLButtonElement && b.disabled)) press(b);
  });

  /* A tap beside the dialog closes it, except while editing a plan or a workout. */
  let pressedOn: EventTarget | null = null;
  LAYER.addEventListener('pointerdown', (e) => (pressedOn = e.target));
  LAYER.addEventListener('click', (e) => {
    if (e.target === LAYER && pressedOn === LAYER && ui.draft?.type !== 'plan' && ui.draft?.type !== 'sess')
      showDialog(null);
  });
  byId('toast').addEventListener('click', (e) => {
    if (!targetOf(e)?.closest('button')) byId('toast').hidden = true;
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isDialogOpen()) showDialog(null);
    if (e.key === 'Enter' && targetOf(e)?.dataset.i === 'w') {
      e.preventDefault();
      saveTodayWeight();
    }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if ((t instanceof HTMLInputElement || t instanceof HTMLSelectElement) && t.dataset.i) setInputValue(t.dataset.i, t);
  });
  document.addEventListener('focusin', (e) => {
    const t = e.target;
    if (t instanceof HTMLInputElement && t.matches('.stepper input,.dial input')) setTimeout(() => t.select(), 0);
  });
  document.addEventListener('submit', (e) => {
    const id = targetOf(e)?.id;
    if (id === 'login') return;
    e.preventDefault();
    if (id === 'tf') addTodo();
    else if (id === 'ff') addFoodText();
    else submitDialog();
  });

  for (const t of ['pointermove', 'pointerdown'] as const) document.addEventListener(t, probeChart);
  document.addEventListener('pointerout', resetProbe);
  // Safari only shows :active if the page listens for touches
  document.addEventListener('touchstart', () => {}, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      saveDesign();
      flushPendingActive();
      return;
    }
    refresh();
    tick();
    void keepAwake();
    if (ui.tab === 'heute' && !isDialogOpen()) render();
    Cat.wake();
  });
  addEventListener('online', refresh);
  Theme.mq.addEventListener('change', repaint);

  let width = 0;
  new ResizeObserver(() => {
    const w = byId('m').clientWidth;
    if (w === width) return;
    width = w;
    drawCharts();
  }).observe(byId('m'));
  setInterval(tick, 250);
}
