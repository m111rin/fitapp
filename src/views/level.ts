import { settings, store } from '../data/store';
import { currentLevel, levelOf, nextMilestone, pointsState } from '../domain/points';
import { dayStreak } from '../domain/streak';
import { relativeDayLower } from '../lib/dates';
import { formatNumber } from '../lib/format';
import { esc } from '../lib/html';
import { Cat } from '../ui/cat';
import { actionAttr, catImage, catLook, meterBar, statTiles, topBar } from '../ui/components';
import { type IconName, iconSvg } from '../ui/icons';
import { weekCard } from './today/header';

export function levelView() {
  const P = pointsState(),
    l = currentLevel(),
    s = dayStreak(),
    m = nextMilestone(l.n),
    R = store.one.xp?.rew || {},
    got = Object.keys(R)
      .filter((k) => +k <= l.n && R[k].t)
      .sort((x, y) => +y - +x);
  const W: [IconName, string, string][] = [
    ['dumbbell', 'Fitness', 'Training, Laufen und Bestwerte'],
    ['scale', 'Körper', 'Essen und Gewicht'],
    ['checks', 'Disziplin', 'To-dos, Frühstart und Truhen'],
  ];
  const how = [
    ['Training oder Lauf', 50, '10 extra je Bestwert'],
    ['Tägliches To-do', 10, '20 extra, wenn du alle schaffst'],
    ['Anderes To-do', 5, 'bis zu 5 am Tag'],
    ['Gewicht eintragen', 5],
    ['Essen eintragen', 5, 'bis zu 3 am Tag'],
    ...(settings().prot ? [['Proteinziel erreichen', 15]] : []),
    ['Frühstart', 10, 'zwischen 4 und 9 Uhr etwas abhaken'],
    ['Tagestruhe', '10 bis 50', 'wenn du dein Tagesziel schaffst'],
  ];
  return (
    topBar('Dein Fortschritt') +
    `<div class="columns" style="margin-top:12px"><div class="column">
  <section style="--ord:1">${statTiles([
    ['Level', l.n],
    ['Punkte', formatNumber(P.total, 0)],
    ['Beste Serie', s.best],
  ])}</section>
  <button type="button" class="card row" style="--ord:2"${actionAttr('cat')}>${catImage('sitz', 2)}<span class="grow"><b>${esc(catLook().n) || 'Deine Katze'}</b><span class="small muted" style="display:block">${((g) => (g ? `${g[1]} ab Level ${g[2]}` : 'Hat das ganze Zubehör'))(Cat.GEAR.find((q) => q[2] > l.n))}</span></span><span class="muted">${iconSvg('right', 18)}</span></button>
  ${weekCard(' style="--ord:2"')}
  <section class="card" style="--ord:4"><h3>Deine Belohnungen</h3><ul class="list" style="margin-top:4px"><li><button type="button" class="list-row"${actionAttr('rew', m)}><span class="lead warm">${iconSvg('gift', 20)}</span><span class="grow"><b>${R[m]?.t ? esc(R[m].t) : 'Such dir etwas aus'}</b><span class="small muted">Gönnst du dir bei Level ${m}</span></span><span class="tail">${iconSvg('right', 18)}</span></button></li>
    ${got.map((k) => `<li class="todo daily${R[k].d ? ' done' : ''}" data-k="r${k}"><button type="button" class="list-row"${actionAttr('rdone', k)} role="checkbox" aria-checked="${!!R[k].d}"><span class="tick">${iconSvg('check', 16)}</span><span class="grow">${esc(R[k].t)}<span class="small muted">${R[k].d ? `Level ${k}, eingelöst ${relativeDayLower(R[k].d ?? '')}` : `Level ${k} geschafft, gönn es dir`}</span></span></button></li>`).join('')}</ul></section>
  </div><div class="column">
  <section class="card" style="--ord:3"><h3>Deine Werte</h3><ul class="list" style="margin-top:4px">${W.map(
    ([i, n, t], k) => {
      const v = levelOf(P.sum[k], 40, 20);
      return `<li class="list-row"><span class="lead">${iconSvg(i, 20)}</span><span class="grow"><b>${n}</b><span class="small muted">${t}</span>${meterBar(v.have / v.need)}</span><span class="big num">${v.n}</span></li>`;
    },
  ).join('')}</ul></section>
  <section class="card" style="--ord:5"><h3>So bekommst du Punkte</h3><ul class="list" style="margin-top:4px">${how.map(([t, p, x]) => `<li class="list-row"><span class="grow"><b style="font-weight:500">${t}</b>${x ? `<span class="small muted">${x}</span>` : ''}</span><span class="pts num">${p}</span></li>`).join('')}</ul></section></div></div>`
  );
}
