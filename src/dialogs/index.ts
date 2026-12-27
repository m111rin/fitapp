import type { Draft, DraftOf, DraftType } from '../ui/state';
import { exerciseDialog, finishDialog, liveExerciseDialog, orderDialog, planDialog, runDialog, sessionDialog, trainingDayDialog } from './training';
import { catDialog, dayGoalDialog, levelUpDialog, resetDialog, rewardDialog, stepsDialog, streakDialog, todoDialog } from './today';
import { favoritesDialog, foodDialog, goalsDialog, weightDialog } from './body';
import { submitFinish, submitLiveExercise, submitOrder, submitPlan, submitRun, submitSession } from './submit-training';
import { submitCat, submitFood, submitGoals, submitLevelUp, submitReset, submitReward, submitTodo, submitWeight } from './submit-other';

export { updatePace } from './parts';
export { stepDraft } from './steppers';

/* The content of every dialog and what its form does. This chunk is loaded after the start. */

type Handlers<R> = { [K in DraftType]: (d: DraftOf<K>) => R };
const views: Handlers<string> = {
  plan: planDialog,
  wex: liveExerciseDialog,
  finish: finishDialog,
  sess: sessionDialog,
  ex: exerciseDialog,
  run: runDialog,
  order: orderDialog,
  sday: trainingDayDialog,
  todo: todoDialog,
  rew: rewardDialog,
  steps: stepsDialog,
  cat: catDialog,
  day: dayGoalDialog,
  serie: streakDialog,
  up: levelUpDialog,
  reset: resetDialog,
  weight: weightDialog,
  goals: goalsDialog,
  food: foodDialog,
  favs: favoritesDialog,
};
const submits: Partial<Handlers<void>> = {
  plan: submitPlan,
  order: submitOrder,
  wex: submitLiveExercise,
  finish: submitFinish,
  run: submitRun,
  sess: submitSession,
  todo: submitTodo,
  weight: submitWeight,
  reset: submitReset,
  cat: submitCat,
  rew: submitReward,
  up: submitLevelUp,
  goals: submitGoals,
  food: submitFood,
};

// The type of a draft always belongs to its handler, which TypeScript cannot follow through the lookup.
export const dialogHtml = (d: Draft): string => (views[d.type] as (d: Draft) => string)(d);
export function submitDraft(d: Draft): void {
  const submit = submits[d.type] as ((d: Draft) => void) | undefined;
  if (submit) submit(d);
}
