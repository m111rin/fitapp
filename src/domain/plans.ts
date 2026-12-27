import { memoize, saveEntry, settings, store } from '../data/store';
import type { Plan, PlanExercise, WithId } from '../data/types';
import { parseNumber } from '../lib/format';
import { showError } from '../ui/dialog';
import type { ExerciseDraft, Turn } from '../ui/state';
import { minutesOf, sortedSessions } from './sessions';

export const EXERCISE_NAMES =
  'Bankdrücken|Schrägbankdrücken|Kurzhantel-Bankdrücken|Butterfly|Dips|Schulterdrücken|Seitheben|Face Pulls|Trizepsdrücken am Kabel|Klimmzüge|Latzug|Langhantelrudern|Kurzhantelrudern|Rudern am Kabel|Kreuzheben|Rumänisches Kreuzheben|Bizepscurls|Hammercurls|Kniebeugen|Beinpresse|Ausfallschritte|Beinstrecker|Beinbeuger|Hip Thrust|Wadenheben|Beinheben|Crunches|Liegestütze'.split(
    '|',
  );

export const templateExercise = (name: string, sets: number, reps: number, rest: number, step = 2.5): PlanExercise => ({
  name,
  sets,
  reps,
  rest,
  step,
  weight: null,
});

export const SPLIT_TEMPLATES: Plan[] = [
  {
    name: 'Push',
    ex: [
      templateExercise('Bankdrücken', 4, 8, 180),
      templateExercise('Schrägbankdrücken', 3, 10, 120),
      templateExercise('Schulterdrücken', 3, 10, 120),
      templateExercise('Seitheben', 3, 15, 60, 1),
      templateExercise('Trizepsdrücken am Kabel', 3, 12, 60),
    ],
  },
  {
    name: 'Pull',
    ex: [
      templateExercise('Klimmzüge', 3, 8, 180),
      templateExercise('Langhantelrudern', 4, 8, 150),
      templateExercise('Latzug', 3, 10, 120),
      templateExercise('Face Pulls', 3, 15, 60),
      templateExercise('Bizepscurls', 3, 12, 60, 1),
    ],
  },
  {
    name: 'Beine',
    ex: [
      templateExercise('Kniebeugen', 4, 8, 180),
      templateExercise('Rumänisches Kreuzheben', 3, 10, 150),
      templateExercise('Beinpresse', 3, 12, 120, 5),
      templateExercise('Beinbeuger', 3, 12, 90),
      templateExercise('Wadenheben', 4, 15, 60),
    ],
  },
];

export const FULL_BODY_TEMPLATE: Plan = {
  name: 'Ganzkörper',
  ex: [
    templateExercise('Kniebeugen', 3, 8, 180),
    templateExercise('Bankdrücken', 3, 8, 180),
    templateExercise('Langhantelrudern', 3, 10, 150),
    templateExercise('Schulterdrücken', 3, 10, 120),
    templateExercise('Bizepscurls', 2, 12, 60, 1),
  ],
};

export const sortedPlans = memoize('plans', () =>
  Object.entries(store.plans)
    .map(([i, p]) => ({ id: i, ...p }))
    .sort((a, b) => (a.order || 0) - (b.order || 0)),
);

export const plannedSets = (p: Plan) => p.ex.reduce((a, e) => a + e.sets, 0);

/** Training order. A custom one is in settings.rota, otherwise all plans take turns.
   Each round goes through the list once. A skipped training stays next until it is done or until one that is
   already done comes again: then a new round starts. "up" lists the trainings as they come next, each one once. */
export const isTraining = (id: string) => id === 'run' || !!store.plans[id];

export const freshRound = (q: Turn[]) => {
  if (q.length && q.every((x) => x.d)) q.forEach((x) => (x.d = false));
  return q;
};

export function trainingTurns() {
  const r = settings().rota,
    raw = (r?.l || '')
      .split(',')
      .map((id, i) => ({ id, d: r?.d?.[i] === '1' }))
      .filter((x) => isTraining(x.id)),
    own = raw.length > 0,
    q = freshRound(own ? raw : sortedPlans().map((p) => ({ id: p.id, d: false })));
  for (const s of [...sortedSessions()].sort((a, b) => a.end - b.end))
    if (!own || s.end > (r?.t ?? 0)) {
      const id = s.kind === 'run' ? 'run' : s.plan;
      if (!q.some((x) => x.id === id)) continue;
      let x = q.find((x) => x.id === id && !x.d);
      if (!x) {
        q.forEach((y) => (y.d = false));
        x = q.find((y) => y.id === id);
      }
      if (x) x.d = true;
      freshRound(q);
    }
  return { q, up: [...new Set([...q.filter((x) => !x.d), ...q].map((x) => x.id))] };
}

/** New plans go to the end. */
export const joinTurns = (ids: string[]) => {
  const r = settings().rota;
  if (r?.l)
    saveEntry(
      'one',
      'settings',
      {
        rota: {
          l: [r.l, ...ids].join(),
          d: (r.d || '').padEnd(r.l.split(',').length, '0') + ids.map(() => 0).join(''),
        },
      },
      'merge',
    );
};

export const trainingName = (id: string) => (id === 'run' ? 'Laufen' : store.plans[id]?.name || 'Plan');

export const planMinutes = (p: WithId<Plan>) => {
  const L = sortedSessions()
    .filter((s) => s.plan === p.id)
    .slice(0, 3)
    .map(minutesOf)
    .filter((m) => m >= 5 && m <= 240);
  const m = L.length ? L.reduce((a, b) => a + b) / L.length : p.ex.reduce((a, e) => a + e.sets * (e.rest + 45), 0) / 60;
  return Math.max(5, Math.round(m / 5) * 5);
};

export const newExercise = (): ExerciseDraft => ({
  name: '',
  sets: 3,
  reps: 8,
  to: 12,
  weight: null,
  rest: 120,
  step: 2.5,
});

export const cleanExercise = (x: ExerciseDraft): PlanExercise | null => {
  const n = String(x.name).trim();
  if (!n) return (showError('Gib der Übung einen Namen.'), null);
  const q = /^\s*(\d+)\s*(?:-|–|bis)\s*(\d+)\s*$/i.exec(String(x.reps ?? ''));
  // "8-12" in a single field works too
  if (q) {
    x.reps = q[1];
    x.to = q[2];
  }
  const s = Math.round(parseNumber(x.sets, 20) || 0),
    a = Math.round(parseNumber(x.reps, 200) || 0),
    b = Math.round(parseNumber(x.to, 200) || 0) || a;
  if (!s || !a) return (showError('Sätze und Wiederholungen müssen mindestens 1 sein.'), null);
  return {
    name: n,
    sets: s,
    reps: Math.min(a, b),
    ...(a !== b ? { to: Math.max(a, b) } : {}),
    weight: parseNumber(x.weight, 999),
    rest: Math.round(parseNumber(x.rest, 900) ?? 120),
    step: Number(x.step) || 2.5,
  };
};
