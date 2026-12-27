import { clone, deepMerge } from '../lib/util';
import { flush } from './sync';
import type { ActiveWorkout, Collection, Op, Settings, Store } from './types';

/* Every change is applied here first, then waits in the outbox (localStorage) until it is transferred.
   Nothing gets lost without a connection. */

export const storage = {
  get<T>(key: string): T | null {
    try {
      return JSON.parse(localStorage.getItem('tb-' + key) ?? 'null') as T | null;
    } catch {
      return null;
    }
  },
  set(key: string, value: unknown): boolean {
    try {
      localStorage.setItem('tb-' + key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key: string): void {
    try {
      localStorage.removeItem('tb-' + key);
    } catch {
      // storage is blocked: nothing to remove
    }
  },
};

export const COLLECTIONS: Collection[] = ['one', 'plans', 'sessions', 'weights', 'food', 'favs', 'todos'];
const emptyStore = (): Store => ({ one: {}, plans: {}, sessions: {}, weights: {}, food: {}, favs: {}, todos: {} });
export const store: Store = emptyStore();

/** n: running number, tells whether an entry changed again while it was being sent */
export interface OutboxEntry {
  op: Op;
  data: object | null;
  n: number;
}
export const status = {
  /** signed-in user, null in local mode and before signing in */
  uid: null as string | null,
  /** no Supabase configured: everything stays in this browser */
  local: false,
  /** there is something to show */
  ready: false,
  /** the server's state has arrived at least once since the start */
  fresh: false,
  late: false,
  /** seconds until the next attempt, 0 while everything is fine */
  wait: 0,
  warn: '',
  outbox: {} as Record<string, OutboxEntry>,
};
let sequence = 0;

/** Celebrations and saved points wait for this, otherwise they would be based on old data. */
export const hasAllData = (): boolean => status.local || status.fresh;

export function applyChange(c: Collection, id: string, op: Op, data: object | null): void {
  const list = store[c] as Record<string, object | null>;
  if (op === 'del') delete list[id];
  else list[id] = op === 'merge' ? deepMerge(list[id] ?? {}, data ?? {}) : data;
}

let cacheTimer: ReturnType<typeof setTimeout> | undefined;
/** Copy for the next start. May lag behind, the outbox is the safe place. */
export function saveCache(): void {
  clearTimeout(cacheTimer);
  cacheTimer = setTimeout(() => {
    if (status.uid) storage.set('cache-' + status.uid, store);
  }, 300);
}
export function saveOutbox(): void {
  if (status.uid && !storage.set('outbox-' + status.uid, status.outbox))
    status.warn = 'Der Speicher dieses Geräts ist voll. Lass die App offen, bis alles übertragen ist.';
}

export function openLocal(): void {
  status.local = true;
  Object.assign(store, storage.get<Partial<Store>>('local') ?? {});
  status.ready = true;
}
export function openUser(uid: string): void {
  status.uid = uid;
  status.outbox = storage.get<Record<string, OutboxEntry>>('outbox-' + uid) ?? {};
  sequence = Math.max(0, ...Object.values(status.outbox).map((o) => o.n));
  const cache = storage.get<Partial<Store>>('cache-' + uid);
  if (!cache) return;
  Object.assign(store, cache);
  replayOutbox();
  status.ready = true;
}
/** Removes everything personal from this device. */
export function closeUser(): void {
  clearTimeout(cacheTimer);
  clearPendingActive();
  if (status.uid) for (const k of ['cache-', 'outbox-']) storage.remove(k + status.uid);
  for (const k of ['user', 'auth', 'design', 'tokens']) storage.remove(k);
  status.uid = null;
}

export function replayOutbox(): void {
  for (const [k, o] of Object.entries(status.outbox)) {
    const [c, id] = splitKey(k);
    applyChange(c, id, o.op, o.data);
  }
}
export const splitKey = (k: string): [Collection, string] => {
  const i = k.indexOf('/');
  return [k.slice(0, i) as Collection, k.slice(i + 1)];
};

type Entry<C extends Collection> = NonNullable<Store[C][keyof Store[C]]>;
type OneEntry = Required<Store['one']>;
/** Entries may only be merged with parts that fit their type. */
type DeepPartial<T> = T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

export function saveEntry<K extends keyof OneEntry>(
  c: 'one',
  id: K,
  data: DeepPartial<OneEntry[K]> | null,
  op?: Op,
): void;
export function saveEntry<C extends Exclude<Collection, 'one'>>(c: C, id: string, data: Entry<C>, op?: 'set'): void;
export function saveEntry<C extends Exclude<Collection, 'one'>>(
  c: C,
  id: string,
  data: DeepPartial<Entry<C>>,
  op: 'merge',
): void;
export function saveEntry(c: Collection, id: string, data: object | null, op: Op = 'set'): void {
  change(c, id, data && clone(data), op);
}
export const removeEntry = (c: Collection, id: string): void => change(c, id, null, 'del');

/** Undo: puts back entries of any collection. */
export const restoreEntry = (c: Collection, id: string, data: object): void => change(c, id, clone(data), 'set');

function change(c: Collection, id: string, data: object | null, op: Op): void {
  // a new object per change lets memoize() notice it
  Object.assign(store, { [c]: { ...store[c] } });
  applyChange(c, id, op, data);
  if (status.local) {
    storage.set('local', store);
    return;
  }
  const k = c + '/' + id;
  const waiting = status.outbox[k];
  const n = ++sequence;
  if (op === 'merge' && waiting)
    status.outbox[k] =
      waiting.op === 'del'
        ? { op: 'set', data, n }
        : { op: waiting.op, data: deepMerge(waiting.data ?? {}, data ?? {}), n };
  else status.outbox[k] = { op, data, n };
  saveOutbox();
  saveCache();
  flush();
}

export const settings = (): Settings => store.one.settings ?? {};

/* The running workout changes with every tap, so typing is saved with a short delay. */
export const activeWorkout = (): ActiveWorkout | null => (store.one.active?.ex ? store.one.active : null);
/** For code that only runs during a workout. */
export const requireWorkout = (): ActiveWorkout => {
  const a = activeWorkout();
  if (!a) throw new Error('No workout is running');
  return a;
};
let pendingActive: ActiveWorkout | null = null;
let activeTimer: ReturnType<typeof setTimeout> | undefined;
export function clearPendingActive(): void {
  clearTimeout(activeTimer);
  pendingActive = null;
}
export function saveActive(a: ActiveWorkout): void {
  clearPendingActive();
  saveEntry('one', 'active', a);
}
export function saveActiveSoon(a: ActiveWorkout): void {
  store.one = { ...store.one, active: a };
  pendingActive = a;
  clearTimeout(activeTimer);
  activeTimer = setTimeout(flushPendingActive, 600);
}
export function flushPendingActive(): void {
  if (pendingActive) saveActive(pendingActive);
}
/** Data from the server must not overwrite what is just being typed. */
export function replayPendingActive(): void {
  if (pendingActive) store.one = { ...store.one, active: pendingActive };
}

/** Recalculates only after the collection has changed. */
export function memoize<T>(c: Collection, f: () => T): () => T {
  let from: unknown;
  let result: T;
  return () => {
    if (from !== store[c]) {
      from = store[c];
      result = f();
    }
    return result;
  };
}

export const syncLabel = (): string =>
  status.local
    ? 'Nur in diesem Browser gespeichert'
    : status.wait || status.warn
      ? 'Wartet auf Verbindung'
      : Object.keys(status.outbox).length
        ? 'Wird gespeichert'
        : 'Alles gespeichert';
