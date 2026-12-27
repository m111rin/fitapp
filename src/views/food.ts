import { settings } from '../data/store';
import type { Favorite, FoodItem, WithId } from '../data/types';
import { eatenOn, foodItems, recentFoods, sortedFavorites } from '../domain/food';
import { daysBetween, isoDate, relativeDay } from '../lib/dates';
import { formatNumber, nameKey } from '../lib/format';
import { esc } from '../lib/html';
import { actionAttr, button, iconButton, meterBar, pageHead, progressArc, sectionHead } from '../ui/components';
import { iconSvg } from '../ui/icons';
import { ui } from '../ui/state';

export const foodChip = (x: Pick<Favorite, 'n' | 'p'> & { k: number | null }, a: string, v: string) =>
  `<button type="button" class="chip"${actionAttr(a, v)}>${esc(x.n)}<small>${formatNumber(x.k, 0)} kcal${x.p ? `, ${formatNumber(x.p, 0)} g` : ''}</small></button>`;

export const foodRow = (x: WithId<FoodItem>) =>
  `<li data-k="${x.id}"><button type="button" class="list-row"${actionAttr('fedit', x.id)}><span class="grow">${esc(x.n)}</span><span class="end">${x.k == null ? '<span class="small" style="color:var(--bad)">Kalorien fehlen</span>' : `<b class="num">${formatNumber(x.k, 0)} kcal</b>${x.p ? `<span class="small muted" style="display:block">${formatNumber(x.p, 0)} g Protein</span>` : ''}`}</span><span class="tail">${iconSvg('right', 18)}</span></button></li>`;

export function foodView() {
  const d = ui.fday || isoDate(),
    I = foodItems(d),
    e = eatenOn(d),
    g = settings(),
    today = d === isoDate(),
    F = sortedFavorites().slice(0, 6),
    R = recentFoods(d).slice(0, 6 - F.length);
  return (
    pageHead('Essen') +
    `<div class="day-nav">${iconButton('left', 'fday', 'Tag zurück', { v: -1, off: daysBetween(d, isoDate()) >= 90 })}<b>${today ? 'Heute' : relativeDay(d)}</b>${iconButton('right', 'fday', 'Tag vor', { v: 1, off: d >= isoDate() })}</div>
  <div class="columns"><div class="column">
  <section class="card">${
    g.kcal
      ? `<div class="balance num"><div><b>${formatNumber(e.k, 0)}</b><span class="muted">Gegessen</span></div>${progressArc(e.k / g.kcal, `<b>${formatNumber(Math.abs(g.kcal - e.k), 0)}</b><span class="muted">${e.k > g.kcal ? 'Drüber' : 'Übrig'}</span>`)}<div><b>${formatNumber(g.kcal, 0)}</b><span class="muted">Ziel</span></div></div>
      <div class="macro num"><span class="muted">Protein</span>${g.prot ? meterBar(e.p / g.prot) : ''}<b>${formatNumber(e.p, 0)}${g.prot ? ` / ${formatNumber(g.prot, 0)}` : ''} g</b></div>`
      : `<div class="two"><div><p class="muted small">Kalorien</p><p class="figure" style="font-size:34px">${formatNumber(e.k, 0)} <small>kcal</small></p></div><div><p class="muted small">Protein</p><p class="figure" style="font-size:34px">${formatNumber(e.p, 0)} <small>g</small></p>${g.prot ? `<div style="margin-top:6px">${meterBar(e.p / g.prot)}</div>` : ''}</div></div><div style="margin-top:14px">${button('Tagesziele festlegen', 'goals', { kind: 'tinted wide', icon: 'target' })}</div>`
  }</section>
  <section style="--ord:3">${sectionHead(today ? 'Heute gegessen' : 'Gegessen')}${I.length ? `<ul class="card list list-card">${I.map(foodRow).join('')}</ul>` : '<div class="card"><p class="muted">Noch nichts eingetragen.</p></div>'}</section>
  </div><div class="column">
  <form id="ff" class="card quick" style="--ord:1"><div class="entry"><input id="fn" data-i="fx" autocomplete="off" maxlength="140" enterkeyhint="done" value="${esc(ui.fx)}" placeholder="Was gab es?" aria-label="Was hast du gegessen?"><button type="submit" class="btn primary" aria-label="Hinzufügen">${iconSvg('plus', 22)}</button></div>
    ${F.length + R.length ? `<div class="chips">${F.map((x) => foodChip(x, 'fav', x.id)).join('')}${R.map((x) => foodChip(x, 'again', nameKey(x.n))).join('')}</div>` : `<p class="small muted">Schreib es hin, danach trägst du die Kalorien ein.</p>`}
    ${button('Werte selbst eingeben', 'fnew', { kind: 'plain', icon: 'pencil' })}</form>
  </div></div>`
  );
}
