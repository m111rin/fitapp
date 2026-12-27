/* Field names are short because they are stored with every entry. The format is that of the first app,
   so existing entries keep working. */

export type Mode = 'auto' | 'light' | 'dark';
export type ColorRole = 'bg' | 'card' | 'ink';
export type ModeColors = Partial<Record<ColorRole, string | null>>;
export interface Design {
  theme?: string;
  mode?: Mode;
  acc?: string | null;
  light?: ModeColors;
  dark?: ModeColors;
}
/** n: name, f: fur, x: accessory */
export interface CatLook {
  n: string;
  f: string;
  x: string;
}
export type WeightDirection = 'ab' | 'halt' | 'zu';
/** Training order. l: plan ids and "run", comma separated. d: "1" for each one done this round. t: counted from then on. */
export interface Rota {
  l?: string;
  d?: string;
  t?: number;
}
export interface Settings {
  cat?: Partial<CatLook>;
  design?: Design;
  dir?: WeightDirection | null;
  kcal?: number | null;
  prot?: number | null;
  /** points per day for the streak */
  pts?: number;
  /** trainings per week, 0 for none */
  week?: number;
  rota?: Rota;
}

/** t: what it is, d: day it was redeemed */
export interface Reward {
  t?: string;
  d?: string | null;
}
/** strength, body, discipline */
export type PointTriple = [number, number, number];
export interface Progress {
  /** level that was last celebrated */
  seen?: number;
  /** day whose goal was celebrated */
  day?: string;
  /** points of past days, kept even if entries are deleted */
  days?: Record<string, number[]>;
  /** points that no longer count after a restart */
  off?: Record<string, number[]>;
  /** days on which the goal was reached */
  hit?: Record<string, number>;
  /** extra points from the daily chest */
  box?: Record<string, number>;
  /** number of deleted finished to-dos per day */
  gone?: Record<string, number>;
  rew?: Record<string, Reward>;
  lv?: Record<string, string>;
  /** saved day of the last streak rescue */
  told?: string;
  /** the cat has introduced itself */
  hi?: number;
}

export interface PlanExercise {
  name: string;
  sets: number;
  reps: number;
  /** upper end of the repetitions */
  to?: number;
  weight: number | null;
  rest: number;
  step: number;
}
export interface Plan {
  name: string;
  order?: number;
  ex: PlanExercise[];
}

/** pr and pm: planned repetitions from and to, pw: planned weight, r and w: what was done */
export interface TrainingSet {
  pr: number | null;
  pm?: number;
  pw: number | null;
  r: number;
  w: number | null;
  done: boolean;
}
export interface SessionExercise {
  name: string;
  sets: TrainingSet[];
}
export interface Session {
  name: string;
  kind?: 'run';
  plan: string | null;
  date: string;
  start: number;
  end: number;
  km?: number | null;
  ex: SessionExercise[];
}
export interface LiveExercise extends SessionExercise {
  rest: number;
  step: number;
}
export interface RestTimer {
  start: number;
  end: number;
}
export interface ActiveWorkout {
  name: string;
  kind?: 'run';
  plan: string | null;
  date: string;
  start: number;
  /** time of the last finished set */
  last?: number;
  ex: LiveExercise[];
  rest?: RestTimer | null;
  /** runs only: seconds up to the last pause, and the start after it (null while paused) */
  sec?: number;
  from?: number | null;
}

export interface WeightEntry {
  kg: number;
  at?: number;
}
/** n: name, k: kcal, p: protein in g, t: time */
export interface FoodItem {
  n: string;
  k: number | null;
  p?: number | null;
  t: number;
}
export interface FoodDay {
  date: string;
  /** deleted items stay as null so that a merge can remove them */
  items: Record<string, FoodItem | null>;
}
/** u: how often it was used */
export interface Favorite {
  n: string;
  k: number;
  p?: number | null;
  u?: number;
}
/** t: text, c: created, d: done at. Daily ones have r (weekdays as digits, 1 is Monday) and log. */
export interface Todo {
  t: string;
  c: number;
  d: number | null;
  r?: string;
  log?: Record<string, number>;
}

export interface Store {
  one: { settings?: Settings; xp?: Progress; active?: ActiveWorkout | null };
  plans: Record<string, Plan>;
  sessions: Record<string, Session>;
  weights: Record<string, WeightEntry>;
  food: Record<string, FoodDay>;
  favs: Record<string, Favorite>;
  todos: Record<string, Todo>;
}
export type Collection = keyof Store;
export type WithId<T> = T & { id: string };
export type Op = 'set' | 'merge' | 'del';
