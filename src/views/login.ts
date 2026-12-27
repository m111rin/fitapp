import { byId, findById, inputById } from '../lib/dom';
import { button, field } from '../ui/components';

const message = (status: number | undefined, code: string | undefined): string =>
  code === 'invalid_credentials'
    ? 'E-Mail oder Passwort stimmt nicht.'
    : code === 'email_not_confirmed'
      ? 'Diese E-Mail-Adresse ist noch nicht bestätigt.'
      : status === 429
        ? 'Zu viele Versuche. Warte kurz und versuch es noch mal.'
        : 'Die Anmeldung hat nicht geklappt. Prüf deine Verbindung und versuch es noch mal.';

/** Sign-in page. Accounts are created in the Supabase dashboard, there is no sign-up. */
export function showLogin(onUser: (uid: string) => void): void {
  byId('nav').hidden = true;
  byId('m').innerHTML = `<div class="narrow"><header class="page-head"><h1>Mein Trainingsbuch</h1></header>
    <form id="login" class="card stack" novalidate>
      ${field('E-Mail', '<input id="login-mail" type="email" autocomplete="username" autocapitalize="off" spellcheck="false" required>')}
      ${field('Passwort', '<input id="login-password" type="password" autocomplete="current-password" required>')}
      <p id="login-error" class="error" role="alert" hidden></p>
      ${button('Anmelden', '', { kind: 'primary wide', type: 'submit' })}
    </form></div>`;
  byId('login').addEventListener('submit', (e) => {
    e.preventDefault();
    void signIn(onUser);
  });
}

async function signIn(onUser: (uid: string) => void): Promise<void> {
  const submit = document.querySelector<HTMLButtonElement>('#login button');
  const email = inputById('login-mail').value.trim();
  const password = inputById('login-password').value;
  const fail = (t: string) => {
    if (submit) submit.disabled = false;
    const e = findById('login-error');
    if (e) {
      e.textContent = t;
      e.hidden = false;
    }
  };
  if (!email || !password) return fail('Trag deine E-Mail-Adresse und dein Passwort ein.');
  if (submit) submit.disabled = true;
  try {
    const { supabase } = await import('../data/supabase');
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error || !data.user) return fail(message(error?.status, error?.code));
    byId('nav').hidden = false;
    onUser(data.user.id);
  } catch {
    fail(message(undefined, undefined));
  }
}
