import { closeUser, flushPendingActive, status, storage } from '../data/store';
import { saveDesign } from '../data/design';
import { flush } from '../data/sync';
import { showToast } from '../ui/toast';

/** Signing out removes all entries from this device, so everything has to be transferred first. */
export async function signOut(): Promise<void> {
  saveDesign();
  flushPendingActive();
  if (Object.keys(status.outbox).length) {
    status.wait = 0;
    flush();
    return showToast('Es ist noch nicht alles übertragen. Versuch es gleich noch mal.');
  }
  const { supabase } = await import('../data/supabase');
  // first the server, then the device: signing out reloads the page through watchSession()
  storage.remove('user');
  await supabase.auth.signOut({ scope: 'local' });
  closeUser();
  location.reload();
}
