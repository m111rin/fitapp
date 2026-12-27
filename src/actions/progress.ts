import { saveEntry, settings, store } from '../data/store';
import type { WeightDirection } from '../data/types';
import { dayGoal, pointsState, rewardAt, rollChest } from '../domain/points';
import { weekGoal } from '../domain/sessions';
import { isoDate } from '../lib/dates';
import { prefersCalm } from '../lib/dom';
import { Cat } from '../ui/cat';
import { catLook } from '../ui/components';
import { showDialog } from '../ui/dialog';
import { iconSvg } from '../ui/icons';
import { render } from '../ui/render';
import { draftOf, ui } from '../ui/state';
import { showToast } from '../ui/toast';
import { catMood, catWalk } from '../views/today/walk';

export function askReset() {
  showDialog({ type: 'reset', tr: true, we: true, fo: true, td: true });
}

export function showStreak() {
  showDialog({ type: 'serie' });
}

export function showStreakMonth(v: string) {
  draftOf('serie').m = v;
  showDialog();
}

export function openChest() {
  const t = isoDate(),
    X = store.one.xp || {},
    p = pointsState().today,
    g = dayGoal();
  if (X.box?.[t]) {
    if (ui.draft?.type !== 'day') showDialog({ type: 'day' });
    return;
  }
  if (p < g) return showToast(`Noch ${g - p} Punkte, dann geht die Tagestruhe auf.`);
  saveEntry('one', 'xp', { box: { [t]: rollChest() }, day: t }, 'merge');
  showDialog(ui.draft?.type === 'day' ? undefined : { type: 'day' });
  render();
}

export function showReward(v: string) {
  showDialog({ type: 'rew', m: +v, t: rewardAt(+v).t || '' });
}

export function toggleRewardRedeemed(v: string) {
  saveEntry('one', 'xp', { rew: { [v]: { d: rewardAt(+v).d ? null : isoDate() } } }, 'merge');
  showDialog(null);
  render();
}

export function editReward() {
  draftOf('rew').edit = true;
  showDialog();
}

export function editCat() {
  showDialog({ type: 'cat', ...catLook() });
}

export function pickFur(v: string) {
  draftOf('cat').f = v;
  showDialog();
}

export function pickGear(v: string) {
  draftOf('cat').x = v;
  showDialog();
}

export function petCat() {
  const c = document.querySelector('.cat-slot');
  if (catWalk.walking || !c) return;
  clearTimeout(catWalk.petTimer);
  Cat.be('froh', catLook(), false);
  catWalk.petTimer = setTimeout(() => {
    catWalk.petTimer = undefined;
    if (!catWalk.walking) Cat.be(catMood(), catLook(), false);
  }, 1700);
  if (prefersCalm()) return;
  const e = document.createElement('span');
  e.className = 'heart';
  e.innerHTML = iconSvg('heart', 22);
  c.append(e);
  setTimeout(() => e.remove(), 1200);
}

export function editGoals() {
  const g = settings();
  showDialog({
    type: 'goals',
    pts: dayGoal(),
    week: weekGoal() || '',
    kcal: g.kcal ?? '',
    prot: g.prot ?? '',
    dir: g.dir || null,
  });
}

export function toggleDirection(v: string) {
  const d = draftOf('goals');
  d.dir = d.dir === v ? null : (v as WeightDirection);
  showDialog();
}
