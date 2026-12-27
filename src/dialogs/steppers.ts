import { bump } from '../actions/workout';
import { draftSeconds, lastKm } from '../domain/runs';
import { inputById } from '../lib/dom';
import { parseNumber, withComma } from '../lib/format';
import { inputId } from '../ui/components';
import { draftOf, type ExerciseDraft, type Input, ui } from '../ui/state';
import { updatePace } from './parts';

/** + and − in dialogs: [step, minimum] */
export const STEP_RULES: Record<string, [number, number]> = {
  'd.km': [0.1, 0],
  'd.min': [1, 0],
  'd.x.sets': [1, 1],
  'd.x.reps': [1, 1],
  'd.x.rest': [15, 0],
  'd.kg': [0.1, 20],
  'd.week': [1, 0],
  'd.pts': [5, 5],
};

/** The exercise that is being edited, in a plan or during a workout. */
function exerciseDraft(): ExerciseDraft {
  const d = ui.draft;
  if ((d?.type !== 'plan' && d?.type !== 'wex') || !d.x) throw new Error('No exercise is being edited');
  return d.x;
}
const show = (path: string, v: Input): void => {
  inputById(inputId(path)).value = withComma(v);
};

export function stepDraft(path: string, v: number): void {
  if (path === 'd.sek') {
    // above 59 the minutes go on counting
    const d = draftOf('run');
    const t = Math.max(0, draftSeconds(d) + v * 5);
    d.min = Math.floor(t / 60);
    d.sek = t % 60;
    show('d.min', d.min);
    show(path, d.sek);
    return updatePace();
  }
  if (path === 'd.x.to') {
    // back at the lower number means: no range
    const x = exerciseDraft();
    const low = Math.round(parseNumber(x.reps, 200) || 1);
    const n = Math.max(low, Math.round(parseNumber(x.to, 200) || low)) + v;
    x.to = n > low ? Math.min(200, n) : '';
    return show(path, x.to);
  }
  if (path === 'd.km' && parseNumber(draftOf('run').km) == null && lastKm()) {
    // an empty field starts with the last distance
    const d = draftOf('run');
    d.km = lastKm();
    show(path, d.km);
    return updatePace();
  }
  const inExercise = path.startsWith('d.x.');
  const target = (inExercise ? exerciseDraft() : ui.draft) as unknown as Record<string, Input>;
  const key = path.split('.').at(-1) ?? '';
  const [step, min] = STEP_RULES[path] ?? [Number(exerciseDraft().step) || 2.5, 0];
  target[key] = bump(target[key], v, step, min);
  show(path, target[key]);
  updatePace();
}
