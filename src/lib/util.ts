type Dict = Record<string, unknown>;

export const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o)) as T;
export const newId = (): string => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const isObject = (x: unknown): x is Dict => !!x && typeof x === 'object' && !Array.isArray(x);

/** Objects are merged recursively, everything else is replaced. Same rule as merge_entry() in the database. */
function mergeDicts(a: Dict, b: Dict): Dict {
  const r: Dict = { ...a };
  for (const k in b) {
    const from = r[k];
    const to = b[k];
    r[k] = isObject(to) && isObject(from) ? mergeDicts(from, to) : to;
  }
  return r;
}
export const deepMerge = <T extends object>(a: T, b: object): T => mergeDicts(a as Dict, b as Dict) as T;

/** Comparable text that does not depend on the order of keys. */
export const signature = (o: unknown): string =>
  JSON.stringify(o, (_, v: unknown) =>
    isObject(v) ? Object.fromEntries(Object.entries(v).sort((a, b) => (a[0] < b[0] ? -1 : 1))) : v,
  );
