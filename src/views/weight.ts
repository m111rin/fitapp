import { settings, store } from '../data/store';
import { strengthDelta, strengthProgress } from '../domain/sessions';
import { trendLabel, weightAverage, weightEntries, weightTrend } from '../domain/weight';
import { addDays, isoDate, relativeDay } from '../lib/dates';
import { countLabel, formatNumber } from '../lib/format';
import { actionAttr, badge, button, pageHead, sectionHead, segmented, stepper } from '../ui/components';
import { iconSvg } from '../ui/icons';
import { strengthRow } from '../ui/rows';
import { ui } from '../ui/state';

export const weightField = () => {
  const t = isoDate(),
    done = store.weights[t]?.kg,
    v = ui.w ?? done ?? weightEntries().at(-1)?.v;
  return `<div class="row"><div class="grow">${stepper('w', v, 'Gewicht in kg', 'z. B. 80,0')}</div>${button(done ? 'Ändern' : 'Eintragen', 'wsave', { kind: 'primary' })}</div>`;
};

export function weightView() {
  const W = weightEntries(),
    t = isoDate(),
    l = W.at(-1),
    g = settings().dir,
    tr = weightTrend(W),
    from = addDays(t, -ui.range + 1),
    R = W.filter((w) => w.d >= from);
  const fits =
    tr == null || !g
      ? ''
      : (g === 'zu' ? tr >= 0.05 : g === 'ab' ? tr <= -0.05 : Math.abs(tr) < 0.2)
        ? 'Passt zu deinem Ziel'
        : 'Läuft gerade gegen dein Ziel';
  const hint =
    fits ||
    (W.length < 2
      ? 'Ab dem zweiten Eintrag siehst du hier deinen Verlauf.'
      : tr == null
        ? 'Der Wochentrend erscheint nach gut einer Woche.'
        : '');
  const K = strengthProgress(from)
      .filter((x) => x.a.length > 1)
      .slice(0, 4),
    up = K.filter((x) => strengthDelta(x.a[0], x.a[x.a.length - 1]).s > 0).length;
  const rows = W.map((w, i) => ({ ...w, c: i ? w.v - W[i - 1].v : null }))
    .reverse()
    .slice(0, ui.wmore || 7);
  return (
    pageHead('Gewicht', l ? '' : 'Trag dein erstes Gewicht ein') +
    `<div class="${l ? 'columns' : 'narrow stack'}"><div class="column">
  ${
    l
      ? `<section class="card stack"><div class="row top"><div class="grow"><p class="muted small">7-Tage-Schnitt</p><p class="figure">${formatNumber(weightAverage(W, l.d), 1, 1)} <small>kg</small></p></div>${tr != null ? badge(trendLabel(tr)) : ''}</div>
    ${hint ? `<p class="muted small" style="margin-top:-8px">${hint}</p>` : ''}
    ${
      W.length < 2
        ? ''
        : segmented(
            'range',
            [
              [30, '30 Tage'],
              [90, '90 Tage'],
              [365, '1 Jahr'],
            ],
            ui.range,
            'Zeitraum',
          )
    }
    ${W.length < 2 ? '' : R.length > 1 ? '<svg class="chart" id="ch" data-own role="img" aria-label="Gewichtsverlauf. Alle Werte stehen unten in der Liste."></svg><p class="muted small" id="ch-tip">Punkte: Tageswert, Linie: 7-Tage-Schnitt</p>' : '<p class="muted">Für ein Diagramm braucht es zwei Einträge in diesem Zeitraum.</p>'}</section>`
      : ''
  }
  ${W.length ? `<section style="--ord:4">${sectionHead('Alle Einträge')}<ul class="card list list-card">${rows.map((w) => `<li data-k="${w.d}"><button type="button" class="list-row"${actionAttr('wedit', w.d)}><span class="grow">${relativeDay(w.d)}</span><span class="muted small num">${w.c == null || Math.abs(w.c) < 0.05 ? '' : (w.c > 0 ? '+' : '−') + formatNumber(Math.abs(w.c), 1, 1)}</span><b class="num">${formatNumber(w.v, 1, 1)} kg</b><span class="tail">${iconSvg('right', 18)}</span></button></li>`).join('')}</ul>${W.length > rows.length ? `<div style="margin-top:12px">${button('Ältere anzeigen', 'wmore', { kind: 'raised wide' })}</div>` : ''}</section>` : ''}
  </div><div class="column">
  <section class="card stack" style="--ord:1"><div class="row"><h3 class="grow">Heute</h3>${store.weights[t] ? badge('Eingetragen', 'check') : ''}</div>${weightField()}${W.length ? '' : '<p class="muted small">Wieg dich am besten morgens vor dem Frühstück, dann sind die Werte vergleichbar.</p>'}<div>${button('Anderen Tag nachtragen', 'wadd', { kind: 'plain', icon: 'calplus' })}</div></section>
  ${K.length ? `<section class="card" style="--ord:3"><h3>Deine Kraft im selben Zeitraum</h3><p class="muted small">${up ? `Stärker bei ${up} von ${countLabel(K.length, 'Übung', 'Übungen')}` : 'Noch keine Steigerung in diesem Zeitraum'}. Verglichen wird dein bester Satz am ersten und am letzten Trainingstag.</p><ul class="list strength" style="margin-top:6px">${K.map(strengthRow).join('')}</ul></section>` : ''}
  </div></div>`
  );
}
