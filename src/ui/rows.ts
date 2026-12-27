import { requireWorkout } from '../data/store';
import type { Session, Todo, WithId } from '../data/types';
import { pointsState } from '../domain/points';
import { allRecords } from '../domain/records';
import { runLabel, runSeconds } from '../domain/runs';
import {
  doneSets,
  elapsedLabel,
  type ExerciseProgress,
  firstOpenSet,
  minutesOf,
  strengthDelta,
  strengthOf,
  volumeOf,
} from '../domain/sessions';
import { currentChain, isDoneOn, isDueOn, justDone, weekdaysLabel } from '../domain/todos';
import { daysBetween, formatDay, isoDate, parseDate } from '../lib/dates';
import { clockText, countLabel, formatDuration, formatNumber, nameKey, setLabel } from '../lib/format';
import { esc } from '../lib/html';
import { actionAttr, button, iconButton, setTrack, sparkline, streakTag } from './components';
import { iconSvg } from './icons';

/** Card of the running workout. */
export function statusCard() {
  const r = requireWorkout();
  if (r.kind === 'run')
    return `<section class="card live status" aria-label="Laufender Lauf"><div class="row">${r.from ? '<span class="pulse"></span>' : ''}<b class="grow">${r.from ? 'Dein Lauf läuft' : 'Lauf pausiert'}</b></div><p class="figure num" data-run>${clockText(runSeconds(r))}</p>${button('Zum Lauf', 'resume', { kind: 'primary wide', icon: 'play' })}</section>`;
  const a = r,
    all = a.ex.flatMap((e) => e.sets),
    done = all.filter((s) => s.done).length,
    o = firstOpenSet(a),
    e = o && a.ex[o[0]];
  return `<section class="card live status" aria-label="Laufendes Training">
      <div class="row"><span class="pulse"></span><b class="grow">Training läuft</b><span class="muted small num" data-elapsed>${elapsedLabel(a)}</span></div>
      <h2>${esc(a.name)}</h2>
      ${a.ex.length ? setTrack(a.ex) : ''}
      <div class="row small"><b class="grow">${done} von ${countLabel(all.length, 'Satz', 'Sätzen')}</b><span class="muted">${formatNumber(volumeOf(a), 0)} kg bewegt</span></div>
      ${o && e ? `<p class="muted">Als Nächstes <b style="color:var(--ink)">${esc(e.name)}</b>, Satz ${o[1] + 1}</p>` : `<p class="muted">${all.length ? 'Alle Sätze sind geschafft.' : 'Füge deine erste Übung hinzu.'}</p>`}
      ${button('Weiter trainieren', 'resume', { kind: 'primary wide', icon: 'play' })}</section>`;
}

export const todoRow = (x: WithId<Todo>, edit = false) => {
  const on = isDoneOn(x),
    n = x.r ? currentChain(x) : 0,
    w = edit && x.r ? weekdaysLabel(x.r) : '',
    up = on && justDone.has(x.id) && (x.r ? 10 : pointsState().now.todo <= 5 && 5);
  return `<li class="todo${on ? ' done' : ''}${x.r ? ' daily' : ''}${x.r && !on && !isDueOn(x, isoDate()) ? ' pause' : ''}" data-k="${x.id}"><button type="button" class="list-row"${actionAttr('todo', x.id)} role="checkbox" aria-checked="${on}"${n ? ` aria-label="${esc(x.t)}, ${countLabel(n, 'Tag', 'Tage')} in Folge"` : ''}><span class="tick">${iconSvg('check', 16)}</span><span class="grow">${esc(x.t)}${w ? `<span class="small muted">${w}</span>` : ''}</span>${up ? `<span class="gain num" aria-hidden="true">+${up}</span>` : ''}${streakTag(n)}</button>${edit ? iconButton('dots', 'tedit', 'To-do ändern', { v: x.id }) : ''}</li>`;
};

/** One row of the training history. */
export const sessionRow = (s: WithId<Session>) => {
  const r = allRecords().r[s.id]?.length;
  return `<li data-k="${s.id}"><button type="button" class="list-row"${actionAttr('sess', s.id)}><span class="date"><b>${parseDate(s.date).getDate()}</b>${formatDay(s.date, { month: 'short' })}</span><span class="grow"><b>${esc(s.name)}</b><span class="small muted">${daysBetween(s.date, isoDate()) > 330 ? s.date.slice(0, 4) + ', ' : ''}${s.kind === 'run' ? runLabel(s) : `${countLabel(doneSets(s).length, 'Satz', 'Sätze')}, ${formatDuration(minutesOf(s))}`}</span></span>${r ? `<span class="award" title="${countLabel(r, 'neuer Bestwert', 'neue Bestwerte')}" aria-label="${countLabel(r, 'neuer Bestwert', 'neue Bestwerte')}">${iconSvg('trophy', 16)}${r}</span>` : ''}<span class="tail">${iconSvg('right', 18)}</span></button></li>`;
};

export const strengthRow = (x: ExerciseProgress) => {
  const b = x.a[x.a.length - 1],
    d = strengthDelta(x.a[0], b);
  return `<li data-k="${esc(nameKey(x.n))}"><button type="button" class="list-row"${actionAttr('ex', x.n)}><span class="grow"><b>${esc(x.n)}</b><span class="small muted">${setLabel(b)}</span></span>${sparkline(x.a.map(strengthOf))}<span class="delta${d.s > 0 ? ' up' : ''}">${d.t}</span></button></li>`;
};
