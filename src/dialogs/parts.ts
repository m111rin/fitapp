import {
  draftKm,
  draftSeconds,
  draftTimes,
  paceOf,
  type RunDraft,
  runRecords,
  secondsOf,
  sortedRuns,
} from '../domain/runs';
import { findById } from '../lib/dom';
import { formatNumber, minSec } from '../lib/format';
import { esc } from '../lib/html';
import { button, field, iconButton, stepper } from '../ui/components';
import { iconSvg } from '../ui/icons';
import { type ExerciseDraft, ui } from '../ui/state';

export const ERROR_LINE = '<p id="err" class="error" role="alert" hidden></p>';

export const sheetLayout = (title: string, body: string, foot = '') =>
  `<header class="sheet-head"><h2 class="grow" id="dlg-title">${title}</h2>${iconButton('x', 'close', 'Schließen')}</header><div class="sheet-body">${body}${foot ? '' : ERROR_LINE}</div>${foot ? `<footer class="sheet-foot">${ERROR_LINE}${foot}</footer>` : ''}`;

export const submitButton = (t: string) => button(t, '', { kind: 'primary wide', type: 'submit' });

export const dangerButton = (t: string, a: string) => button(t, a, { kind: 'danger wide', icon: 'trash' });

export const labeledField = (t: string, x: string) => `<div class="field"><span>${t}</span>${x}</div>`;

export const exerciseForm = (
  x: ExerciseDraft,
) => `${field('Übung', `<input id="xn" data-i="d.x.name" list="names" autocomplete="off" maxlength="60" value="${esc(x.name)}" placeholder="z. B. Bankdrücken">`)}
 <div class="two">${labeledField('Sätze', stepper('d.x.sets', x.sets, 'Sätze'))}${labeledField('Pause in Sek.', stepper('d.x.rest', x.rest, 'Pause in Sekunden'))}</div>
 <div class="two">${labeledField('Wdh. von', stepper('d.x.reps', x.reps, 'Wiederholungen von'))}${labeledField('Wdh. bis', stepper('d.x.to', x.to || '', 'Wiederholungen bis', '–'))}</div>
 <div class="two">${labeledField('Gewicht in kg', stepper('d.x.weight', x.weight, 'Gewicht in kg', 'offen'))}${field('Schritt in kg', `<span class="select"><select id="xs" data-i="d.x.step" aria-label="Schritt beim Gewicht in kg">${[0.5, 1, 1.25, 2, 2.5, 5, 10].map((v) => `<option value="${v}" ${Number(x.step) === v ? 'selected' : ''}>${formatNumber(v)} kg</option>`).join('')}</select>${iconSvg('down', 18)}</span>`)}</div>
 <p class="small muted">Lass „bis“ leer, wenn es immer gleich viele Wiederholungen sind. Ohne Zusatzgewicht, z. B. bei Klimmzügen, trägst du 0 kg ein.</p>`;

export const paceSummary = (d: RunDraft) => {
  const k = draftKm(d),
    t = draftSeconds(d),
    { start } = draftTimes(d),
    r =
      k && t
        ? runRecords(
            k,
            paceOf(t, k),
            sortedRuns()
              .flatMap((s) =>
                s.km && s.id !== d.id && s.start < start ? [{ km: s.km, p: paceOf(secondsOf(s), s.km) }] : [],
              ),
          )
        : [];
  return `<span class="small muted">Dein Tempo</span><b class="num">${k && t ? minSec(paceOf(t, k)) + ' min/km' : k ? 'Zeit fehlt noch' : 'Strecke fehlt noch'}</b>${r.map((x) => `<span class="small won">${iconSvg('trophy', 17)}${x}</span>`).join('')}`;
};

export const updatePace = () => {
  const pace = findById('pace');
  if (pace && ui.draft?.type === 'run') pace.innerHTML = paceSummary(ui.draft);
};
