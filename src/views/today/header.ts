import { store } from '../../data/store';
import { dayGoal, type Level, pointsState } from '../../domain/points';
import { dayStreak } from '../../domain/streak';
import { addDays, formatDay, isoDate, mondayOf, WEEKDAYS } from '../../lib/dates';
import { countLabel, formatNumber } from '../../lib/format';
import { esc } from '../../lib/html';
import { actionAttr, iconButton } from '../../ui/components';
import { iconSvg } from '../../ui/icons';

export const flamePill = () => {
  const s = dayStreak();
  return `<button type="button" class="pill flame num${s.lit ? ' lit' : ''}"${actionAttr('serie')} aria-label="${countLabel(s.n, 'Tag', 'Tage')} in Folge${s.lit ? ', heute geschafft' : ', heute noch offen'}">${iconSvg('flame', 25)}${s.n}</button>`;
};

/** Bar at the top: streak, goal of the day with chest, waiting reward. */
export function todayHeader(l: Level) {
  const P = pointsState(),
    g = dayGoal(),
    box = store.one.xp?.box?.[isoDate()],
    open = P.today >= g && !box,
    w = Object.entries(store.one.xp?.rew || {}).find(([k, r]) => +k <= l.n && r.t && !r.d);
  return `<header class="hud"><h1>Heute</h1><div class="caps">${flamePill()}<button type="button" class="pill goalpill num${open ? ' ready' : box ? ' open' : ''}"${actionAttr(open ? 'box' : 'steps')} aria-label="Tagesziel: ${P.today} von ${g} Punkten${open ? ', Truhe öffnen' : ', alle Schritte zeigen'}">${iconSvg(box ? 'chestopen' : 'chest', 26)}<span>${P.today}<small>/${g}</small></span></button>${w ? `<button type="button" class="pill giftpill"${actionAttr('rew', w[0])} aria-label="Deine Belohnung wartet: ${esc(w[1].t)}">${iconSvg('gift', 26)}</button>` : ''}${iconButton('gear', 'menu', 'Einstellungen')}</div></header>`;
}

/** This week of the streak, Monday to Sunday. */
export const weekRow = () => {
  const s = dayStreak(),
    t = isoDate();
  return `<div class="days" role="img" aria-label="Diese Woche: ${
    WEEKDAYS.map((w, i) => [w, s.D[addDays(mondayOf(t), i)]])
      .filter((x) => x[1])
      .map(([w, z]) => w + (z === 'on' ? ' geschafft' : ' Pausentag'))
      .join(', ') || 'noch kein Tag geschafft'
  }">${WEEKDAYS.map((w, i) => {
    const d = addDays(mondayOf(t), i),
      z = s.D[d];
    return `<span class="${z || ''}${d === t ? ' now' : ''}"><i>${iconSvg(z === 'paused' ? 'shield' : 'check', 18)}</i>${w}</span>`;
  }).join('')}</div>`;
};

export const weekCard = (o = '') => {
  const P = pointsState(),
    t = isoDate(),
    of = (d: string) => (P.day[d] || 0) + (store.one.xp?.box?.[d] || 0),
    D7 = WEEKDAYS.map((_, i) => addDays(mondayOf(t), i)).map((d): [string, number] => [d, of(d)]),
    g = dayGoal(),
    max = Math.max(g, ...D7.map((x) => x[1])),
    now = D7.reduce((a, x) => a + x[1], 0),
    was = D7.reduce((a, x) => a + of(addDays(x[0], -7)), 0);
  return `<section class="card stack"${o}><div class="row"><h3 class="grow">Diese Woche</h3><span class="small muted">${now > was && was ? `${formatNumber(now - was, 0)} mehr als letzte Woche` : was ? `Letzte Woche ${formatNumber(was, 0)}` : ''}</span></div><p class="figure num" style="font-size:34px">${formatNumber(now, 0)} <small>Punkte</small></p>
    <div class="bars" role="img" aria-label="Punkte je Tag: ${D7.map(([d, p]) => formatDay(d, { weekday: 'long' }) + ' ' + p).join(', ')}">${D7.map(([d, p], i) => `<span class="${p >= g ? 'on' : ''}${d === t ? ' now' : ''}"><i style="height:${Math.round((p / max) * 96)}px"></i>${WEEKDAYS[i]}</span>`).join('')}</div></section>`;
};
