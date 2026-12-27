import { byId } from '../lib/dom';
import { esc } from '../lib/html';
import { isDialogOpen } from './dialog';
import { ui } from './state';

let timer: ReturnType<typeof setTimeout> | undefined;
let undoAction: (() => unknown) | undefined;

export function showToast(t: string, undo?: () => unknown, ms = undo ? 6000 : 3500): void {
  const x = byId('toast');
  x.innerHTML = `<span>${esc(t)}</span>${undo ? '<button type="button" data-a="undo">Rückgängig</button>' : ''}`;
  // above an open dialog the toast moves to the top
  x.style.cssText = isDialogOpen()
    ? 'top:calc(14px + var(--safe-top));bottom:auto'
    : ui.tab === 'workout'
      ? 'bottom:112px'
      : '';
  x.hidden = false;
  undoAction = undo;
  clearTimeout(timer);
  timer = setTimeout(() => (x.hidden = true), ms);
}

export function runUndo(): void {
  byId('toast').hidden = true;
  undoAction?.();
}
