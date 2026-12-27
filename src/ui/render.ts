import { currentDesign } from '../data/design';
import { activeWorkout, status } from '../data/store';
import { sortedPlans, EXERCISE_NAMES } from '../domain/plans';
import { runSeconds } from '../domain/runs';
import { elapsedLabel, sortedSessions } from '../domain/sessions';
import { isoDate } from '../lib/dates';
import { byId, findById, patchHtml } from '../lib/dom';
import { clockText } from '../lib/format';
import { esc } from '../lib/html';
import { todayView } from '../views/today/index';
import { poseCat, scheduleCelebration } from '../views/today/walk';
import { Cat } from './cat';
import { drawCharts } from './charts';
import { actionAttr, catLook } from './components';
import { isDialogOpen, loadDialogs, showDialog } from './dialog';
import { iconSvg, type IconName } from './icons';
import { ui, type Tab } from './state';
import { Theme } from './theme';
import { renderDock, tickRest } from './timer';
import { showToast } from './toast';

export const TABS: [Tab, string, IconName][] = [
  ['heute', 'Heute', 'house'],
  ['todos', 'To-dos', 'todo'],
  ['training', 'Training', 'dumbbell'],
  ['gewicht', 'Gewicht', 'scale'],
  ['essen', 'Essen', 'utensils'],
];
export const isMainTab = (t: Tab): boolean => TABS.some((x) => x[0] === t);

/* The start page is part of the first chunk, all others are loaded right after it. */
const views: Partial<Record<Tab, () => string>> = { heute: todayView };
const lazyViews: Record<Exclude<Tab, 'heute'>, () => Promise<() => string>> = {
  todos: async () => (await import('../views/todos')).todosView,
  training: async () => (await import('../views/training')).trainingView,
  gewicht: async () => (await import('../views/weight')).weightView,
  essen: async () => (await import('../views/food')).foodView,
  level: async () => (await import('../views/level')).levelView,
  workout: async () => (await import('../views/workout')).workoutView,
  settings: async () => (await import('../views/settings')).settingsView,
  design: async () => (await import('../views/design')).designView,
};
async function loadView(tab: Exclude<Tab, 'heute'>): Promise<void> {
  views[tab] ??= await lazyViews[tab]();
}
export async function preloadViews(): Promise<void> {
  const tabs = Object.keys(lazyViews) as Exclude<Tab, 'heute'>[];
  await Promise.allSettled([loadDialogs(), ...tabs.map(loadView)]);
}

let shownTab = '';

export function render(): void {
  if (!status.ready) return;
  if (ui.tab === 'workout' && !activeWorkout()) ui.tab = 'training';
  const view = views[ui.tab];
  if (!view) {
    if (ui.tab !== 'heute')
      loadView(ui.tab).then(render, () =>
        showToast('Diese Seite ließ sich nicht laden. Prüf deine Verbindung und versuch es noch mal.'),
      );
    return;
  }
  scheduleCelebration();
  Theme.paint(currentDesign());
  const main = byId('m');
  const html = view();
  const entering = shownTab !== ui.tab;
  if (entering) {
    shownTab = ui.tab;
    main.innerHTML = html;
    scrollTo(0, 0);
  } else patchHtml(main, html);
  renderTabs();
  renderExerciseNames();
  updateMiniBar();
  renderDock();
  tick();
  drawCharts();
  if (ui.tab === 'heute') poseCat(entering);
  const lane = document.querySelector<HTMLElement>('.runner');
  if (lane) {
    Cat.mount(lane, innerHeight < 700 ? 5 : 6);
    Cat.be(activeWorkout()?.from ? 'lauf' : 'sitz', catLook(), false);
  }
  if (isDialogOpen() && ui.draft?.type === 'steps') showDialog();
}

function renderTabs(): void {
  const nav = byId('nav');
  nav.hidden = ui.tab === 'workout';
  const current = isMainTab(ui.tab) ? ui.tab : ui.back;
  const tabs = TABS.map(
    ([k, n, i]) =>
      `<button type="button"${actionAttr('tab', k)}${current === k ? ' aria-current="page"' : ''}>${iconSvg(i, 25)}${n}</button>`,
  );
  if (nav.firstElementChild) patchHtml(nav.firstElementChild, tabs.join(''));
}

/** Suggestions while typing the name of an exercise. */
function renderExerciseNames(): void {
  const names = new Set(EXERCISE_NAMES);
  for (const p of [...sortedPlans(), ...sortedSessions().slice(0, 60)]) for (const e of p.ex) names.add(e.name);
  patchHtml(byId('names'), [...names].map((n) => `<option value="${esc(n)}"></option>`).join(''));
}

/** Small title bar that appears once the page title has been scrolled away. */
const titleObserver = new IntersectionObserver(
  ([e]) => {
    const on = !!e && !e.isIntersecting && e.boundingClientRect.top < 20;
    byId('mini').classList.toggle('on', on);
    byId('mini').inert = !on || isDialogOpen();
  },
  { rootMargin: '-20px 0px 0px' },
);
function updateMiniBar(): void {
  titleObserver.disconnect();
  const mini = byId('mini');
  const title = findById('ttl');
  if (!title) {
    mini.classList.remove('on');
    mini.inert = true;
    return;
  }
  const b = mini.querySelector('b');
  if (b) b.textContent = title.textContent;
  titleObserver.observe(title);
}

let currentDay = isoDate();
/** Runs four times a second: clocks, rest timer and the change of day. */
export function tick(): void {
  if (currentDay !== isoDate()) {
    currentDay = isoDate();
    ui.w = null;
    render();
    return;
  }
  const a = activeWorkout();
  if (!a) return;
  const show = (selector: string, t: string) =>
    document.querySelectorAll(selector).forEach((x) => {
      if (x.textContent !== t) x.textContent = t;
    });
  show('[data-elapsed]', elapsedLabel(a));
  if (a.kind === 'run') show('[data-run]', clockText(runSeconds(a)));
  else tickRest(a);
}
