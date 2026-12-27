import { exerciseHistory, type Lift, oneRepMax } from '../domain/sessions';
import { weightAverage, weightEntries } from '../domain/weight';
import { addDays, daysBetween, formatDay, isoDate, relativeDay } from '../lib/dates';
import { findById } from '../lib/dom';
import { formatNumber, setLabel } from '../lib/format';
import { type Point, smoothPath } from './components';
import { ui } from './state';

/** v: line, raw: dot, b: set behind the value */
interface ChartPoint {
  d: string;
  v: number;
  raw?: number;
  b?: Lift;
}
interface ChartState {
  s: Element;
  pts: ChartPoint[];
  x: (d: string) => number;
  y: (v: number) => number;
  H: number;
  tip: (p: ChartPoint) => string;
  rest: string;
}
const chartStates: Record<string, ChartState> = {};

function lineChart(id: string, pts: ChartPoint[], from: string, to: string, tip: (p: ChartPoint) => string) {
  const s = document.querySelector(`svg[id="${id}"]`);
  if (!s || !pts.length) return;
  const w = Math.round(s.getBoundingClientRect().width),
    H = 200;
  if (!w) return;
  const all = pts.flatMap((p) => (p.raw == null ? [p.v] : [p.v, p.raw]));
  let lo = Math.min(...all),
    hi = Math.max(...all);
  const st = [0.5, 1, 2, 5, 10, 20, 50, 100].find((q) => (hi - lo) / q <= 3.2) || 200;
  lo = Math.floor(lo / st) * st;
  hi = Math.ceil(hi / st) * st;
  if (hi === lo) {
    lo -= st;
    hi += st;
  }
  const R = 42,
    days = Math.max(1, daysBetween(from, to)),
    x = (d: string) => 5 + (daysBetween(from, d) / days) * (w - R - 12),
    y = (v: number) => 10 + ((hi - v) / (hi - lo)) * (H - 38),
    base = y(lo);
  let g = '';
  for (let v = lo; v <= hi + 1e-9; v += st)
    g += `<line class="grid" x1="0" x2="${w - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${w}" y="${y(v) + 4.5}" text-anchor="end">${formatNumber(v, 1)}</text>`;
  const n = Math.min(days, w > 520 ? 4 : 2);
  for (let i = 0; i <= n; i++) {
    const d = addDays(from, Math.round((days * i) / n));
    g += `<text x="${i === 0 ? 0 : i === n ? w - R : x(d)}" y="${H - 5}" text-anchor="${i === 0 ? 'start' : i === n ? 'end' : 'middle'}">${d === isoDate() ? 'Heute' : formatDay(d, { day: 'numeric', month: 'short' })}</text>`;
  }
  const P = pts.map((p): Point => [x(p.d), y(p.v)]),
    last = pts[pts.length - 1],
    c = smoothPath(P);
  if (P.length > 1) g += `<path class="area" d="${c}L${x(last.d)} ${base}L${P[0][0]} ${base}Z"/>`;
  g += pts
    .map((p) =>
      p.raw == null ? '' : `<circle class="raw" cx="${x(p.d)}" cy="${y(p.raw)}" r="${pts.length > 70 ? 2 : 3}"/>`,
    )
    .join('');
  if (P.length > 1) g += `<path class="curve" d="${c}"/>`;
  s.innerHTML = g + '<g class="probe"></g>';
  chartStates[id] = { s, pts, x, y, H, tip, rest: findById(id + '-tip')?.textContent ?? '' };
  markPoint(id, last, true);
}

function markPoint(id: string, p: ChartPoint, rest = false) {
  const c = chartStates[id];
  if (!c) return;
  const px = c.x(p.d),
    py = c.y(p.v);
  const probe = c.s.querySelector('.probe');
  if (probe)
    probe.innerHTML =
    (rest ? '' : `<line class="cross" x1="${px}" x2="${px}" y1="6" y2="${c.H - 28}"/>`) +
    `<circle class="mark" cx="${px}" cy="${py}" r="6"/>`;
  const t = findById(id + '-tip');
  if (t) t.textContent = rest ? c.rest : c.tip(p);
}

const chartOf = (e: PointerEvent) => (e.target instanceof Element ? e.target.closest('svg.chart') : null);

/** Shows the value next to the finger or mouse. */
export function probeChart(e: PointerEvent) {
  const s = chartOf(e),
    c = s && chartStates[s.id];
  if (!c) return;
  const px = e.clientX - s.getBoundingClientRect().left;
  markPoint(
    s.id,
    c.pts.reduce((a, b) => (Math.abs(c.x(b.d) - px) < Math.abs(c.x(a.d) - px) ? b : a)),
  );
}

const setTip = (id: string, t: string) => {
  const tip = findById(id + '-tip');
  if (tip) tip.textContent = t;
};

/** Back to the latest value once the mouse has left. */
export function resetProbe(e: PointerEvent) {
  const s = chartOf(e);
  const c = s && chartStates[s.id];
  if (c && e.pointerType === 'mouse' && !s.contains(e.relatedTarget as Node | null))
    markPoint(s.id, c.pts[c.pts.length - 1], true);
}

export function drawCharts() {
  if (findById('ch')) {
    const W = weightEntries(),
      t = isoDate(),
      from = addDays(t, -ui.range + 1);
    setTip('ch', 'Punkte: Tageswert, Linie: 7-Tage-Schnitt');
    lineChart(
      'ch',
      W.filter((x) => x.d >= from).map((x) => ({ d: x.d, v: weightAverage(W, x.d), raw: x.v })),
      from,
      t,
      (p) => `${relativeDay(p.d)}: ${formatNumber(p.raw, 1, 1)} kg, Schnitt ${formatNumber(p.v, 1, 1)} kg`,
    );
  }
  if (findById('xch') && ui.draft?.type === 'ex') {
    const x = exerciseHistory(ui.draft.name);
    setTip('xch', x.w ? 'Geschätztes Maximum in kg' : 'Meiste Wiederholungen in einem Satz');
    lineChart(
      'xch',
      x.a.map((b) => ({ d: b.d, v: x.w ? oneRepMax(b) : b.r, b })),
      x.a[0].d,
      x.a[x.a.length - 1].d,
      (p) => `${relativeDay(p.d)}: ${p.b ? setLabel(p.b) : ''}${x.w ? `, geschätzt ${formatNumber(p.v, 1)} kg` : ''}`,
    );
  }
}
