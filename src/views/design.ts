import { currentDesign, hasOwnColors } from '../data/design';
import type { ColorRole } from '../data/types';
import { syncLabel } from '../data/store';
import { actionAttr, button, catImage, field, progressRing, segmented, topBar } from '../ui/components';
import { iconSvg } from '../ui/icons';
import { TABS } from '../ui/render';
import { ui } from '../ui/state';
import { Theme } from '../ui/theme';
import { PAW_PATH } from './today/trail';

export function designView() {
  const d = currentDesign(),
    dk = Theme.dark(d),
    p = Theme.palette(d, dk),
    T = Theme.tokens(p),
    m = dk ? 'd' : 'l',
    mode = dk ? 'dunklen' : 'hellen';
  if (ui.ed && ui.hx !== p[ui.ed]) {
    ui.hx = p[ui.ed];
    ui.hsl = Theme.toHsl(ui.hx);
  }
  const [H, Sa, L] = ui.hsl;
  const slider = (i: 0 | 1 | 2, label: string, max: number, g: string, unit: string) =>
    `<label class="slider-row"><span>${label}</span><input class="slider" id="hsl-${i}" type="range" data-i="hsl.${i}" min="0" max="${max}" value="${ui.hsl[i]}" style="--g:linear-gradient(to right,${g})"><span class="num end">${ui.hsl[i]}${unit}</span></label>`;
  const editor = (
    k: ColorRole | 'acc',
  ) => `<div class="editor">${k === 'acc' ? '' : `<div class="dots">${Theme.SWATCHES[m][k].map((c) => `<button type="button" class="dot"${actionAttr('col', k + ':' + c)} style="--c:${c}" aria-label="Farbe ${c}" aria-pressed="${c === p[k]}"></button>`).join('')}</div>`}
    <div>${slider(0, 'Farbton', 359, [0, 60, 120, 180, 240, 300, 359].map((x) => `hsl(${x} 80% 55%)`).join(), '°')}${slider(1, 'Sättigung', 100, `hsl(${H} 0% ${L}%),hsl(${H} 100% ${L}%)`, ' %')}${slider(2, 'Helligkeit', 100, `#000,hsl(${H} ${Sa}% 50%),#fff`, ' %')}</div>
    ${field('Farbcode', `<input id="hex" data-i="hex" value="${p[k]}" maxlength="7" autocomplete="off" autocapitalize="off" spellcheck="false">`)}</div>`;
  const colorRow = (k: ColorRole | 'acc', label: string) =>
    `<li><button type="button" class="list-row"${actionAttr('ed', k)} aria-expanded="${ui.ed === k}"><span class="swatch" style="--c:${p[k]}"></span><span class="grow">${label}</span><span class="muted small num">${p[k]}</span>${iconSvg('down', 18)}</button>${ui.ed === k ? editor(k) : ''}</li>`;
  const themes = Object.entries(Theme.LIST)
    .map(([k, t]) => {
      const c = t[m];
      return `<button type="button" class="theme"${actionAttr('theme', k)} aria-pressed="${(d.theme && Theme.LIST[d.theme] ? d.theme : 'minze') === k && !hasOwnColors(d)}"><span style="background:${c[0]}"><em style="background:${c[1]}"><u style="background:${c[2]}"></u><u style="background:${c[3]}"></u></em></span><span>${t.n}</span></button>`;
    })
    .join('');
  return (
    topBar('Design &amp; Darstellung') +
    `<div class="columns design" style="margin-top:8px"><div class="column">
  <section class="card stack" style="--ord:1"><h3>Modus</h3>${segmented(
    'mode',
    [
      ['auto', 'Auto', 'contrast'],
      ['light', 'Hell', 'sun'],
      ['dark', 'Dunkel', 'moon'],
    ],
    d.mode || 'auto',
    'Modus',
  )}<p class="muted small">Auto richtet sich nach deinem Gerät.</p></section>
  <section class="card stack" style="--ord:2"><h3>Farbthema</h3><div class="themes">${themes}</div></section>
  <section class="card stack" style="--ord:3"><h3>Akzentfarbe</h3><p class="muted small" style="margin-top:-8px">Für Buttons, Fortschritt und den aktiven Reiter, im hellen und im dunklen Modus.</p>
    <div class="dots">${Theme.ACCENTS.map(([c, cd, n]) => `<button type="button" class="dot"${actionAttr('col', 'acc:' + c)} style="--c:${dk ? cd : c}" aria-label="${n}" title="${n}" aria-pressed="${c === (Theme.valid(d.acc) || (Theme.LIST[d.theme ?? 'minze'] || Theme.LIST.minze).l[3])}"></button>`).join('')}</div><ul class="list">${colorRow('acc', 'Eigene Farbe')}</ul></section>
  <section class="card" style="--ord:4"><h3>Flächen und Schrift</h3><p class="muted small" style="margin-top:4px">Du bearbeitest gerade den ${mode} Modus. Für den anderen wechselst du oben den Modus.</p>
    <ul class="list" style="margin-top:6px">${colorRow('bg', 'Hintergrund')}${colorRow('card', 'Karten')}${colorRow('ink', 'Schrift')}</ul>
    ${T.ink !== p.ink || T.inkb !== p.ink ? `<p class="small" role="status" style="display:flex;gap:8px;padding-top:4px">${iconSvg('info', 18)}<span>Diese Schriftfarbe wäre auf deinen Flächen schwer lesbar. Die App passt sie dort leicht an.</span></p>` : ''}</section>
  <div class="stack tight" style="--ord:5;justify-items:center;text-align:center">${hasOwnColors(d) ? button('Eigene Farben zurücksetzen', 'dreset', { kind: 'raised', icon: 'undo' }) : ''}<p class="mutedb small">Änderungen gelten sofort. ${syncLabel()}.</p></div>
  </div>
  <div class="preview-box" aria-hidden="true"><p class="row small mutedb"><b class="grow">Vorschau</b>${dk ? 'Dunkler Modus' : 'Heller Modus'}</p><div class="preview">
    <div class="pv-head"><strong>Heute</strong><span class="grow"></span><span class="caps"><span class="pill flame lit">${iconSvg('flame', 19)}9</span><span class="pill goalpill open">${iconSvg('chest', 20)}20<small>/30</small></span></span></div>
    <div class="pv-world"><span><span class="kap">Kapitel 2</span><strong>Dranbleiben</strong></span><span class="stop now">7</span><svg aria-hidden="true" class="road">${[0, 1, 2].map((i) => `<path class="paw" d="${PAW_PATH}" transform="translate(${i % 2 ? -5 : 5} ${i * 13}) scale(.8)"/>`).join('')}</svg>${catImage('sitz', 2)}<span class="say"><b>10 Seiten lesen</b><span class="btn primary">Geschafft</span></span><span class="stop next">${progressRing(0.45, '<b>8</b>', '')}</span><p class="sign"><b>Noch 180 Punkte</b><span class="wide-only">bis Level 8</span></p></div>
    <div class="pv-tabs">${TABS.map((t) => `<span>${iconSvg(t[2], 18)}</span>`).join('')}</div></div></div></div>`
  );
}
