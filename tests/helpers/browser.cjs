// Shared by all tests: address of the app, browser and a fake Supabase
const { chromium } = require('playwright-core');

// Set by run.mjs. APP talks to the fake Supabase below, LOCAL is built without Supabase.
const APP = process.env.APP_URL;
const LOCAL = process.env.LOCAL_URL;

/** Uses the installed Chrome, then Edge, then the browser of Playwright (npx playwright-core install chromium). */
async function start() {
  const browser = await launch();
  const open = browser.newContext.bind(browser);
  // the service worker has its own test in account.cjs
  browser.newContext = (o = {}) => open({ serviceWorkers: 'block', ...o });
  return browser;
}
async function launch() {
  if (process.env.CHROME) return chromium.launch({ executablePath: process.env.CHROME });
  for (const channel of ['chrome', 'msedge'])
    try {
      return await chromium.launch({ channel });
    } catch {}
  return chromium.launch();
}

/* Runs in the page before the app. Signs in user u1 and answers requests to Supabase from window.__st, which survives
   reloads through localStorage.__db. window.__off = 1 means offline, window.__status = 403 makes writing fail,
   window.__slow delays answers. window.__log lists all requests.
   seed: { 'data/users/u1/lists/<collection>/<id>': data } */
const mock = (seed) => {
  const base = 'data/users/u1/lists/';
  const store = (window.__st = JSON.parse(localStorage.__db || 'null') || seed || {});
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  if (!store[base + 'one/xp'] && !store.__roh) store[base + 'one/xp'] = { seen: 99, day: today };
  delete store.__roh;
  if (!localStorage['tb-user'] && !localStorage.__signedOut) {
    localStorage['tb-user'] = '"u1"';
    localStorage['tb-auth'] = JSON.stringify({
      access_token: 'test',
      refresh_token: 'test',
      token_type: 'bearer',
      expires_in: 36e5,
      expires_at: Math.floor(Date.now() / 1e3) + 36e5,
      user: { id: 'u1', aud: 'authenticated' },
    });
  }
  window.__log = [];
  const save = () => (localStorage.__db = JSON.stringify(store));
  const isObject = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const merge = (a, b) => {
    const r = { ...a };
    for (const k in b) r[k] = isObject(b[k]) && isObject(r[k]) ? merge(r[k], b[k]) : b[k];
    return r;
  };
  const json = (body, status = 200) =>
    new Response(status === 204 ? null : JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  const test = (value, filter) => {
    const [, op, x] = /^(not\.in|eq|gte)\.(.*)$/.exec(filter);
    return op === 'eq' ? value === x : op === 'gte' ? value >= x : !x.slice(1, -1).split(',').includes(value);
  };
  const real = window.fetch;
  window.fetch = async (input, init = {}) => {
    const url = new URL(input.url || input);
    if (url.hostname !== 'test.supabase.co') return real(input, init);
    const method = init.method || 'GET';
    const wait = method === 'GET' ? 15 : 60;
    await new Promise((r) => setTimeout(r, window.__slow || wait));
    if (window.__off) throw new TypeError('Failed to fetch');
    const body = init.body ? JSON.parse(init.body) : null;
    window.__log.push(method + ' ' + url.pathname + url.search);
    if (url.pathname.startsWith('/auth/v1/logout')) return json({}, 204);
    if (url.pathname.startsWith('/auth/v1/token')) {
      if (body.password !== 'richtig')
        return json({ code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }, 400);
      return json({
        access_token: 'test',
        refresh_token: 'test',
        token_type: 'bearer',
        expires_in: 36e5,
        user: { id: 'u1', aud: 'authenticated' },
      });
    }
    if (method !== 'GET' && window.__status) return json({ message: 'refused' }, window.__status);
    if (url.pathname.endsWith('/rpc/merge_entry')) {
      const k = base + body.p_collection + '/' + body.p_id;
      store[k] = store[k] ? merge(store[k], body.p_patch) : body.p_patch;
      save();
      return json(null, 204);
    }
    if (method === 'POST') {
      store[base + body.collection + '/' + body.id] = body.data;
      save();
      return json(null, 201);
    }
    const p = url.searchParams;
    let rows = Object.keys(store).map((k) => {
      const [collection, id] = k.slice(base.length).split('/');
      return { collection, id, data: store[k] };
    });
    for (const f of ['collection', 'id']) if (p.get(f)) rows = rows.filter((r) => test(r[f], p.get(f)));
    if (method === 'DELETE') {
      for (const r of rows) delete store[base + r.collection + '/' + r.id];
      save();
      return json(null, 204);
    }
    if (p.get('order')?.startsWith('data->start')) rows.sort((a, b) => b.data.start - a.data.start);
    const from = Number(p.get('offset') || 0);
    return json(rows.slice(from, from + Number(p.get('limit') || 1000)));
  };
};

/** run.mjs splits long tests: SHARD=1/3 takes every third entry, starting with the second. */
const shard = (list) => {
  const [i, n] = (process.env.SHARD || '0/1').split('/').map(Number);
  return list.filter((_, k) => k % n === i);
};

module.exports = { start, mock, shard, APP, LOCAL };
