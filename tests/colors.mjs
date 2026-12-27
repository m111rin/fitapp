// Kontrast in allen Themen, mit allen Akzentfarben und mit wilden eigenen Farben
import { join } from 'node:path';
import { createServer } from 'vite';
import helpers from './helpers/browser.cjs';

const { start } = helpers;

// the module needs a page, so the development server delivers it to a browser
const vite = await createServer({
  root: join(import.meta.dirname, '..'),
  logLevel: 'error',
  server: { port: 0, host: 'localhost' },
});
await vite.listen();
const browser = await start();
const page = await browser.newPage();
await page.goto(vite.resolvedUrls.local[0]);

/** Name, text colour, background, required contrast */
const PAIRS = [
  ['Schrift/Karte', 'ink', 'card', 4.5],
  ['Schrift/Grund', 'inkb', 'bg', 4.5],
  ['Nebentext/Karte', 'mut', 'card', 4.5],
  ['Nebentext/Feld', 'mut', 'fill', 4.5],
  ['Nebentext/Grund', 'mutb', 'bg', 4.5],
  ['Nebentext/Status', 'softm', 'soft', 4.5],
  ['Schrift/Status', 'softi', 'soft', 4.5],
  ['Knopf', 'onacc', 'acc', 4],
  ['Akzenttext/Karte', 'acct', 'card', 4.5],
  ['Akzenttext/Grund', 'acctb', 'bg', 4.5],
  ['Reiter', 'softt', 'soft', 4.5],
  ['Warnrot', 'bad', 'card', 4.5],
  ['Flamme', 'fire', 'card', 2.3],
  ['Flamme/Text', 'firet', 'card', 4.5],
  ['Flamme/Fläche', 'firet', 'fires', 4.5],
  ['auf Flamme', 'onfire', 'fire', 3],
  ['Schrift/Truhe', 'firei', 'fires', 4.5],
  ['Nebentext/Truhe', 'firem', 'fires', 4.5],
  ['Reiter aktiv', 'tabt', 'tab', 4.5],
  ['Text/Eingabe im Satz', 'mutc', 'card', 4.5],
  ['Kontur/Karte', 'rim', 'card', 1.15],
  ['Haken offen', 'off', 'card', 2.1],
  ['Balken/Spur', 'accg', 'track', 1.8],
  ['Schrift/Schieber', 'pillt', 'pill', 4.5],
  ['Status/Grund', 'soft', 'bg', 1.045],
];
const { errors, checked } = await page.evaluate(async (PAIRS) => {
  const { Theme } = await import('/src/ui/theme.ts');
  const errors = [];
  let checked = 0;
  function check(name, tokens) {
    checked++;
    for (const [pair, a, b, min] of PAIRS) {
      const c = Theme.con(tokens[a], tokens[b]);
      if (!(c >= min - 0.01)) errors.push(`${name} ${pair} ${c.toFixed(2)}`);
    }
  }
  for (const mode of ['light', 'dark'])
    for (const theme in Theme.LIST) {
      check(theme, Theme.tokens(Theme.palette({ theme, mode })));
      for (const [acc] of Theme.ACCENTS) check(theme + acc, Theme.tokens(Theme.palette({ theme, mode, acc })));
    }
  // auch wilde eigene Kombinationen
  const X = ['#000000', '#ffffff', '#808080', '#ffff00', '#ff00ff', '#0000ff', '#00ff00', '#7f1d1d'];
  for (const bg of X)
    for (const card of X)
      for (const ink of X)
        for (const acc of X) check([bg, card, ink, acc].join(), Theme.tokens({ bg, card, ink, acc }));
  return { errors, checked };
}, PAIRS);

console.log(checked, 'Farbkombinationen geprüft, Kontrastfehler:', errors.length, ...errors.slice(0, 14));
process.exitCode = errors.length ? 1 : 0;
await browser.close();
await vite.close();
