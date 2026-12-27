import { activeWorkout } from '../data/store';
import type { Plan, Session, WithId } from '../data/types';
import { planMinutes, plannedSets, sortedPlans, trainingTurns } from '../domain/plans';
import { paceOf, runLabel, secondsOf, sortedRuns } from '../domain/runs';
import { sortedSessions, strengthProgress, trainingsThisWeek, weekGoal, weekStreak } from '../domain/sessions';
import { addDays, formatDay, isoDate, mondayOf, parseDate, relativeDayLower } from '../lib/dates';
import { countLabel, formatNumber, minSec, repRange } from '../lib/format';
import { esc } from '../lib/html';
import {
  actionAttr,
  badge,
  button,
  countRow,
  iconButton,
  monthGrid,
  monthHead,
  pageHead,
  sectionHead,
  statTiles,
} from '../ui/components';
import { iconSvg } from '../ui/icons';
import { sessionRow, statusCard, strengthRow } from '../ui/rows';
import { ui } from '../ui/state';

/** Training calendar: a tap on a training day opens the training. */
export function trainingCalendar() {
  const t = isoDate(),
    L = sortedSessions(),
    by: Record<string, WithId<Session>[]> = {},
    k = weekStreak();
  for (const s of L) (by[s.date] = by[s.date] || []).push(s);
  const first = Object.keys(by).sort()[0].slice(0, 7),
    m = ui.cal && ui.cal >= first ? ui.cal : t.slice(0, 7),
    n = L.filter((s) => s.date.slice(0, 7) === m).length;
  return `<section class="card stack">${monthHead(m, first, n ? countLabel(n, 'Training', 'Trainings') : 'Kein Training', 'cal')}
    ${monthGrid(m, 'Trainingstage', (d, i) => (by[d] ? `<button type="button" class="on${d === t ? ' now' : ''}"${by[d].length > 1 ? actionAttr('sday', d) : actionAttr('sess', by[d][0].id)} aria-label="${formatDay(d)}: ${by[d].map((s) => esc(s.name)).join(', ')}"><i>${i}</i></button>` : `<span${d === t ? ' class="now"' : ''} aria-hidden="true"><i>${i}</i></span>`))}
    ${countRow('Wochen in Folge', k.live ? 'Diese Woche ist dabei' : k.n ? 'Diese Woche fehlt noch ein Training' : 'Mit dem nächsten Training geht es los', k.n)}</section>`;
}

export const exercisePreview = (p: Plan, max: number) => {
  const n = p.ex.length <= max + 1 ? p.ex.length : max;
  return `<ul class="peek wide-only">${p.ex
    .slice(0, n)
    .map((e) => `<li><span>${esc(e.name)}</span><span class="num">${e.sets} × ${repRange(e.reps, e.to)}</span></li>`)
    .join('')}${p.ex.length > n ? `<li class="extra">und ${p.ex.length - n} weitere</li>` : ''}</ul>`;
};

export const exerciseSummary = (p: Plan, n = p.ex.length <= 4 ? 4 : 3) =>
  p.ex
    .slice(0, n)
    .map((e) => esc(e.name))
    .join(', ') + (p.ex.length > n ? ` und ${p.ex.length - n} weitere` : '');

export const nextTag = (id: string) => {
  const { up } = trainingTurns();
  return !activeWorkout() && up.length > 1 && up[0] === id ? badge('Als Nächstes') : '';
};

export function planCard(p: WithId<Plan>) {
  const a = activeWorkout(),
    runs = a?.plan === p.id,
    l = sortedSessions().find((s) => s.plan === p.id);
  const tag = runs ? badge('Läuft') : nextTag(p.id);
  return `<article class="card plan" data-k="${p.id}">
    <div class="row"><h3 class="grow">${esc(p.name)}</h3>${tag}${iconButton('pencil', 'plan', p.name + ' bearbeiten', { v: p.id })}</div>
    <p class="names slim-only">${p.ex.length ? exerciseSummary(p) : 'Noch keine Übungen'}</p>${exercisePreview(p, 4)}
    <div class="row foot"><p class="grow muted small">${countLabel(plannedSets(p), 'Satz', 'Sätze')}, ca. ${planMinutes(p)} Min.<br>${l ? 'Zuletzt ' + relativeDayLower(l.date) : 'Noch nicht trainiert'}</p>
    ${runs ? button('Weiter', 'resume', { kind: 'tinted small', icon: 'play' }) : button('Starten', 'start', { v: p.id, kind: (a ? '' : 'tinted ') + 'small', icon: 'play', off: !!a || !p.ex.length })}</div></article>`;
}

/** A run is a session of kind "run" with km and no exercises. */
export function runPlanCard() {
  const a = activeWorkout(),
    on = a?.kind === 'run',
    l = sortedRuns()[0];
  return `<article class="card plan" data-k="run"><div class="row"><h3 class="grow">Laufen</h3>${on ? badge('Läuft') : nextTag('run')}<span class="lead">${iconSvg('shoe', 23)}</span></div>
    <p class="names">${l ? `Zuletzt ${relativeDayLower(l.date)}: ${runLabel(l)}` : 'Zeit stoppen und danach die Strecke eintragen'}</p>
    <div class="row foot">${button('Eintragen', 'radd', { kind: 'small' })}<span class="grow"></span>${on ? button('Weiter', 'resume', { kind: 'tinted small', icon: 'play' }) : button('Starten', 'run', { kind: (a ? '' : 'tinted ') + 'small', icon: 'play', off: !!a })}</div></article>`;
}

export function runStatsCard() {
  const R = sortedRuns().map((s) => ({ ...s, km: s.km ?? 0 })).filter((s) => s.km),
    t = isoDate(),
    sum = (L: { km: number }[]) => L.reduce((a, s) => a + s.km, 0),
    D7 = Array.from({ length: 7 }, (_, i) => addDays(mondayOf(t), (i - 6) * 7)).map((w): [string, number] => [
      w,
      sum(R.filter((s) => mondayOf(s.date) === w)),
    ]),
    max = Math.max(...D7.map((x) => x[1])),
    P = R.filter((s) => s.km >= 1).map((s) => paceOf(secondsOf(s), s.km));
  if (!R.length) return '';
  return `<section class="card stack"><div class="row"><h3 class="grow">Laufen</h3><span class="muted small">km je Woche</span></div>
    ${max ? `<div class="bars weeks num" role="img" aria-label="Kilometer je Woche: ${D7.map(([w, k]) => `ab ${formatDay(w, { day: 'numeric', month: 'long' })} ${formatNumber(k, 1)}`).join(', ')}">${D7.map(([w, k], i) => `<span class="${k ? 'on' : ''}${i === 6 ? ' now' : ''}">${k ? `<b>${formatNumber(k, 1)}</b>` : ''}<i style="height:${Math.round((k / max) * 84)}px"></i><small>${parseDate(w).getDate()}.${parseDate(w).getMonth() + 1}.</small></span>`).join('')}</div>` : ''}
    ${statTiles([
      ['km diesen Monat', formatNumber(sum(R.filter((s) => s.date.slice(0, 7) === t.slice(0, 7))), 1)],
      ['km am Stück', formatNumber(Math.max(...R.map((s) => s.km)), 1)],
      ['Bestes Tempo', P.length ? minSec(Math.min(...P)) : '–'],
    ])}</section>`;
}

export function trainingView() {
  const P = sortedPlans(),
    { up } = trainingTurns(),
    C = P.length
      ? [
          ...up.map((id) => (id === 'run' ? runPlanCard() : P.filter((p) => p.id === id).map(planCard).join(''))),
          ...P.filter((p) => !up.includes(p.id)).map(planCard),
        ]
      : [],
    lone = !C.length || !up.includes('run'),
    L = sortedSessions(),
    a = activeWorkout(),
    n = trainingsThisWeek(),
    g = weekGoal(),
    K = strengthProgress(addDays(isoDate(), -90))
      .filter((x) => x.a.length > 1)
      .slice(0, 5),
    shown = L.slice(0, ui.more || 6);
  return (
    pageHead(
      'Training',
      g && n < g
        ? `${n} von ${countLabel(g, 'Training', 'Trainings')} diese Woche`
        : n
          ? countLabel(n, 'Training', 'Trainings') + ' diese Woche' + (g ? ', Ziel geschafft' : '')
          : 'Diese Woche noch kein Training',
    ) +
    `<div class="pages">
  ${a ? statusCard() : ''}
  <section>${sectionHead('Deine Pläne', P.length ? `<div class="row">${button('Reihenfolge', 'order', { kind: 'plain' })}${iconButton('plus', 'plan', 'Neuer Plan', { v: '' })}</div>` : button('Neuer Plan', 'plan', { v: '', kind: 'plain', icon: 'plus' }))}
    ${
      C.length
        ? `<div class="plans${C.length > 4 ? ' three' : ''}" style="--n:${C.length === 4 ? 2 : Math.min(3, C.length)}">${C.join('')}</div>`
        : `<div class="card stack"><p>Leg einen eigenen Plan an oder nimm eine Vorlage. Die Gewichte trägst du beim ersten Training ein, alles andere kannst du jederzeit ändern.</p><div class="chips">${button('Push, Pull, Beine', 'tpl', { v: 'ppl', kind: 'primary' })}${button('Ganzkörper', 'tpl', { v: 'full', kind: 'tinted' })}</div></div>`
    }
    ${lone || !a ? `<div class="plans more" style="--n:${lone && !a ? 2 : 1}">${lone ? runPlanCard() : ''}${a ? '' : `<button type="button" class="card row"${actionAttr('start', '')}><span class="lead">${iconSvg('plus', 20)}</span><span class="grow"><b>Freies Training</b><br><span class="small muted">Ohne Plan starten, Übungen unterwegs hinzufügen</span></span><span class="muted">${iconSvg('right', 18)}</span></button>`}</div>` : ''}</section>
  <section>${sectionHead('Verlauf')}
    ${
      L.length
        ? `<div class="columns"><div class="columns-side${K.length || sortedRuns().length ? '' : ' hold'}">${trainingCalendar()}${runStatsCard()}
      ${K.length ? `<section class="card"><div class="row"><h3 class="grow">Kraftentwicklung</h3><span class="muted small">Letzte 90 Tage</span></div><ul class="list strength" style="margin-top:6px">${K.map(strengthRow).join('')}</ul></section>` : ''}</div>
      <div><section class="card"><h3>Letzte Trainings</h3><ul class="list" style="margin-top:6px">${shown.map(sessionRow).join('')}</ul></section>${L.length > shown.length ? `<div style="margin-top:12px">${button('Ältere anzeigen', 'more', { kind: 'raised wide' })}</div>` : ''}</div></div>`
        : `<div class="card"><p class="muted">Sobald du dein erstes Training beendet hast, siehst du hier im Kalender, wann du trainiert hast.</p></div>`
    }</section></div>`
  );
}
