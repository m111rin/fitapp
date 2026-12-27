import type {
  CatLook,
  ColorRole,
  PlanExercise,
  Session,
  WeightDirection,
} from '../data/types';

export type Tab =
  | 'heute'
  | 'todos'
  | 'training'
  | 'gewicht'
  | 'essen'
  | 'level'
  | 'workout'
  | 'settings'
  | 'design';

/** Inputs write text into a draft, buttons write numbers. Saving checks both. */
export type Input = string | number | null | undefined;

export interface ExerciseDraft {
  name: string;
  sets: Input;
  reps: Input;
  to?: Input;
  weight: Input;
  rest: Input;
  step: Input;
}
export interface Turn {
  id: string;
  d: boolean;
}
export interface WeightStep {
  name: string;
  from: number | null;
  to: number;
  /** repetitions reached in every set, if that is the reason */
  top?: number;
}
export interface BestLift {
  name: string;
  r: number;
  w: number | null;
}

/** What an open dialog is working on, by dialog. */
export interface Drafts {
  plan: { id: string | null; name: string; ex: PlanExercise[]; order?: number; x?: ExerciseDraft | null; xi?: number | null };
  wex: { xi: number | null; x: ExerciseDraft; was?: string };
  finish: { dn: number; tot: number; vol: number; min: number; rec: BestLift[]; up: WeightStep[]; take: boolean };
  sess: { id: string; s: Session; min: Input };
  ex: { name: string };
  run: { id?: string; live?: boolean; stop?: number; date: string; km: Input; min: Input; sek: Input };
  order: { l: Turn[] };
  sday: { date: string };
  todo: { id: string; t: string; c: number; r: string; log: Record<string, number>; keep?: string; m?: string };
  rew: { m: number; t: string; edit?: boolean };
  reset: { tr: boolean; we: boolean; fo: boolean; td: boolean };
  steps: object;
  cat: CatLook;
  day: object;
  serie: { m?: string };
  up: { n: number; was: number; m: number; t: string; g?: string };
  weight: { old?: string; date: string; kg: Input };
  goals: { pts: Input; week: Input; kcal: Input; prot: Input; dir: WeightDirection | null; sure?: boolean };
  food: { id?: string | null; fav?: string; day?: string; n: string; k: Input; p: Input; star?: boolean; was?: boolean };
  favs: object;
}
export type DraftType = keyof Drafts;
export type Draft = { [K in DraftType]: { type: K } & Drafts[K] }[DraftType];
export type DraftOf<K extends DraftType> = Extract<Draft, { type: K }>;

export const ui = {
  tab: 'heute' as Tab,
  /** where "back" leads */
  back: 'heute' as Tab,
  /** open set of the workout: exercise, set */
  cur: null as [number, number] | null,
  /** set that was just finished, for its animation */
  freshSet: null as string | null,
  /** day shown under food, null is today */
  fday: null as string | null,
  /** days in the weight chart */
  range: 30,
  /** month in the training calendar */
  cal: null as string | null,
  /** colour being edited, its hue, saturation and lightness, and its code */
  ed: null as ColorRole | 'acc' | null,
  hsl: [0, 0, 0] as [number, number, number],
  hx: null as string | null,
  draft: null as Draft | null,
  /** typed text: food, weight, to-do, and whether the to-do is daily */
  fx: '',
  w: null as Input,
  td: '',
  tr: '',
  /** finished steps are unfolded */
  sd: false,
  /** list lengths after "show older" */
  more: 6,
  tmore: 8,
  wmore: 7,
};

/** Draft of the open dialog, for code that belongs to exactly this dialog. */
export function draftOf<K extends DraftType>(type: K): DraftOf<K> {
  if (ui.draft?.type !== type) throw new Error('No open dialog of type ' + type);
  return ui.draft as DraftOf<K>;
}
