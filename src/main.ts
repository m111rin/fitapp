import './styles/index.css';
import { currentDesign } from './data/design';
import { openLocal, openUser, status, storage } from './data/store';
import { refresh, renderNote } from './data/sync';
import { byId } from './lib/dom';
import { listen } from './ui/events';
import { iconSvg } from './ui/icons';
import { preloadViews, render } from './ui/render';
import { Theme } from './ui/theme';

const configured = !!import.meta.env.VITE_SUPABASE_URL && !!import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

function start(uid: string): void {
  storage.set('user', uid);
  openUser(uid);
  render();
  refresh();
  setTimeout(() => {
    if (status.fresh) return;
    status.late = status.ready = true;
    renderNote();
    render();
  }, 10_000);
  void watchSession();
}

async function login(): Promise<void> {
  const { showLogin } = await import('./views/login');
  showLogin(start);
}

/** Back to the sign-in page if the session has ended. Being offline does not count as signed out. */
async function watchSession(): Promise<void> {
  const { supabase } = await import('./data/supabase');
  supabase.auth.onAuthStateChange((event) => {
    if (event === 'SIGNED_OUT') endSession();
  });
  const { data, error } = await supabase.auth.getSession();
  if (!data.session && !error) endSession();
}
/** Entries that are not transferred yet stay in the outbox for the next sign-in. */
function endSession(): void {
  if (!storage.get('user')) return;
  storage.remove('user');
  location.reload();
}

/** Apple devices show their system font, all others load Inter. */
function loadFont(): void {
  if (/Mac|iP(hone|ad|od)/.test(navigator.userAgent)) return;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Inter:opsz,wght@14..32,400..700&display=swap';
  document.head.append(l);
}

Theme.paint(currentDesign());
byId('mini').querySelector('button')?.insertAdjacentHTML('beforeend', iconSvg('gear', 20));
listen();
const user = storage.get<string>('user');
if (!configured) {
  openLocal();
  renderNote();
  render();
} else if (user) start(user);
else void login();

loadFont();
void preloadViews();
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // the app also works without it, just not offline
  });
