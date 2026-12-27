import { isDialogOpen, showDialog } from '../ui/dialog';
import { isMainTab, render } from '../ui/render';
import { type Tab, ui } from '../ui/state';
import { runUndo, showToast } from '../ui/toast';
import { scrollToCat } from '../views/today/walk';

export const closeForNavigation = () => {
  if (isDialogOpen()) showDialog(null, true);
};

export function openTab(v: string) {
  closeForNavigation();
  const same = ui.tab === v;
  ui.tab = ui.back = v as Tab;
  ui.w = ui.cal = null;
  render();
  if (v !== 'heute') scrollTo(0, 0);
  else if (same) scrollToCat('tap');
}

export function openSettings() {
  if (isMainTab(ui.tab)) ui.back = ui.tab;
  ui.tab = 'settings';
  render();
}

export function goTo(v: string) {
  ui.tab = v as Tab;
  render();
}

export function goBack() {
  ui.tab = ui.tab === 'design' ? 'settings' : ui.back || 'heute';
  render();
}

export function showHint(v: string) {
  showToast(v);
}

export function closeDialog() {
  showDialog(null);
}

export function undoLast() {
  runUndo();
  render();
}
