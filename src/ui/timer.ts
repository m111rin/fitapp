import { activeWorkout } from '../data/store';
import type { ActiveWorkout } from '../data/types';
import { byId, findById, patchHtml } from '../lib/dom';
import { minSec } from '../lib/format';
import { button } from './components';
import { ui } from './state';

let audio: AudioContext | null = null;
let beepedAt = 0;

/** iOS only allows sound after a tap, so every button that starts a rest calls this. */
export const unlockSound = (): void => {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    // no sound on this device
  }
};

function beep(): void {
  if (audio) {
    const ctx = audio;
    [0, 0.22, 0.44].forEach((t, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = i === 2 ? 1175 : 880;
      o.connect(g);
      g.connect(ctx.destination);
      const s = ctx.currentTime + t;
      g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(0.5, s + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, s + 0.18);
      o.start(s);
      o.stop(s + 0.2);
    });
  }
  // missing in Safari
  if ('vibrate' in navigator) navigator.vibrate([250, 120, 250]);
}

/** Rest timer at the bottom of a workout. */
export function renderDock(): void {
  const a = activeWorkout();
  const dock = byId('dock');
  dock.hidden = !(ui.tab === 'workout' && a && a.kind !== 'run');
  if (dock.hidden) return;
  patchHtml(
    dock,
    a?.rest
      ? `<div class="rest" id="rest" data-own><div class="meter"><i id="rb"></i></div><div class="row"><div class="grow"><span class="small muted" id="rl"></span><span class="time" id="rt" role="timer"></span></div>${button('−15', 'rest', { v: -15, say: '15 Sekunden kürzer' })}${button('+15', 'rest', { v: 15, say: '15 Sekunden länger' })}${button('Fertig', 'restoff', { kind: 'primary' })}</div></div>`
      : `<div class="rest" id="idle"><div class="row"><b class="grow">Pause</b>${[60, 90, 120, 180].map((s) => button(minSec(s), 'reston', { v: s })).join('')}</div></div>`,
  );
}

export function tickRest(a: ActiveWorkout): void {
  const r = a.rest;
  if (!r) return;
  const now = Date.now();
  const over = now >= r.end;
  if (over && beepedAt !== r.end) {
    beepedAt = r.end;
    if (now - r.end < 3e3) beep();
  }
  if (!findById('rt')) return;
  byId('rest').classList.toggle('over', over);
  byId('rl').textContent = over ? 'Pause vorbei' : 'Pause';
  byId('rt').textContent = over ? '+' + minSec(Math.floor((now - r.end) / 1e3)) : minSec(Math.ceil((r.end - now) / 1e3));
  byId('rb').style.width = Math.max(0, Math.min(100, ((r.end - now) / (r.end - r.start)) * 100)) + '%';
}

export const setRest = (a: ActiveWorkout, seconds: number): void => {
  const n = Date.now();
  a.rest = seconds > 0 ? { start: n, end: n + seconds * 1e3 } : null;
};

let wakeLock: WakeLockSentinel | null = null;
/** Keeps the screen on during a workout, but not while running. */
export async function keepAwake(): Promise<void> {
  const a = activeWorkout();
  if (!a || a.kind === 'run' || ui.tab !== 'workout' || (wakeLock && !wakeLock.released)) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
  } catch {
    // not supported or battery saver: the screen just turns off as usual
  }
}
