import type { Todo } from '../data/types';
import { activeWorkout, store } from '../data/store';
import { chapterName, chapterOf, currentLevel, dayGoal, pointsState, progressCounts, rewardAt } from '../domain/points';
import { dayStreak } from '../domain/streak';
import { currentChain, longestChain } from '../domain/todos';
import { formatDay, isoDate, relativeDayLower, WEEKDAYS } from '../lib/dates';
import { countLabel, formatNumber } from '../lib/format';
import { esc } from '../lib/html';
import { Cat } from '../ui/cat';
import {
  actionAttr,
  button,
  catImage,
  catLook,
  countRow,
  field,
  monthGrid,
  monthHead,
  progressRing,
  segmented,
} from '../ui/components';
import { iconSvg } from '../ui/icons';
import type { DraftOf } from '../ui/state';
import { weekRow } from '../views/today/header';
import { todayStepsPanel } from '../views/today/steps';
import { dangerButton, labeledField, sheetLayout, submitButton } from './parts';

export function todoDialog(d: DraftOf<'todo'>) {
  const t = isoDate(),
    L = Object.keys(d.log)
      .filter((x) => d.log[x])
      .sort(),
    first = (L[0] && L[0] < isoDate(new Date(d.c)) ? L[0] : isoDate(new Date(d.c))).slice(0, 7),
    m = d.m || t.slice(0, 7),
    n = L.filter((x) => x.slice(0, 7) === m).length,
    todo: Todo = { t: d.t, c: d.c, d: null, r: d.r, log: d.log };
  return sheetLayout(
    'To-do ändern',
    `${field('Was nimmst du dir vor?', `<input id="tt" data-i="d.t" autocomplete="off" maxlength="140" value="${esc(d.t)}">`)}${segmented(
      'tkind',
      [
        ['', 'Einmalig'],
        ['1', 'Jeden Tag'],
      ],
      d.r ? '1' : '',
      'Wie oft',
    )}
   ${
     d.r
       ? `${labeledField('An diesen Tagen', `<div class="wdays">${WEEKDAYS.map((w, i) => `<button type="button"${actionAttr('twd', i + 1)} aria-pressed="${d.r.includes(String(i + 1))}">${w}</button>`).join('')}</div>`)}
   ${monthHead(m, first, n ? countLabel(n, 'Tag', 'Tage') + ' geschafft' : 'Noch kein Tag geschafft', 'tmon')}
   <div>${monthGrid(m, 'Geschaffte Tage', (x, i) => (x > t ? `<span class="later" aria-hidden="true"><i>${i}</i></span>` : `<button type="button" class="${d.log[x] ? 'on' : ''}${x === t ? ' now' : ''}"${actionAttr('tday', x)} aria-pressed="${!!d.log[x]}" aria-label="${formatDay(x)}"><i>${i}</i></button>`))}<p class="small muted" style="margin-top:6px">Vergessen abzuhaken? Tipp einfach auf den Tag.</p></div>
   ${countRow('Tage in Folge', 'Längste Serie: ' + longestChain(todo), currentChain(todo))}`
       : ''
   }`,
    submitButton('Speichern') + dangerButton('To-do löschen', 'tdel'),
  );
}

export function rewardDialog(d: DraftOf<'rew'> | DraftOf<'up'>) {
  return d.m <= currentLevel().n && rewardAt(d.m).t && !(d.type === 'rew' && d.edit)
    ? sheetLayout(
        'Belohnung für Level ' + d.m,
        `<div class="loot"><span class="chest">${iconSvg('gift', 28)}</span><p class="grow"><b>${esc(rewardAt(d.m).t)}</b><span class="small muted">${rewardAt(d.m).d ? 'Eingelöst ' + relativeDayLower(rewardAt(d.m).d ?? '') : 'Hast du dir verdient. Gönn es dir!'}</span></p></div>`,
        (rewardAt(d.m).d
          ? button('Schließen', 'close', { kind: 'primary wide' })
          : button('Habe ich eingelöst', 'rdone', { v: d.m, kind: 'primary wide', icon: 'check' })) +
          button('Text ändern', 'redit', { kind: 'wide' }),
      )
    : sheetLayout(
        'Belohnung für Level ' + d.m,
        `${field('Was gönnst du dir?', `<input id="rt" data-i="d.t" autocomplete="off" maxlength="80" value="${esc(d.t)}" placeholder="z. B. einen Kinoabend">`)}<p class="small muted">Etwas, worauf du dich wirklich freust.</p>`,
        submitButton('Speichern'),
      );
}

export function resetDialog(d: DraftOf<'reset'>) {
  const n = progressCounts(),
    row = (k: 'tr' | 'we' | 'fo' | 'td', t: string, x: string) =>
      x
        ? `<li><label class="list-row"><span class="grow"><b>${t}</b><span class="small muted">${x}</span></span><input class="switch" id="rs-${k}" type="checkbox" role="switch" data-i="d.${k}" ${d[k] ? 'checked' : ''}></label></li>`
        : '';
  const L =
    row(
      'tr',
      'Trainings',
      [n.tr ? countLabel(n.tr, 'Training', 'Trainings') : '', activeWorkout() ? 'das laufende' : '']
        .filter(Boolean)
        .join(' und '),
    ) +
    row('we', 'Gewicht', !n.we ? '' : countLabel(n.we, 'Eintrag', 'Einträge')) +
    row('fo', 'Essen', !n.fo ? '' : countLabel(n.fo, 'Eintrag', 'Einträge')) +
    row('td', 'Abgehakte To-dos', !n.td ? '' : countLabel(n.td, 'Haken', 'Haken'));
  return sheetLayout(
    'Neu anfangen?',
    `<p>Level, Punkte und Serie gehen auf null.${L ? ' Das wird dabei gelöscht:' : ''}</p>${L ? `<ul class="list">${L}</ul>` : ''}<p class="small muted">Pläne, Ziele, offene To-dos, Favoriten und deine Katze bleiben.${L ? ' Schalte aus, was du behalten willst.' : ''}</p>`,
    submitButton('Auf null setzen') + button('Abbrechen', 'close', { kind: 'wide' }),
  );
}

export function stepsDialog() {
  return sheetLayout(
    'Heute',
    `<p class="muted" style="margin-top:-14px">${formatDay(isoDate())}</p><div>${todayStepsPanel()}</div>`,
  );
}

export function catDialog(d: DraftOf<'cat'>) {
  const n = currentLevel().n,
    look = { n: d.n, f: d.f, x: d.x },
    gear: [string, string, number][] = [['', 'Ohne', 0], ...Cat.GEAR];
  return sheetLayout(
    'Deine Katze',
    `<div class="cat-view">${catImage('froh', 5, look)}</div>
   ${field('Name', `<input id="cn" data-i="d.n" autocomplete="off" maxlength="20" value="${esc(d.n)}" placeholder="z. B. Momo">`)}
   ${labeledField(
     'Fell',
     `<div class="dots furs">${Object.entries(Cat.FUR)
       .map(
         ([k, f]) =>
           `<button type="button" class="dot"${actionAttr('cfur', k)} style="--c:${f[2]}" aria-label="${f[0]}" title="${f[0]}" aria-pressed="${k === d.f}"></button>`,
       )
       .join('')}</div>`,
   )}
   ${labeledField('Zubehör', `<div class="gears">${gear.map(([k, t, m]) => `<button type="button"${actionAttr('cgear', k)} aria-pressed="${d.x === k}"${m > n ? ' disabled' : ''}>${catImage('sitz', 2, { ...look, x: k })}<span>${t}</span>${m > n ? `<small class="num">${iconSvg('lock', 13)}Level ${m}</small>` : ''}</button>`).join('')}</div>`)}`,
    submitButton('Speichern'),
  );
}

export function dayGoalDialog() {
  const s = dayStreak(),
    box = store.one.xp?.box?.[isoDate()];
  return sheetLayout(
    'Tagesziel geschafft',
    `<div class="cheer warm"><div class="big-flame">${catImage('froh', 4)}<p class="row">${iconSvg('flame', 46)}<b class="num">${s.n}</b></p><span class="muted">${s.n === 1 ? 'Tag geschafft' : 'Tage in Folge'}</span></div>${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join('')}</div>${weekRow()}
   <div class="loot${box ? ' won' : ''}"><span class="chest">${iconSvg(box ? 'chestopen' : 'chest', 28)}</span><p class="grow">${box ? `<b>+${box} Extrapunkte</b><span class="small muted">${box > 29 ? 'Volltreffer aus deiner Tagestruhe' : 'Aus deiner Tagestruhe'}</span>` : '<b>Deine Tagestruhe</b><span class="small muted">Wie viele Extrapunkte sind drin?</span>'}</p></div>`,
    box
      ? button('Weiter', 'close', { kind: 'primary wide' })
      : button('Truhe öffnen', 'box', { kind: 'primary wide', icon: 'chest' }) +
          button('Später', 'close', { kind: 'wide' }),
  );
}

export function streakDialog(d: DraftOf<'serie'>) {
  const s = dayStreak(),
    t = isoDate(),
    L = Object.keys(s.D).sort(),
    first = (L[0] || t).slice(0, 7),
    m = d.m || t.slice(0, 7),
    n = L.filter((x) => x.slice(0, 7) === m && s.D[x] === 'on').length;
  return sheetLayout(
    'Deine Serie',
    `<div class="row"><div class="big-flame" style="grid-auto-flow:column;align-items:center;gap:10px">${iconSvg('flame', 44)}<b class="num" style="font-size:44px">${s.n}</b></div><p class="grow"><b>${s.n === 1 ? 'Tag' : 'Tage'} in Folge</b><br><span class="small muted">${s.lit ? 'Heute ist geschafft.' : `Heute fehlen noch ${dayGoal() - pointsState().today} Punkte.`}</span></p></div>${weekRow()}
   <div class="loot">${iconSvg('shield', 28)}<p class="grow"><b>${s.free} ${s.free === 1 ? 'Pausentag' : 'Pausentage'}</b><span class="small muted">Verpasst du einen Tag, rettet ein Pausentag deine Serie. Alle 7 Tage kommt einer dazu, höchstens zwei.</span></p></div>
   ${monthHead(m, first, n ? countLabel(n, 'Tag', 'Tage') + ' geschafft' : 'Noch kein Tag geschafft', 'smon')}
   ${monthGrid(m, 'Geschaffte Tage', (x, i) => `<span class="${s.D[x] || (x > t ? 'later' : '')}${x === t ? ' now' : ''}"${s.D[x] ? ` aria-label="${formatDay(x)} ${s.D[x] === 'on' ? 'geschafft' : 'Pausentag'}"` : ' aria-hidden="true"'}><i>${i}</i></span>`).replace('class="cal', 'class="cal warm')}
   ${countRow('Längste Serie', 'Am Stück, Pausentage nicht mitgezählt', s.best)}`,
  );
}

export function levelUpDialog(d: DraftOf<'up'>) {
  const z = d.m && rewardAt(d.m).t,
    l = currentLevel();
  return sheetLayout(
    `Level ${d.n} geschafft`,
    `<div class="cheer">${catImage('froh', 4)}${progressRing(1, `<b>${d.n}</b><span class="muted small">Level</span>`, 'l')}${Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30}deg"></i>`).join('')}</div>
   <p style="text-align:center">${chapterOf(d.n) !== chapterOf(d.was) ? `Kapitel ${chapterOf(d.n) + 1} beginnt: <b>${chapterName(chapterOf(d.n))}</b>` : `Weiter so. Noch ${formatNumber(l.need - l.have, 0)} Punkte bis Level ${l.n + 1}.`}</p>
   ${d.g ? `<div class="row prize">${catImage('sitz', 2)}<p class="grow"><span class="small muted">Neu für ${esc(catLook().n) || 'deine Katze'}</span><b>${d.g}</b></p></div>` : ''}
   ${!d.m ? '' : z ? `<div class="row prize"><span class="lead">${iconSvg('gift', 20)}</span><p class="grow"><span class="small muted">Deine Belohnung</span><b>${esc(z)}</b></p></div>` : field('Zeit für eine Belohnung. Was gönnst du dir?', `<input id="rt" data-i="d.t" autocomplete="off" maxlength="80" value="${esc(d.t)}" placeholder="z. B. einen Kinoabend">`)}`,
    d.m && !z
      ? submitButton('Merken') + button('Später', 'close', { kind: 'wide' })
      : button('Weiter', 'close', { kind: 'primary wide' }),
  );
}
