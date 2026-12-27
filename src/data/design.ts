import { deepMerge } from '../lib/util';
import { render } from '../ui/render';
import { ui } from '../ui/state';
import { Theme } from '../ui/theme';
import { hasAllData, saveEntry, settings, storage } from './store';
import type { ColorRole, Design } from './types';

/** Stored with the settings, plus a copy in the browser for a fast start. */
let pendingDesign: Design | null = null;

let designTimer: ReturnType<typeof setTimeout> | undefined;

export const currentDesign = (): Design =>
  pendingDesign || settings().design || (hasAllData() ? null : storage.get<Design>('design')) || {};

export const saveDesign = () => {
  clearTimeout(designTimer);
  if (!pendingDesign) return;
  const d = pendingDesign;
  pendingDesign = null;
  saveEntry('one', 'settings', { design: d }, 'merge');
};

export function setDesign(p: Design, ms = 0, soft = false) {
  pendingDesign = deepMerge(currentDesign(), p);
  storage.set('design', pendingDesign);
  Theme.paint(pendingDesign, soft);
  clearTimeout(designTimer);
  if (ms)
    designTimer = setTimeout(() => {
      saveDesign();
      render();
    }, ms);
  else saveDesign();
  render();
}

export const plainDesign = (d: Design = {}): Design => ({
  theme: d.theme || 'minze',
  mode: d.mode || 'auto',
  acc: d.acc || null,
  light: { bg: null, card: null, ink: null, ...d.light },
  dark: { bg: null, card: null, ink: null, ...d.dark },
});

export const hasOwnColors = (d: Design) =>
  !!(d.acc || [d.light, d.dark].some((m) => Object.values(m || {}).some(Boolean)));

export const setColor = (k: ColorRole | 'acc', c: string, ms?: number) => {
  ui.hx = k === 'acc' ? Theme.palette({ acc: c }, Theme.dark(currentDesign())).acc : c;
  setDesign(k === 'acc' ? { acc: c } : { [Theme.dark(currentDesign()) ? 'dark' : 'light']: { [k]: c } }, ms);
};

export const repaint = () => {
  Theme.paint(currentDesign(), true);
  if (ui.tab === 'design') render();
};
