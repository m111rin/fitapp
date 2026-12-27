/// <reference lib="webworker" />
export {};
declare const self: ServiceWorkerGlobalScope;

/* Offline support. Only the files of the app itself are cached, never data: requests to Supabase go to another
   origin and are not touched here. Personal entries are kept by src/data/store.ts and removed when signing out. */

/* Both are filled in by the build, see vite.config.ts. A new version therefore always has a new cache name. */
const VERSION = '__VERSION__';
const FILES = '__FILES__' as unknown as string[];
const CACHE = 'app-' + VERSION;

self.addEventListener('install', (e) => {
  // "reload" bypasses the browser cache, so index.html and its files always belong together
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

/* A new version takes over once all windows of the old one are closed. Otherwise the open page would ask for
   files that no longer exist. */
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('app-') && k !== CACHE).map((k) => caches.delete(k)))),
  );
});

self.addEventListener('fetch', (e) => {
  const { request } = e;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  const key = request.mode === 'navigate' ? '/' : request;
  e.respondWith(caches.open(CACHE).then(async (c) => (await c.match(key)) ?? fetch(request)));
});
