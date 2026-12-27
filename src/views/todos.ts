import { dailyTodos, doneTodayCount, doneTodos, isDoneOn, isDueOn, openTodos } from '../domain/todos';
import { isoDate } from '../lib/dates';
import { esc } from '../lib/html';
import { button, pageHead, sectionHead, segmented } from '../ui/components';
import { iconSvg } from '../ui/icons';
import { todoRow } from '../ui/rows';
import { ui } from '../ui/state';

export function todosView() {
  const D = dailyTodos(),
    due = D.filter((x) => isDoneOn(x) || isDueOn(x, isoDate())),
    open = openTodos().filter((x) => !x.r),
    done = doneTodos(),
    d = doneTodayCount(),
    left = openTodos().filter((x) => !isDoneOn(x)).length,
    show = done.slice(0, ui.tmore || 8);
  return (
    pageHead(
      'To-dos',
      [left ? left + ' offen' : '', d ? d + ' heute erledigt' : ''].filter(Boolean).join(', ') ||
        'Nimm dir etwas vor und hak es ab',
    ) +
    `<div class="columns"><div class="column">
  <form id="tf" class="card quick"><div class="entry"><input id="tn" data-i="td" autocomplete="off" maxlength="140" enterkeyhint="done" value="${esc(ui.td)}" placeholder="Was nimmst du dir vor?" aria-label="Neues To-do"><button type="submit" class="btn primary" aria-label="Hinzufügen">${iconSvg('plus', 22)}</button></div>${segmented(
    'tr',
    [
      ['', 'Einmalig'],
      ['1', 'Jeden Tag'],
    ],
    ui.tr,
    'Wie oft',
  )}</form>
  ${D.length ? `<section>${sectionHead('Jeden Tag', due.length ? `<span class="mutedb small num">${due.filter((x) => isDoneOn(x)).length} von ${due.length} geschafft</span>` : '')}<ul class="card list list-card">${D.map((x) => todoRow(x, true)).join('')}</ul></section>` : ''}
  ${open.length ? `<section>${D.length ? sectionHead('Einmalig') : ''}<ul class="card list list-card">${open.map((x) => todoRow(x, true)).join('')}</ul></section>` : D.length ? '' : `<div class="card"><p class="muted">${done.length ? 'Alles erledigt. Neue Punkte fügst du oben hinzu.' : 'Deine Liste ist noch leer. Schreib oben auf, was du dir vornimmst, und hak es ab, sobald es geschafft ist.'}</p></div>`}
  </div><div class="column"><section${done.length ? '' : ' class="wide-only"'}>${sectionHead('Erledigt', done.length ? button('Leeren', 'tclear', { kind: 'plain' }) : '')}
  ${done.length ? `<ul class="card list list-card">${show.map((x) => todoRow(x, true)).join('')}</ul>${done.length > show.length ? `<div style="margin-top:12px">${button('Ältere anzeigen', 'tmore', { kind: 'raised wide' })}</div>` : ''}` : '<div class="card"><p class="muted">Was du abhakst, landet hier.</p></div>'}</section></div></div>`
  );
}
