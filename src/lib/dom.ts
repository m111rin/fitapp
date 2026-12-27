/** Elements of index.html and of the current view. Callers that expect a missing element use findById. */
export const byId = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
export const findById = <T extends HTMLElement = HTMLElement>(id: string): T | null =>
  document.getElementById(id) as T | null;
export const inputById = (id: string): HTMLInputElement => byId<HTMLInputElement>(id);

/** Closes the keyboard. */
export const blurInput = (): void => {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
};

export const prefersCalm = (): boolean => matchMedia('(prefers-reduced-motion:reduce)').matches;

/* Only touches what changed, so inputs, focus and transitions survive a redraw.
   data-k marks list items, data-own marks elements that draw themselves. */
function patchNode(a: ChildNode, b: ChildNode): void {
  if (a instanceof Element && b instanceof Element) {
    const from = a as HTMLElement;
    const to = b as HTMLElement;
    if (from.nodeName !== to.nodeName || from.id !== to.id || from.dataset?.k !== to.dataset?.k) return from.replaceWith(to);
    if (from.dataset && 'own' in from.dataset && 'own' in to.dataset) return;
    for (const n of from.getAttributeNames()) if (!to.hasAttribute(n)) from.removeAttribute(n);
    for (const n of to.getAttributeNames()) {
      const v = to.getAttribute(n) ?? '';
      if (from.getAttribute(n) !== v) from.setAttribute(n, v);
    }
    patchChildren(from, to);
    if (
      (from instanceof HTMLInputElement && to instanceof HTMLInputElement) ||
      (from instanceof HTMLSelectElement && to instanceof HTMLSelectElement)
    ) {
      if (from instanceof HTMLInputElement && from.type === 'checkbox') from.checked = (to as HTMLInputElement).checked;
      else if (from !== document.activeElement && from.value !== to.value) from.value = to.value;
    }
    return;
  }
  if (a.nodeType !== b.nodeType) return a.replaceWith(b);
  if (a instanceof CharacterData && b instanceof CharacterData && a.data !== b.data) a.data = b.data;
}

function patchChildren(a: ParentNode & Node, b: ParentNode & Node): void {
  const current = [...a.childNodes];
  const next = [...b.childNodes];
  next.forEach((n, i) => {
    const c = current[i];
    if (c) patchNode(c, n);
    else a.append(n);
  });
  for (const extra of current.slice(next.length)) extra.remove();
}

export function patchHtml(el: Element, html: string): void {
  const t = document.createElement('template');
  t.innerHTML = html;
  // the template lives in another document: adopt its nodes so instanceof and value checks work
  patchChildren(el, document.importNode(t.content, true));
}
