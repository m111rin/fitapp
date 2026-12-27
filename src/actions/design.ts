import { currentDesign, hasOwnColors, plainDesign, setColor, setDesign } from '../data/design';
import type { ColorRole, Mode } from '../data/types';
import { render } from '../ui/render';
import { ui } from '../ui/state';
import { Theme } from '../ui/theme';
import { showToast } from '../ui/toast';

export function setMode(v: string) {
  setDesign({ mode: v as Mode }, 0, true);
}

export function pickTheme(k: string) {
  const b = plainDesign(currentDesign()),
    had = hasOwnColors(b);
  ui.ed = null;
  setDesign(plainDesign({ theme: k, mode: b.mode }), 0, true);
  if (had) showToast(`${Theme.LIST[k].n} gewählt, eigene Farben entfernt`, () => setDesign(b, 0, true));
}

export function toggleColorEditor(k: string) {
  ui.ed = ui.ed === k ? null : (k as typeof ui.ed);
  ui.hx = null;
  render();
}

export function pickColor(v: string) {
  const i = v.indexOf(':');
  setColor(v.slice(0, i) as ColorRole | 'acc', v.slice(i + 1));
}

export function resetColors() {
  const b = plainDesign(currentDesign());
  ui.ed = null;
  setDesign(plainDesign({ theme: b.theme, mode: b.mode }), 0, true);
  showToast('Eigene Farben zurückgesetzt', () => setDesign(b, 0, true));
}
