import { activeWorkout, store } from '../../data/store';
import type { Todo, WithId } from '../../data/types';
import { planMinutes, trainingTurns } from '../../domain/plans';
import { currentLevel, dayGoal, nextMilestone, pointsFor, pointsState, rewardAt } from '../../domain/points';
import { runSeconds, sortedRuns } from '../../domain/runs';
import { sortedSessions, trainingsThisWeek, weekGoal } from '../../domain/sessions';
import { allTodos, currentChain, dailyTodos, isDoneOn, isDueOn, justDone } from '../../domain/todos';
import { isoDate, relativeDayLower } from '../../lib/dates';
import { countLabel, formatNumber } from '../../lib/format';
import { esc } from '../../lib/html';
import { actionAttr, button, meterBar, streakTag } from '../../ui/components';
import { type IconName, iconSvg } from '../../ui/icons';
import { ui } from '../../ui/state';

/** k: key, t: text, s: second line, p: points, on: done, a and v: action, go: button label, x: to-do */
export interface Step {
  k: string;
  x?: WithId<Todo>;
  icon?: IconName;
  t?: string;
  s?: string;
  p?: number;
  on?: boolean;
  a?: string;
  v?: string | number | null;
  go?: string;
}
/** Steps of today: everything that gives points. */
export function todaySteps(): Step[] {
  const t = isoDate(),
    q = pointsState().now,
    a = activeWorkout(),
    T = trainingTurns(),
    n = T.up[0] && T.up[0] !== 'run' ? { id: T.up[0], ...store.plans[T.up[0]] } : null,
    w = trainingsThisWeek(),
    g = weekGoal(),
    L: Step[] = [],
    all = allTodos().filter((x) => !x.r),
    open = all.filter((x) => !x.d || justDone.has(x.id)).sort((x, y) => y.c - x.c);
  if (a) {
    const s = a.ex.flatMap((e) => e.sets);
    if (a.kind === 'run')
      L.push({
        k: 'act',
        icon: 'shoe',
        t: a.from ? 'Dein Lauf läuft' : 'Lauf pausiert',
        s: `${Math.floor(runSeconds(a) / 60)} Min., weitermachen`,
        p: 50,
        a: 'resume',
        go: 'Weiter',
      });
    else
      L.push({
        k: 'act',
        icon: 'play',
        t: esc(a.name) + ' läuft',
        s: `${s.filter((x) => x.done).length} von ${countLabel(s.length, 'Satz', 'Sätzen')}, weitermachen`,
        p: 50,
        a: 'resume',
        go: 'Weiter',
      });
  }
  const u = new Date().getHours();
  if (q.early || (u > 3 && u < 9))
    L.push({
      k: 'early',
      icon: 'sunrise',
      t: q.early ? 'Frühstart geschafft' : 'Frühstart',
      s: q.early ? '' : 'Hak vor 9 Uhr etwas ab',
      p: 10,
      on: !!q.early,
      a: 'hint',
      v: 'Erledige irgendeinen Schritt vor 9 Uhr, dann gibt es 10 Punkte extra.',
    });
  const wg: Step = {
      k: 'weigh',
      icon: 'scale',
      go: 'Eintragen',
      t: q.weigh ? `Gewicht: ${formatNumber(store.weights[t]?.kg, 1, 1)} kg` : 'Gewicht eintragen',
      p: 5,
      on: !!q.weigh,
      a: q.weigh ? 'tab' : 'wtoday',
      v: q.weigh ? 'gewicht' : null,
    },
    late = u > 11 && !q.weigh;
  // first in the morning, last later in the day
  if (!late) L.push(wg);
  for (const x of dailyTodos()) if (isDoneOn(x) || isDueOn(x, t)) L.push({ k: x.id, x, p: 10, on: isDoneOn(x) });
  for (const x of open.slice(0, 3))
    L.push({ k: x.id, x, p: q.todo < 5 || (x.d && q.todo < 6) ? 5 : 0, on: isDoneOn(x) });
  all
    .filter((x) => x.d && isoDate(new Date(x.d)) === t && !justDone.has(x.id))
    .sort((x, y) => (x.d ?? 0) - (y.d ?? 0))
    .forEach((x, i) => L.push({ k: x.id, x, p: i < 5 ? 5 : 0, on: true }));
  if (open.length > 3)
    L.push({
      k: 'more',
      icon: 'checks',
      t: countLabel(open.length - 3, 'weiteres To-do', 'weitere To-dos'),
      a: 'tab',
      v: 'todos',
    });
  if (q.train)
    L.push({
      k: 'train',
      icon: 'dumbbell',
      t: sortedSessions()
        .filter((y) => y.date === t)
        .every((y) => y.kind === 'run')
        ? 'Lauf geschafft'
        : 'Training geschafft',
      s: g ? `${w} von ${g} diese Woche` : '',
      p: pointsFor(q)[0],
      on: true,
      a: 'tab',
      v: 'training',
    });
  else if (!a && (!g || w < g))
    L.push(
      T.up[0] === 'run'
        ? {
            k: 'run',
            icon: 'shoe',
            t: 'Laufen gehen',
            s: g ? `${w} von ${g} diese Woche` : '',
            p: 50,
            a: 'run',
            go: 'Starten',
          }
        : n && !n.ex.length
          ? {
              k: 'train',
              icon: 'dumbbell',
              t: `Übungen für ${esc(n.name)} eintragen`,
              a: 'plan',
              v: n.id,
              go: 'Eintragen',
            }
          : n
            ? {
                k: 'train',
                icon: 'dumbbell',
                t: esc(n.name) + ' trainieren',
                s: g ? `${w} von ${g} diese Woche` : `Ca. ${planMinutes(n)} Min.`,
                p: 50,
                a: 'start',
                v: n.id,
                go: 'Starten',
              }
            : {
                k: 'train',
                icon: 'dumbbell',
                t: 'Trainingsplan anlegen',
                s: 'Danach startest du mit einem Tipp',
                a: 'tab',
                v: 'training',
                go: 'Anlegen',
              },
    );
  // for people who run but have not put it into the order
  if (!q.train && !a && (!g || w < g) && sortedRuns().length && !T.up.includes('run'))
    L.push({
      k: 'run',
      icon: 'shoe',
      t: 'Laufen gehen',
      s: 'Zuletzt ' + relativeDayLower(sortedRuns()[0].date),
      p: 50,
      a: 'run',
      go: 'Starten',
    });
  const m = nextMilestone(currentLevel().n);
  const f = Math.min(3, q.food);
  L.push({
    k: 'food',
    icon: 'utensils',
    t: 'Essen eintragen',
    s: `${f} von 3`,
    p: f < 3 ? 5 : 15,
    on: f > 2,
    a: 'tab',
    v: 'essen',
    go: 'Eintragen',
  });
  if (late) L.push(wg);
  if (!dailyTodos().length)
    L.push({
      k: 'habit',
      icon: 'checks',
      t: 'Tägliches To-do anlegen',
      s: 'Zum Beispiel um 7 Uhr aufstehen',
      a: 'tdaily',
      go: 'Anlegen',
    });
  if (!rewardAt(m).t)
    L.push({
      k: 'prize',
      icon: 'gift',
      t: 'Belohnung aussuchen',
      s: `Wartet bei Level ${m} auf dich`,
      a: 'rew',
      v: m,
      go: 'Aussuchen',
    });
  return L;
}

export function stepRow(s: Step) {
  const { x } = s,
    up = x && s.on && justDone.has(x.id) && s.p,
    n = x?.r ? currentChain(x) : 0,
    name = x ? esc(x.t) : s.t;
  return `<li class="step${s.on ? ' done' : ''}${x ? ' tick-off' : ''}" data-k="${s.k}"><button type="button" class="list-row"${x ? actionAttr('todo', x.id) : actionAttr(s.a ?? '', s.v)}${x ? ` role="checkbox" aria-checked="${!!s.on}"` : ''}><span class="mark">${iconSvg(x || s.on || !s.icon ? 'check' : s.icon, 19)}</span><span class="grow">${name}${s.s ? `<span class="small muted">${s.s}</span>` : ''}</span>${streakTag(n)}${up ? `<span class="gain num" aria-hidden="true">+${up}</span>` : s.p ? `<span class="worth num">+${s.p}</span>` : `<span class="muted">${iconSvg('right', 18)}</span>`}</button></li>`;
}

/** All steps of today: a dialog on the phone, beside the trail on wide screens. */
export function todayStepsPanel() {
  const P = pointsState(),
    g = dayGoal(),
    L = todaySteps(),
    t = isoDate(),
    box = store.one.xp?.box?.[t],
    hit = P.today >= g,
    now = (s: Step) => !s.on || justDone.has(s.k),
    open = L.filter(now),
    done = L.filter((s) => !now(s));
  return `<div class="goal"><div class="grow"><div class="row"><h3 class="grow">${hit ? 'Tagesziel geschafft' : 'Tagesziel'}</h3><span class="small muted num">${hit ? `${P.today} Punkte` : `${P.today} von ${g} Punkten`}</span></div>${meterBar(P.today / g)}</div>
      <button type="button" class="chest num${box ? ' open' : hit ? ' ready' : ''}"${actionAttr('box')} aria-label="${box ? `Tagestruhe geöffnet, ${box} Extrapunkte` : hit ? 'Tagestruhe öffnen' : `Tagestruhe, noch ${g - P.today} Punkte`}">${box ? '+' + box : iconSvg('chest', 26)}</button></div>
    ${open.length ? `<ul class="list steps">${open.map(stepRow).join('')}</ul>` : `<p class="muted steps" style="padding-top:14px">${hit ? 'Für heute alles geschafft. Morgen geht es weiter.' : 'Alle Schritte sind geschafft. Nimm dir noch etwas vor, dann erreichst du dein Tagesziel.'}</p>`}
    <div class="row" style="margin-top:6px">${button('To-do hinzufügen', 'tnew', { kind: 'plain', icon: 'plus' })}<span class="grow"></span>${done.length ? `<button type="button" class="btn plain"${actionAttr('sdone')} aria-expanded="${!!ui.sd}" style="color:var(--mut)">${done.length} geschafft ${iconSvg('down', 17)}</button>` : ''}</div>
    ${done.length && ui.sd ? `<ul class="list steps">${done.map(stepRow).join('')}</ul>` : ''}`;
}

export const nextSteps = () => todaySteps().filter((s) => !s.on && s.k !== 'early' && s.k !== 'more');
