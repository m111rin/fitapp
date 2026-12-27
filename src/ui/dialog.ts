import { saveEntry, store } from '../data/store';
import { byId, findById, patchHtml } from '../lib/dom';
import { drawCharts } from './charts';
import { render } from './render';
import { ui, type Draft } from './state';
import { showToast } from './toast';

/* Plain blocks instead of <dialog>: Safari on the iPhone computed a height of 0 for it. */
export const LAYER = byId('layer');
const SHEET = byId('dlg');

export const isDialogOpen = (): boolean => !LAYER.hidden;

/* All dialogs are one chunk that is loaded right after the start. */
type Dialogs = typeof import('../dialogs/index');
let dialogs: Dialogs | null = null;
export async function loadDialogs(): Promise<void> {
  dialogs = await import('../dialogs/index');
}

let opener: Element | null = null;

const lockPage = (on: boolean): void => {
  for (const i of ['note', 'm', 'dock', 'nav']) byId(i).inert = on;
  byId('mini').inert = on || !byId('mini').classList.contains('on');
};

/** showDialog(draft) opens, showDialog() redraws, showDialog(null) closes. */
export function showDialog(d?: Draft | null, quiet = false): void {
  const was = ui.draft?.type;
  if (d !== undefined) ui.draft = d;
  if (!ui.draft) {
    if (!isDialogOpen()) return;
    LAYER.hidden = true;
    SHEET.innerHTML = '';
    lockPage(false);
    if (opener instanceof HTMLElement && opener.isConnected && opener !== document.body)
      opener.focus({ preventScroll: true });
    opener = null;
    if (was === 'cat' && !store.one.xp?.hi) saveEntry('one', 'xp', { hi: 1 }, 'merge');
    if (!quiet && ui.tab === 'heute') render();
    return;
  }
  if (!dialogs) {
    const waiting = ui.draft;
    loadDialogs().then(
      () => ui.draft === waiting && showDialog(waiting),
      () => {
        ui.draft = null;
        showToast('Das Fenster ließ sich nicht laden. Prüf deine Verbindung und versuch es noch mal.');
      },
    );
    return;
  }
  const html = `<form novalidate>${dialogs.dialogHtml(ui.draft)}</form>`;
  if (isDialogOpen() && d === undefined) patchHtml(SHEET, html);
  else {
    SHEET.innerHTML = html;
    if (!isDialogOpen()) {
      opener = document.activeElement;
      LAYER.hidden = false;
      lockPage(true);
      byId('toast').hidden = true;
    }
    SHEET.scrollTop = 0;
    SHEET.focus({ preventScroll: true });
  }
  drawCharts();
}

export function submitDialog(): void {
  if (ui.draft) dialogs?.submitDraft(ui.draft);
}
/** +/− on a field of the open dialog. */
export const stepDialog = (path: string, dir: number): void => dialogs?.stepDraft(path, dir);
/** A field of the open dialog has changed. */
export const dialogInputChanged = (): void => dialogs?.updatePace();

export const showError = (t: string): void => {
  const e = findById('err');
  if (!e) return;
  e.textContent = t;
  e.hidden = false;
  if (!e.closest('.sheet-foot')) e.scrollIntoView({ block: 'nearest' });
};
