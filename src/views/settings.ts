import { currentDesign, hasOwnColors } from '../data/design';
import { settings, status, syncLabel } from '../data/store';
import { sortedFavorites } from '../domain/food';
import { sortedPlans } from '../domain/plans';
import { dayGoal } from '../domain/points';
import { weekGoal } from '../domain/sessions';
import { countLabel, formatNumber } from '../lib/format';
import { canInstall } from '../lib/device';
import { esc } from '../lib/html';
import { actionAttr, catLook, topBar } from '../ui/components';
import { type IconName, iconSvg } from '../ui/icons';
import { Theme } from '../ui/theme';

export function settingsView() {
  const g = settings(),
    d = currentDesign(),
    row = (icon: IconName, label: string, value: string, a: string, v?: string) =>
      `<li><button type="button" class="list-row"${actionAttr(a, v)}><span class="lead">${iconSvg(icon, 20)}</span><span class="grow"><b>${label}</b>${value ? `<span class="small muted">${value}</span>` : ''}</span><span class="tail">${iconSvg('right', 18)}</span></button></li>`;
  const mode = { light: 'heller Modus', dark: 'dunkler Modus', auto: 'automatisch hell oder dunkel' }[d.mode ?? 'auto'],
    goals = [g.kcal && formatNumber(g.kcal, 0) + ' kcal', g.prot && formatNumber(g.prot, 0) + ' g Protein']
      .filter(Boolean)
      .join(', ');
  return `<div class="narrow">${topBar('Einstellungen')}<div class="pages" style="gap:22px;margin-top:12px">
  <section><h3 class="month">Aussehen</h3><ul class="card list list-card">${row('palette', 'Design &amp; Darstellung', `${hasOwnColors(d) ? 'Eigene Farben' : (Theme.LIST[d.theme ?? 'minze'] || Theme.LIST.minze).n}, ${mode}`, 'go', 'design')}${row('paw', 'Deine Katze', esc(catLook().n) || 'Noch ohne Namen', 'cat')}</ul></section>
  <section><h3 class="month">Ziele</h3><ul class="card list list-card">${row('dumbbell', 'Wochenziel', weekGoal() ? countLabel(weekGoal(), 'Training', 'Trainings') : 'Nicht festgelegt', 'goals')}${row('flame', 'Tagesziel', dayGoal() + ' Punkte', 'goals')}${row('target', 'Kalorien und Protein', goals || 'Nicht festgelegt', 'goals')}${row('scale', 'Gewichtsziel', g.dir ? { ab: 'Abnehmen', halt: 'Halten', zu: 'Zunehmen' }[g.dir] : 'Nicht festgelegt', 'goals')}</ul></section>
  <section><h3 class="month">Verwalten</h3><ul class="card list list-card">${row('clip', 'Trainingspläne', countLabel(sortedPlans().length, 'Plan', 'Pläne'), 'tab', 'training')}${row('plus', 'Neuen Plan anlegen', '', 'plan', '')}${row('star', 'Favoriten beim Essen', countLabel(sortedFavorites().length, 'Favorit', 'Favoriten'), 'favs')}${row('calplus', 'Gewicht nachtragen', '', 'wadd')}</ul></section>
  <section><h3 class="month">Daten</h3><ul class="card list list-card"><li class="list-row"><span class="lead">${iconSvg('cloud', 20)}</span><span class="grow"><b>Speicher</b><span class="small muted">${syncLabel()}</span></span></li>${row('undo', 'Neu anfangen', 'Level, Punkte und Serie auf null', 'reset')}${status.uid ? row('logout', 'Abmelden', 'Entfernt deine Einträge von diesem Gerät', 'signout') : ''}</ul></section>${canInstall() ? `<section><h3 class="month">App</h3><ul class="card list list-card"><li class="list-row"><span class="lead">${iconSvg('share', 20)}</span><span class="grow"><b>Auf dem Home-Bildschirm</b><span class="small muted">Tipp in Safari auf „Teilen“, dann auf „Zum Home-Bildschirm“</span></span></li></ul></section>` : ''}</div></div>`;
}
