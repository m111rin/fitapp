import { removeEntry, saveEntry, store } from '../data/store';
import {
  freshRound,
  FULL_BODY_TEMPLATE,
  joinTurns,
  newExercise,
  SPLIT_TEMPLATES,
  trainingTurns,
} from '../domain/plans';
import { clone, newId } from '../lib/util';
import { showDialog } from '../ui/dialog';
import { render } from '../ui/render';
import { draftOf } from '../ui/state';
import { showToast } from '../ui/toast';

function moveUp<T>(l: T[], i: number): void {
  [l[i - 1], l[i]] = [l[i], l[i - 1]];
}

export function editOrder() {
  showDialog({ type: 'order', l: trainingTurns().q });
}

export function moveTurnUp(v: string) {
  moveUp(draftOf('order').l, +v);
  showDialog();
}

export function removeTurn(v: string) {
  draftOf('order').l.splice(+v, 1);
  freshRound(draftOf('order').l);
  showDialog();
}

export function addTurn(v: string) {
  draftOf('order').l.push({ id: v, d: false });
  showDialog();
}

export function setNextTurn(v: string) {
  draftOf('order').l.forEach((x, i) => (x.d = i < +v));
  showDialog();
}

export function editPlan(v: string) {
  const p = store.plans[v];
  showDialog({ type: 'plan', id: v || null, name: p?.name || '', ex: p ? clone(p.ex) : [], order: p?.order });
}

export function newPlanExercise() {
  draftOf('plan').x = newExercise();
  draftOf('plan').xi = null;
  showDialog(draftOf('plan'));
}

export function editPlanExercise(v: string) {
  draftOf('plan').x = clone(draftOf('plan').ex[+v]);
  draftOf('plan').xi = +v;
  showDialog(draftOf('plan'));
}

export function backToPlan() {
  draftOf('plan').x = null;
  showDialog(draftOf('plan'));
}

export function movePlanExerciseUp(v: string) {
  moveUp(draftOf('plan').ex, +v);
  showDialog();
}

export function removePlanExercise(v: string) {
  draftOf('plan').ex.splice(+v, 1);
  showDialog();
}

export function deletePlan() {
  const i = draftOf('plan').id;
  if (!i) return;
  const b = store.plans[i];
  removeEntry('plans', i);
  showDialog(null);
  render();
  showToast('Plan gelöscht', () => saveEntry('plans', i, b));
}

export function applyTemplate(v: string) {
  joinTurns(
    (v === 'ppl' ? SPLIT_TEMPLATES : [FULL_BODY_TEMPLATE]).map((p, i) => {
      const id = newId() + i;
      saveEntry('plans', id, { ...p, order: Date.now() + i });
      return id;
    }),
  );
  render();
  showToast('Vorlage angelegt. Mit dem Stift passt du sie an.');
}
