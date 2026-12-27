import { requireWorkout } from '../data/store';
import type { ActiveWorkout } from '../data/types';
import { runLabel, runSeconds, sortedRuns } from '../domain/runs';
import { elapsedLabel, firstOpenSet, lastSets } from '../domain/sessions';
import { relativeDayLower } from '../lib/dates';
import { clockText, countLabel, minSec, repRange, setLabel } from '../lib/format';
import { esc } from '../lib/html';
import { actionAttr, button, dial, iconButton, setTrack, topBar } from '../ui/components';
import { iconSvg } from '../ui/icons';
import { ui } from '../ui/state';

export function runView(a: ActiveWorkout) {
  const on = !!a.from,
    l = sortedRuns()[0];
  return `<div class="narrow">${topBar('Laufen', { back: 'leave', label: 'Zur Übersicht' })}<div class="stack" style="margin-top:12px"><section class="card run-card"><div class="runway${on ? '' : ' still'}"><div class="runner" data-own></div></div>
    <p class="run-time num" role="timer" data-run>${clockText(runSeconds(a))}</p><p class="muted">${on ? 'Dein Lauf läuft' : 'Pause'}</p>
    <div class="two">${button(on ? 'Pause' : 'Weiter', 'pause', { kind: 'wide', icon: on ? 'pause' : 'play' })}${button('Beenden', 'finish', { kind: 'primary wide' })}</div></section>
    <p class="mutedb small" style="padding-inline:6px">${l ? `Zuletzt ${relativeDayLower(l.date)}: ${runLabel(l)}.<br>` : ''}Du kannst das Handy sperren, die Zeit läuft weiter. Die Strecke trägst du am Ende ein.</p></div></div>`;
}

export function workoutView() {
  const a = requireWorkout();
  if (a.kind === 'run') return runView(a);
  if (!ui.cur || !a.ex[ui.cur[0]]?.sets[ui.cur[1]]) ui.cur = firstOpenSet(a);
  const all = a.ex.flatMap((e) => e.sets),
    done = all.filter((s) => s.done).length;
  return `<div class="narrow">${topBar(esc(a.name), { back: 'leave', label: 'Zur Übersicht', sub: `${done} von ${countLabel(all.length, 'Satz', 'Sätzen')}, <span data-elapsed>${elapsedLabel(a)}</span>`, end: button('Beenden', 'finish', { kind: 'tinted small' }), below: a.ex.length ? setTrack(a.ex) : '' })}
  <div class="stack" style="gap:var(--gap);margin-top:12px">
  ${
    a.ex
      .map((e, i) => {
        const L = lastSets(e.name);
        return `<section class="card exercise" id="ex${i}"><div class="row top"><div class="grow"><h3>${esc(e.name)}</h3><p class="small muted">${countLabel(e.sets.length, 'Satz', 'Sätze')}, ${minSec(e.rest)} Pause</p></div>${iconButton('dots', 'exmenu', e.name + ' ändern', { v: i })}</div><ol class="list">
    ${e.sets
      .map((s, j) => {
        const l = L && (L[j] || L.at(-1)),
          plan = s.pr ? 'Plan ' + setLabel({ r: repRange(s.pr, s.pm), w: s.pw }) : '',
          lt = l ? 'Zuletzt ' + setLabel(l) : '';
        if (ui.cur && ui.cur[0] === i && ui.cur[1] === j)
          return `<li class="current" id="cur"><div class="row top"><b class="grow">Satz ${j + 1}</b><span class="small muted end">${[plan, lt].filter(Boolean).join('<br>')}</span></div><div class="two" style="gap:8px">${dial('s.r', s.r, 'Wdh.', 'Wiederholungen')}${dial('s.w', s.w, 'Gewicht in kg', 'Gewicht in kg', 'offen')}</div>${button(s.done ? 'Korrigieren' : 'Satz geschafft', 'check', { kind: 'primary wide', icon: 'check' })}${s.done ? button('Doch nicht geschafft', 'uncheck', { kind: 'plain' }) : ''}</li>`;
        return `<li><button type="button" class="set-row${s.done ? ' done' : ''}${ui.freshSet === i + '-' + j ? ' new' : ''}"${actionAttr('cur', i + ',' + j)} aria-label="Satz ${j + 1}, ${setLabel(s)}${s.done ? ', geschafft' : ''}"><i>${s.done ? iconSvg('check', 17) : j + 1}</i><span class="grow small muted">${s.done ? plan : lt || 'Satz ' + (j + 1)}</span><b class="num">${setLabel(s)}</b></button></li>`;
      })
      .join('')}</ol>
    ${button('Satz hinzufügen', 'addset', { v: i, kind: 'plain', icon: 'plus' })}</section>`;
      })
      .join('') || '<div class="card"><p class="muted">Füge deine erste Übung hinzu, dann geht es los.</p></div>'
  }
  ${button('Übung hinzufügen', 'wex', { kind: 'raised wide', icon: 'plus' })}${done && done === all.length ? button('Training beenden', 'finish', { kind: 'primary wide' }) : ''}</div></div>`;
}
