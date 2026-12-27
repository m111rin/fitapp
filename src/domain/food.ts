import { saveEntry, store } from '../data/store';
import type { Favorite, FoodItem, WithId } from '../data/types';
import { nameKey, parseNumber } from '../lib/format';

export const foodItems = (d: string): WithId<FoodItem>[] =>
  Object.entries(store.food[d]?.items || {})
    .flatMap(([id, x]) => (x ? [{ id, ...x }] : []))
    .sort((a, b) => a.t - b.t);

export const eatenOn = (d: string) =>
  foodItems(d).reduce((a, x) => ({ k: a.k + (x.k || 0), p: a.p + (x.p || 0) }), { k: 0, p: 0 });

/** Eaten before: these values are used again. The latest entry wins, favorites come first. */
export const knownFoods = () => {
  const o: Record<string, FoodItem | Favorite> = {};
  for (const d of Object.keys(store.food).sort()) for (const x of foodItems(d)) if (x.k != null) o[nameKey(x.n)] = x;
  for (const x of sortedFavorites()) o[nameKey(x.n)] = x;
  return o;
};

export const recentFoods = (d: string) => {
  const seen = new Set([...sortedFavorites(), ...foodItems(d)].map((x) => nameKey(x.n))),
    o: WithId<FoodItem>[] = [];
  for (const q of Object.keys(store.food).sort().reverse())
    for (const x of foodItems(q).reverse()) {
      const k = nameKey(x.n);
      if (x.k != null && !seen.has(k)) {
        seen.add(k);
        o.push(x);
      }
    }
  return o;
};

/** Values that are already in the text, for example "Shake 130 kcal, 25 g Protein". */
export const parseTypedFood = (s: string): { n: string; k: number | null; p: number | null } | null => {
  const k = /(\d+(?:[.,]\d+)?)\s*(?:kcal|kalorien)(?![a-zäöüß])/i.exec(s);
  if (!k) return null;
  let n = s.replace(k[0], ' ');
  const p =
    /(\d+(?:[.,]\d+)?)\s*g?\s*(?:protein|eiwei(?:ß|ss))/i.exec(n) ||
    /(?:protein|eiwei(?:ß|ss)):?\s*(\d+(?:[.,]\d+)?)\s*g?/i.exec(n);
  if (p) n = n.replace(p[0], ' ');
  n = n
    .replace(/\s+/g, ' ')
    .replace(/\s+([,;])/g, '$1')
    .replace(/^[\s,;:–-]+|[\s,;:–-]+$/g, '');
  return { n: n || 'Essen', k: parseNumber(k[1], 20000), p: p ? parseNumber(p[1], 2000) : null };
};

export const sortedFavorites = () =>
  Object.entries(store.favs)
    .map(([i, x]) => ({ id: i, ...x }))
    .sort((a, b) => (b.u || 0) - (a.u || 0) || a.n.localeCompare(b.n));

export const saveFood = (d: string, i: string, x: Partial<FoodItem> | null) =>
  saveEntry('food', d, { date: d, items: { [i]: x } }, 'merge');
