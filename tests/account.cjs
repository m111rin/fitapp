// Anmeldung, Abgleich mit Supabase, Abmelden, Betrieb ohne Netz
const { start, mock, APP } = require('./helpers/browser.cjs');
const SD = require('./helpers/samples.cjs');
const B = SD.B;
const today = SD.iso(new Date());
let ok = 0;
let bad = 0;
const T = (name, cond, x = '') => {
  if (cond) ok++;
  else {
    bad++;
    console.log('✗', name, JSON.stringify(x));
  }
};

(async () => {
  const b = await start();
  const open = async (seed, { signedOut, ...o } = {}) => {
    const c = await b.newContext({
      viewport: { width: 428, height: 926 },
      locale: 'de-DE',
      timezoneId: process.env.TZ || 'Europe/Berlin',
      reducedMotion: 'reduce',
      ...o,
    });
    await c.route(/fonts\.g/, (r) => r.abort());
    if (signedOut)
      await c.addInitScript(() => sessionStorage.once || (localStorage.__signedOut = sessionStorage.once = '1'));
    await c.addInitScript(mock, seed);
    const p = await c.newPage();
    p.er = [];
    p.on('pageerror', (e) => p.er.push(e.message));
    await p.goto(APP);
    await p.waitForTimeout(500);
    p.tap = async (s) => {
      await p.locator(s).locator('visible=true').first().click();
      await p.waitForTimeout(80);
    };
    p.weight = async (v) => {
      await p.tap('nav [data-v=gewicht]');
      await p.fill('#i-w', v);
      await p.press('#i-w', 'Enter');
      await p.waitForTimeout(50);
    };
    p.server = (k) => p.evaluate((k) => window.__st[k], B + k);
    p.own = () => p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('tb-') && k !== 'tb-tokens'));
    p.end = async () => {
      T('keine Skriptfehler', !p.er.length, p.er);
      await c.close();
    };
    return p;
  };

  // Anmelden
  let p = await open(SD.full(), { signedOut: true });
  T('Anmeldung statt App', (await p.locator('#login').count()) === 1 && (await p.locator('nav').isHidden()));
  T(
    'Eingaben mindestens 16 px',
    await p.evaluate(() =>
      [...document.querySelectorAll('#login input')].every((e) => parseFloat(getComputedStyle(e).fontSize) >= 16),
    ),
  );
  await p.tap('#login button');
  T('leere Felder', /Trag deine E-Mail/.test(await p.textContent('#login-error')));
  await p.fill('#login-mail', 'test@example.com');
  await p.fill('#login-password', 'falsch');
  await p.tap('#login button');
  await p.waitForTimeout(300);
  T('falsches Passwort', /stimmt nicht/.test(await p.textContent('#login-error')), await p.textContent('#login-error'));
  await p.evaluate(() => (window.__off = 1));
  await p.tap('#login button');
  await p.waitForTimeout(300);
  T('Anmelden ohne Netz', /Verbindung/.test(await p.textContent('#login-error')), await p.textContent('#login-error'));
  await p.evaluate(() => (window.__off = 0));
  await p.fill('#login-password', 'richtig');
  await p.press('#login-password', 'Enter');
  await p.waitForTimeout(600);
  T(
    'angemeldet, Daten da',
    (await p.textContent('main h1')) === 'Heute' &&
      (await p.locator('nav').isVisible()) &&
      (await p.locator('.world').count()) === 2,
  );
  await p.reload();
  await p.waitForTimeout(400);
  T('bleibt angemeldet', (await p.locator('#login').count()) === 0);

  // Abmelden: erst wenn alles übertragen ist, dann bleibt nichts Persönliches auf dem Gerät
  await p.weight('81,4');
  await p.waitForTimeout(300);
  T('übertragen', (await p.server('weights/' + today))?.kg === 81.4);
  await p.evaluate(() => (window.__off = 1));
  await p.weight('82');
  await p.waitForTimeout(200);
  T('Hinweis ohne Verbindung', /Keine Verbindung/.test(await p.textContent('#note')));
  await p.tap('.page-head [data-a=menu]');
  await p.tap('[data-a=signout]');
  T(
    'Abmelden wartet auf die Übertragung',
    /noch nicht alles übertragen/.test(await p.textContent('#toast')) && (await p.own()).length > 0,
  );
  await p.evaluate(() => {
    window.__off = 0;
    dispatchEvent(new Event('online'));
  });
  await p.waitForTimeout(500);
  T('nachgeholt', (await p.server('weights/' + today))?.kg === 82);
  await p.evaluate(() => (localStorage.__signedOut = '1'));
  await p.tap('[data-a=signout]');
  await p.waitForTimeout(700);
  T('abgemeldet', (await p.locator('#login').count()) === 1);
  T('nichts Persönliches mehr auf dem Gerät', !(await p.own()).length, await p.own());
  await p.end();

  // Einträge ohne Netz überleben einen Neustart und kommen danach an
  p = await open(SD.full());
  await p.evaluate(() => (window.__off = 1));
  await p.weight('79,9');
  await p.context().addInitScript(() => (window.__off = sessionStorage.off ? 0 : 1));
  await p.reload();
  await p.waitForTimeout(500);
  await p.tap('nav [data-v=gewicht]');
  T('Neustart ohne Netz: Eintrag da', (await p.inputValue('#i-w')) === '79,9', await p.inputValue('#i-w'));
  await p.evaluate(() => (sessionStorage.off = '1'));
  await p.reload();
  await p.waitForTimeout(600);
  T('danach übertragen', (await p.server('weights/' + today))?.kg === 79.9);

  // Zwei Geräte: Einträge für denselben Tag werden zusammengeführt
  await p.evaluate(
    ([k]) => {
      window.__st[k].items.other = { n: 'Vom anderen Gerät', k: 100, p: 5, t: 9 };
      localStorage.__db = JSON.stringify(window.__st);
    },
    [B + 'food/' + today],
  );
  await p.tap('nav [data-v=essen]');
  await p.fill('#fn', 'Shake 130 kcal');
  await p.press('#fn', 'Enter');
  await p.waitForTimeout(300);
  const names = Object.values((await p.server('food/' + today)).items).map((x) => x.n);
  T('beide Einträge bleiben', names.includes('Shake') && names.includes('Vom anderen Gerät'), names);
  await p.evaluate(() => dispatchEvent(new Event('online')));
  await p.waitForTimeout(400);
  T('Eintrag vom anderen Gerät erscheint', /Vom anderen Gerät/.test(await p.textContent('main')));

  // Ein abgelehnter Eintrag blockiert die anderen nicht
  await p.evaluate(() => (window.__status = 400));
  await p.weight('80,1');
  await p.waitForTimeout(300);
  T('Hinweis auf abgelehnten Eintrag', /konnte hier nicht gespeichert/.test(await p.textContent('#note')));
  await p.evaluate(() => (window.__status = 0));
  await p.weight('80,2');
  await p.waitForTimeout(300);
  T('nächster Eintrag kommt an', (await p.server('weights/' + today))?.kg === 80.2);
  await p.end();

  // Mehr als 1000 Einträge
  const many = {};
  for (let i = 0; i < 1500; i++) many[B + 'weights/' + SD.iso(new Date(Date.now() - i * 864e5))] = { kg: 80 };
  p = await open(many);
  await p.waitForTimeout(500);
  T(
    'alle Seiten geladen',
    (await p.evaluate(() => Object.keys(JSON.parse(localStorage['tb-cache-u1']).weights).length)) === 1500,
  );
  await p.end();

  // Sitzung abgelaufen
  p = await open(SD.full());
  await p.evaluate(() => {
    localStorage.__signedOut = '1';
    localStorage.removeItem('tb-auth');
  });
  await p.reload();
  await p.waitForTimeout(900);
  T('ohne Sitzung zur Anmeldung', (await p.locator('#login').count()) === 1);
  await p.end();

  // Service Worker: Die App startet ohne Netz, im Zwischenspeicher liegen nur eigene Dateien
  p = await open(SD.full(), { serviceWorkers: 'allow' });
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload();
  await p.waitForTimeout(500);
  await p.context().setOffline(true);
  await p.reload();
  await p.waitForTimeout(600);
  T('startet ohne Netz', (await p.textContent('main h1')) === 'Heute' && (await p.locator('.world').count()) === 2);
  for (const v of ['todos', 'training', 'gewicht', 'essen']) {
    await p.tap(`nav [data-v=${v}]`);
    T('ohne Netz: ' + v, (await p.locator('main .card').count()) > 0);
  }
  const cached = await p.evaluate(async () => {
    const urls = [];
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) urls.push(r.url);
    return urls;
  });
  T('nur eigene Dateien im Zwischenspeicher', cached.length > 15 && cached.every((u) => u.startsWith(APP)), cached);
  await p.end();

  // Installieren: Hinweis nur auf Apple-Geräten im Browser
  const settingsText = async (o) => {
    const p = await open(SD.full(), o);
    await p.tap('.hud [data-a=menu]');
    const t = await p.textContent('main');
    await p.end();
    return t;
  };
  const iphone =
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1';
  T('Hinweis auf dem iPhone', /Home-Bildschirm/.test(await settingsText({ userAgent: iphone })));
  T('kein Hinweis anderswo', !/Home-Bildschirm/.test(await settingsText({})));

  console.log(ok, 'bestanden,', bad, 'fehlgeschlagen');
  process.exitCode = bad ? 1 : 0;
  await b.close();
})().catch((e) => {
  console.error('ABBRUCH', e.message.slice(0, 600));
  process.exit(1);
});
