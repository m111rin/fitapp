import { sortedPlans, trainingName } from '../domain/plans';
import { allRecords } from '../domain/records';
import { lastKm } from '../domain/runs';
import { doneSets, exerciseHistory, type Lift, minutesOf, oneRepMax, sortedSessions, strengthOf } from '../domain/sessions';
import { formatDay, isoDate, relativeDay } from '../lib/dates';
import {
  countLabel,
  formatDurationShort,
  formatNumber,
  minSec,
  nameKey,
  parseNumber,
  repRange,
  setLabel,
  weightLabel,
  withComma,
} from '../lib/format';
import { esc } from '../lib/html';
import { actionAttr, badge, button, field, iconButton, statTiles, stepper } from '../ui/components';
import { iconSvg } from '../ui/icons';
import { sessionRow } from '../ui/rows';
import type { DraftOf } from '../ui/state';
import { dangerButton, exerciseForm, labeledField, paceSummary, sheetLayout, submitButton } from './parts';

export function planDialog(d: DraftOf<'plan'>) {
  return d.x
    ? sheetLayout(
        d.xi == null ? 'Übung hinzufügen' : 'Übung ändern',
        exerciseForm(d.x),
        submitButton(d.xi == null ? 'Hinzufügen' : 'Übernehmen') + button('Zurück zum Plan', 'xback', { kind: 'wide' }),
      )
    : sheetLayout(
        d.id ? 'Plan bearbeiten' : 'Neuer Plan',
        `${field('Name', `<input id="pn" data-i="d.name" autocomplete="off" maxlength="40" value="${esc(d.name)}" placeholder="z. B. Push">`)}
   <div>${d.ex.length ? `<ul class="list">${d.ex.map((e, i) => `<li class="row" style="gap:6px"><button type="button" class="list-row grow"${actionAttr('xedit', i)} aria-label="${esc(e.name)} ändern"><span class="grow"><b>${esc(e.name)}</b><span class="small muted">${e.sets} × ${repRange(e.reps, e.to)}, ${weightLabel(e.weight)}, ${minSec(e.rest)} Pause</span></span></button>${iconButton('up', 'xup', e.name + ' nach oben', { v: i, off: !i })}${iconButton('trash', 'xdel', e.name + ' entfernen', { v: i })}</li>`).join('')}</ul>` : '<p class="muted">Noch keine Übungen im Plan.</p>'}</div>
   ${button('Übung hinzufügen', 'xnew', { kind: 'tinted wide', icon: 'plus' })}`,
        submitButton('Plan speichern') + (d.id ? dangerButton('Plan löschen', 'pdel') : ''),
      );
}

export function liveExerciseDialog(d: DraftOf<'wex'>) {
  return sheetLayout(
    d.xi == null ? 'Übung hinzufügen' : 'Übung ändern',
    exerciseForm(d.x),
    submitButton(d.xi == null ? 'Hinzufügen' : 'Übernehmen') +
      (d.xi == null ? '' : dangerButton('Aus diesem Training entfernen', 'wexdel')),
  );
}

export function finishDialog(d: DraftOf<'finish'>) {
  return sheetLayout(
    'Training beenden?',
    `${statTiles([
      ['von ' + d.tot + ' Sätzen', d.dn],
      ['kg bewegt', formatNumber(d.vol, 0)],
      ['Dauer', formatDurationShort(d.min || 1)],
    ])}
   ${d.rec?.length ? `<div class="stack tight"><p class="row" style="gap:8px;color:var(--acct)">${iconSvg('trophy', 20)}<b>${countLabel(d.rec.length, 'neuer Bestwert', 'neue Bestwerte')}</b></p>${d.rec.map((r) => `<p class="muted">${esc(r.name)}: ${setLabel(r)}</p>`).join('')}</div>` : ''}
   ${d.up.length ? `<label class="row top"><span class="grow"><b>Neue Gewichte in den Plan übernehmen</b><br><span class="muted small">${d.up.map((u) => `${esc(u.name)}: ${u.from == null ? '' : formatNumber(u.from) + ' auf '}${formatNumber(u.to)} kg${u.top ? `, weil du in jedem Satz ${u.top} geschafft hast` : ''}`).join('<br>')}</span></span><input class="switch" id="up" type="checkbox" role="switch" data-i="d.take" ${d.take ? 'checked' : ''}></label>` : ''}`,
    (d.dn ? submitButton('Training speichern') : '') +
      button('Weiter trainieren', 'close', { kind: 'wide' }) +
      dangerButton('Training verwerfen', 'discard'),
  );
}

export function sessionDialog(d: DraftOf<'sess'>) {
  const r = allRecords().r[d.id] || [];
  return sheetLayout(
    esc(d.s.name),
    `<p class="muted" style="margin-top:-10px">${formatDay(d.s.date)}</p>${statTiles([
      ['Sätze', doneSets(d.s).length],
      [
        'kg bewegt',
        formatNumber(
          doneSets(d.s).reduce((a, x) => a + (parseNumber(x.r) || 0) * (parseNumber(x.w) || 0), 0),
          0,
        ),
      ],
      ['Minuten', formatNumber(minutesOf(d.s), 0)],
    ])}
   ${d.s.ex.map((e, i) => (e.sets.some((s) => s.done) ? `<div class="stack tight"><div class="row"><h3 class="grow">${esc(e.name)}</h3>${r.includes(e.name) ? badge('Bestwert', 'trophy') : ''}</div>${e.sets.map((s, j) => (s.done ? `<div class="row" style="gap:8px"><span class="muted small" style="width:48px">Satz ${j + 1}</span><label class="field grow" style="gap:0"><input id="e${i}-${j}r" data-i="d.s.ex.${i}.sets.${j}.r" inputmode="numeric" autocomplete="off" value="${esc(s.r)}" aria-label="Wiederholungen"></label><span class="muted">×</span><label class="field grow" style="gap:0"><input id="e${i}-${j}w" data-i="d.s.ex.${i}.sets.${j}.w" inputmode="decimal" autocomplete="off" value="${esc(withComma(s.w ?? 0))}" aria-label="Gewicht in kg"></label><span class="muted small">kg</span></div>` : '')).join('')}</div>` : '')).join('')}${field('Dauer in Minuten', `<input id="sdur" data-i="d.min" inputmode="numeric" autocomplete="off" value="${esc(d.min)}">`)}`,
    submitButton('Änderungen speichern') + dangerButton('Training löschen', 'sdel'),
  );
}

export function exerciseDialog(d: DraftOf<'ex'>) {
  const x = exerciseHistory(d.name),
    b = x.a.reduce<Lift | null>((m, y) => (!m || strengthOf(y) > strengthOf(m) ? y : m), null),
    L = sortedSessions()
      .flatMap((s) => {
        const e = s.ex.find((e) => nameKey(e.name) === nameKey(d.name) && e.sets.some((q) => q.done));
        return e ? [{ d: s.date, e }] : [];
      })
      .slice(0, 8);
  return sheetLayout(
    esc(d.name),
    `${
      b
        ? statTiles([
            ...((x.w
              ? [
                  [`Bestwert mit ${b.r} Wdh.`, formatNumber(b.w || 0) + ' kg'],
                  ['Maximum, geschätzt', formatNumber(oneRepMax(b), 0) + ' kg'],
                ]
              : [['Wdh. höchstens', b.r]]) as [string, string | number][]),
            [x.a.length === 1 ? 'Trainingstag' : 'Trainingstage', x.a.length],
          ])
        : ''
    }
   ${x.a.length > 1 ? '<div><svg class="chart" id="xch" data-own role="img" aria-label="Verlauf dieser Übung. Alle Werte stehen darunter."></svg><p class="muted small" id="xch-tip" style="margin-top:6px"></p></div>' : ''}
   <ul class="list">${L.map((y) => {
     const q = y.e.sets.filter((s) => s.done),
       same = q.every((s) => s.w === q[0].w);
     return `<li class="list-row"><span class="grow muted">${relativeDay(y.d)}</span><span class="end num">${same ? q.map((s) => s.r).join(', ') + (q[0].w ? ` × ${formatNumber(q[0].w)} kg` : ' Wdh.') : q.map(setLabel).join('<br>')}</span></li>`;
   }).join('')}</ul>`,
  );
}

export function runDialog(d: DraftOf<'run'>) {
  return sheetLayout(
    d.id ? 'Lauf ändern' : d.live ? 'Lauf beenden?' : 'Lauf eintragen',
    `${labeledField('Strecke in km', stepper('d.km', d.km, 'Strecke in km', lastKm() ? 'zuletzt ' + withComma(lastKm()) : 'z. B. 5,0'))}
   <div class="two">${labeledField('Minuten', stepper('d.min', d.min, 'Minuten', '0'))}${labeledField('Sekunden', stepper('d.sek', d.sek, 'Sekunden', '0'))}</div>
   ${d.live ? '' : field('Tag', `<input id="rd" type="date" data-i="d.date" max="${isoDate()}" value="${esc(d.date)}">`)}
   <div class="row prize"><span class="lead">${iconSvg('shoe', 23)}</span><p class="grow" id="pace" aria-live="polite">${paceSummary(d)}</p></div>`,
    submitButton(d.id ? 'Änderungen speichern' : 'Lauf speichern') +
      (d.live
        ? button('Weiter laufen', 'close', { kind: 'wide' }) + dangerButton('Lauf verwerfen', 'discard')
        : d.id
          ? dangerButton('Lauf löschen', 'sdel')
          : ''),
  );
}

export function orderDialog(d: DraftOf<'order'>) {
  const nx = d.l.findIndex((x) => !x.d);
  return sheetLayout(
    'Reihenfolge',
    `<p class="muted" style="margin-top:-10px">Die App schlägt dir immer das nächste Training aus dieser Liste vor. Nach dem letzten geht es oben wieder los.</p>
   ${d.l.length ? `<ol class="list">${d.l.map(({ id, d: ok }, i) => `<li class="row" style="gap:6px"><button type="button" class="list-row grow"${actionAttr('onext', i)} aria-label="${i + 1}. ${esc(trainingName(id))}, ${i === nx ? 'als Nächstes dran' : 'hier weitermachen'}"><span class="pos num${ok ? ' done' : i === nx ? ' now' : ''}">${ok ? iconSvg('check', 19) : i + 1}</span><span class="grow"><b>${esc(trainingName(id))}</b>${i === nx ? '<span class="small">Als Nächstes</span>' : ''}</span></button>${iconButton('up', 'oup', trainingName(id) + ' nach oben', { v: i, off: !i })}${iconButton('x', 'odel', trainingName(id) + ' herausnehmen', { v: i })}</li>`).join('')}</ol>` : '<p class="muted">Noch kein Training in der Liste.</p>'}
   ${d.l.length < 20 ? labeledField('Hinten anhängen, auch mehrmals', `<div class="chips">${[...sortedPlans().map((p) => p.id), 'run'].map((id) => button(esc(trainingName(id)), 'oadd', { v: id, kind: 'small', icon: 'plus' })).join('')}</div>`) : ''}
   <p class="small muted">Tipp auf ein Training in der Liste, wenn es an dieser Stelle weitergehen soll.</p>`,
    submitButton('Speichern'),
  );
}

export function trainingDayDialog(d: DraftOf<'sday'>) {
  return sheetLayout(
    formatDay(d.date),
    `<ul class="list">${sortedSessions()
      .filter((s) => s.date === d.date)
      .map(sessionRow)
      .join('')}</ul>`,
  );
}
