import { addDays, isoDate } from '../lib/dates';
import { byId } from '../lib/dom';
import { esc } from '../lib/html';
import { signature } from '../lib/util';
import { iconSvg } from '../ui/icons';
import { render } from '../ui/render';
import { ui } from '../ui/state';
import {
  applyChange,
  COLLECTIONS,
  replayOutbox,
  replayPendingActive,
  saveCache,
  saveOutbox,
  splitKey,
  status,
  store,
  type OutboxEntry,
} from './store';
import type { Json } from './supabase';
import type { Collection, Store } from './types';

/* Sending and fetching never overlap: first the outbox goes out, then the server's state comes in.
   Changes made meanwhile stay in the outbox and are laid over the fetched state. */

const client = async () => (await import('./supabase')).supabase;

/** Same limits as before: enough for all statistics, small enough for the copy on the device. */
const MAX_SESSIONS = 500;
const FOOD_DAYS = 100;
/** Supabase returns at most 1000 rows per request. */
const PAGE = 1000;

class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
const check = (r: { error: { message: string } | null; status: number }): void => {
  if (r.error) throw new RequestError(r.status, r.error.message);
};

let running = false;
let again = false;
let pullWanted = false;
let retryTimer: ReturnType<typeof setTimeout> | undefined;

export const flush = (): void => void sync();
export function refresh(): void {
  if (!status.uid) return;
  pullWanted = true;
  status.wait = 0;
  void sync();
}

async function sync(): Promise<void> {
  if (!status.uid) return;
  if (running) {
    again = true;
    return;
  }
  running = true;
  clearTimeout(retryTimer);
  try {
    do {
      again = false;
      await push();
      if (pullWanted) {
        pullWanted = false;
        try {
          await pull();
        } catch (e) {
          pullWanted = true;
          throw e;
        }
      }
    } while (again);
    status.wait = 0;
  } catch {
    status.wait = Math.min(60, (status.wait || 2) * 2);
    retryTimer = setTimeout(flush, status.wait * 1e3);
  }
  running = false;
  renderNote();
  if (ui.tab === 'settings' || ui.tab === 'design') render();
}

async function push(): Promise<void> {
  for (let k; (k = Object.keys(status.outbox)[0]); ) {
    const o = status.outbox[k];
    try {
      await send(k, o);
    } catch (e) {
      // the database refuses this entry for good: skip it, otherwise it would block all others
      if (!(e instanceof RequestError) || ![400, 409, 413, 422].includes(e.status)) throw e;
      status.warn = 'Ein Eintrag konnte hier nicht gespeichert werden.';
    }
    if (status.outbox[k]?.n === o.n) delete status.outbox[k];
    saveOutbox();
  }
}

async function send(k: string, o: OutboxEntry): Promise<void> {
  const [collection, id] = splitKey(k);
  const db = await client();
  const data = o.data as Json;
  if (o.op === 'del') check(await db.from('entries').delete().match({ collection, id }));
  else if (o.op === 'set') check(await db.from('entries').upsert({ collection, id, data }));
  else check(await db.rpc('merge_entry', { p_collection: collection, p_id: id, p_patch: data }));
}

async function pull(): Promise<void> {
  const db = await client();
  const uid = status.uid;
  const rows: { collection: Collection; id: string; data: Json }[] = [];
  const columns = 'collection,id,data';
  const others = async () => {
    for (let from = 0; ; from += PAGE) {
      const r = await db
        .from('entries')
        .select(columns)
        .not('collection', 'in', '(sessions,food)')
        .order('collection')
        .order('id')
        .range(from, from + PAGE - 1);
      check(r);
      rows.push(...(r.data ?? []));
      if ((r.data ?? []).length < PAGE) return;
    }
  };
  const recent = async () => {
    const [s, f] = await Promise.all([
      db
        .from('entries')
        .select(columns)
        .eq('collection', 'sessions')
        .order('data->start', { ascending: false })
        .limit(MAX_SESSIONS),
      db
        .from('entries')
        .select(columns)
        .eq('collection', 'food')
        .gte('id', addDays(isoDate(), -FOOD_DAYS)),
    ]);
    check(s);
    check(f);
    rows.push(...(s.data ?? []), ...(f.data ?? []));
  };
  await Promise.all([others(), recent()]);
  if (uid !== status.uid) return;

  const before = Object.fromEntries(COLLECTIONS.map((c) => [c, store[c]])) as unknown as Store;
  const wasReady = status.ready;
  const wasFresh = status.fresh;
  for (const c of COLLECTIONS) Object.assign(store, { [c]: {} });
  for (const r of rows) applyChange(r.collection, r.id, 'set', r.data as object);
  replayOutbox();
  replayPendingActive();
  let changed = false;
  for (const c of COLLECTIONS)
    if (signature(before[c]) === signature(store[c])) Object.assign(store, { [c]: before[c] });
    else changed = true;
  status.ready = status.fresh = true;
  status.late = false;
  saveCache();
  if (changed || !wasReady || !wasFresh) render();
}

/** Line above the page: only appears when something is wrong. */
export function renderNote(): void {
  const t =
    status.warn ||
    (status.local
      ? 'Du bist hier nicht angemeldet. Deine Einträge bleiben nur in diesem Browser.'
      : status.wait
        ? 'Keine Verbindung. Deine Einträge sind auf diesem Gerät gesichert und werden automatisch übertragen.'
        : status.late
          ? 'Deine Daten sind gerade nicht erreichbar. Was du siehst, ist vielleicht nicht aktuell.'
          : '');
  byId('note').hidden = !t;
  byId('note').innerHTML = t ? `<div class="row">${iconSvg('info', 20)}<span>${esc(t)}</span></div>` : '';
}
