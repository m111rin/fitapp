// Builds the app twice (with a fake Supabase and in local mode) and runs the tests side by side.
//   npm test                      all
//   npm test -- runs streak       only these
//   MOTION=1 npm test functions   with animations instead of reduced motion
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import { availableParallelism, tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { build } from 'vite';

const TESTS = [
  'functions',
  'widths',
  'cat',
  'overlap',
  'runs',
  'dialogs',
  'order',
  'streak',
  'account',
  'levelup',
  'colors',
];
const here = import.meta.dirname;
const picked = process.argv.slice(2);
const unknown = picked.filter((t) => !TESTS.includes(t));
if (unknown.length) {
  console.error(`Unknown: ${unknown.join(', ')}. Available: ${TESTS.join(', ')}`);
  process.exit(1);
}

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.woff': 'font/woff',
};
async function serve(dir) {
  const server = createServer((req, res) => {
    const file = resolve(join(dir, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html')));
    if (!file.startsWith(dir) || !existsSync(file)) return res.writeHead(404).end();
    res.writeHead(200, {
      'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
    });
    createReadStream(file).pipe(res);
  });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
  return { url: `http://localhost:${server.address().port}/`, close: () => server.close() };
}

const root = mkdtempSync(join(tmpdir(), 'fitapp-test-'));
async function app(name, url, key) {
  process.env.VITE_SUPABASE_URL = url;
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY = key;
  await build({ logLevel: 'warn', build: { outDir: join(root, name), emptyOutDir: true } });
  return serve(join(root, name));
}
const online = await app('online', 'https://test.supabase.co', 'test');
const local = await app('local', '', '');

/* The app depends on the time of day: early bonus between 4 and 9, the cat sleeps at night. A time zone where it is
   afternoon right now makes the tests independent of that. streak.cjs sets its own clock and calculates in Berlin time. */
const offset = Math.min(14, 15 - new Date().getUTCHours());
const zone = offset === 0 ? 'Etc/GMT' : `Etc/GMT${offset > 0 ? '-' : '+'}${Math.abs(offset)}`;

// long tests are split by screen size
const PARTS = { widths: 5, dialogs: 5, overlap: 3 };
const queue = TESTS.filter((t) => !picked.length || picked.includes(t)).flatMap((t) =>
  Array.from({ length: PARTS[t] ?? 1 }, (_, i) => ({ t, shard: `${i}/${PARTS[t] ?? 1}` })),
);
const failed = [];
async function worker() {
  for (let next; (next = queue.shift());) {
    const { t, shard } = next;
    const name = shard === '0/1' ? t : `${t} ${shard}`;
    const started = Date.now();
    let out = '';
    const code = await new Promise((ok) => {
      const file = ['.cjs', '.mjs'].map((e) => join(here, t + e)).find((f) => existsSync(f));
      const child = spawn(process.execPath, [file], {
        cwd: here,
        env: {
          ...process.env,
          APP_URL: online.url,
          LOCAL_URL: local.url,
          SHARD: shard,
          TZ: t === 'streak' ? 'Europe/Berlin' : zone,
        },
      });
      child.stdout.on('data', (d) => (out += d));
      child.stderr.on('data', (d) => (out += d));
      child.on('close', ok);
    });
    if (code) failed.push(name);
    console.log(`\n${name}: ${code ? 'FAILED' : 'ok'}, ${Math.round((Date.now() - started) / 1000)} s\n${out.trim()}`);
  }
}
await Promise.all(Array.from({ length: Math.max(1, Math.min(6, availableParallelism() >> 1)) }, worker));
online.close();
local.close();
rmSync(root, { recursive: true, force: true });
console.log(failed.length ? `\nFailed: ${failed.join(', ')}` : '\nAll passed.');
process.exit(failed.length ? 1 : 0);
