import { sortedFavorites } from '../domain/food';
import { isoDate } from '../lib/dates';
import { formatNumber, withComma } from '../lib/format';
import { esc } from '../lib/html';
import { actionAttr, button, field, segmented, stepper } from '../ui/components';
import { iconSvg } from '../ui/icons';
import type { DraftOf } from '../ui/state';
import { dangerButton, labeledField, sheetLayout, submitButton } from './parts';

export function weightDialog(d: DraftOf<'weight'>) {
  return sheetLayout(
    d.old ? 'Gewicht ändern' : d.date === isoDate() ? 'Gewicht eintragen' : 'Gewicht nachtragen',
    `${field('Tag', `<input id="wd" type="date" data-i="d.date" max="${isoDate()}" value="${esc(d.date)}">`)}${labeledField('Gewicht in kg', stepper('d.kg', d.kg, 'Gewicht in kg', 'z. B. 80,0'))}`,
    submitButton('Speichern') + (d.old ? dangerButton('Eintrag löschen', 'wdel') : ''),
  );
}

export function goalsDialog(d: DraftOf<'goals'>) {
  return sheetLayout(
    'Deine Ziele',
    `${labeledField('Punkte am Tag für die Serie', stepper('d.pts', d.pts, 'Punkte am Tag', '30'))}${labeledField('Trainings pro Woche', stepper('d.week', d.week, 'Trainings pro Woche', 'kein Ziel'))}<div class="two">${field('Kalorien am Tag', `<input id="gk" data-i="d.kcal" inputmode="numeric" autocomplete="off" value="${esc(d.kcal)}" placeholder="kcal">`)}${field('Protein am Tag', `<input id="gp" data-i="d.prot" inputmode="numeric" autocomplete="off" value="${esc(d.prot)}" placeholder="g">`)}</div><p class="small muted" style="margin-top:-8px">Leer lassen, wenn du kein Ziel willst.</p>${labeledField(
      'Gewicht',
      segmented(
        'gdir',
        [
          ['ab', 'Abnehmen'],
          ['halt', 'Halten'],
          ['zu', 'Zunehmen'],
        ],
        d.dir,
        'Gewichtsziel',
      ),
    )}`,
    submitButton('Ziele speichern'),
  );
}

export function foodDialog(d: DraftOf<'food'>) {
  return sheetLayout(
    d.fav ? 'Favorit ändern' : d.id ? 'Eintrag ändern' : 'Essen eintragen',
    `${field('Name', `<input id="dn" data-i="d.n" autocomplete="off" maxlength="140" value="${esc(d.n)}">`)}<div class="two">${field('Kalorien', `<input id="dk" data-i="d.k" inputmode="decimal" autocomplete="off" value="${esc(withComma(d.k))}" placeholder="kcal">`)}${field('Protein', `<input id="dp" data-i="d.p" inputmode="decimal" autocomplete="off" value="${esc(withComma(d.p))}" placeholder="g, optional">`)}</div>
   
   ${d.fav ? '' : `<label class="row"><span class="grow">Als Favorit merken</span><input class="switch" id="fv" type="checkbox" role="switch" data-i="d.star" ${d.star ? 'checked' : ''}></label>`}`,
    submitButton(d.fav || d.id ? 'Speichern' : 'Eintragen') +
      (d.fav || d.id ? dangerButton(d.fav ? 'Favorit löschen' : 'Eintrag löschen', 'fdel') : ''),
  );
}

export function favoritesDialog() {
  const F = sortedFavorites();
  return sheetLayout(
    'Favoriten',
    F.length
      ? `<ul class="list">${F.map((x) => `<li><button type="button" class="list-row"${actionAttr('favedit', x.id)}><span class="grow">${esc(x.n)}</span><span class="muted small">${formatNumber(x.k, 0)} kcal</span><span class="tail">${iconSvg('right', 18)}</span></button></li>`).join('')}</ul>`
      : '<p class="muted">Du hast noch keine Favoriten. Tipp unter „Essen“ auf einen Eintrag und schalte „Als Favorit merken“ ein.</p>',
    button('Fertig', 'close', { kind: 'wide' }),
  );
}
