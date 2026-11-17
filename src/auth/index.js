// Who's logged in, and their profile. The rest of the app asks this module,
// never Supabase directly.
//
// The backend is Supabase when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
// are set (see .env.example). Without them, the dev server uses a stand-in
// that runs in your browser (src/auth/demo.js), and a production build simply
// has logging in switched off.

import { cleanLook } from '../config/avatar.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

let backend = null;
const ready = (async () => {
  if (URL_ && KEY) backend = (await import('./supabase.js')).supabaseBackend(URL_, KEY);
  else if (import.meta.env.DEV) backend = (await import('./demo.js')).demoBackend();
})();

const state = { session: null, profile: null, loading: true };
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(state));

/** call `fn(state)` now and whenever someone logs in or out, or their profile changes */
export function onMember(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); }
export const member = () => state;
/** logged in, with a profile: allowed into members-only features */
export const isMember = () => !!(state.session && state.profile);
export const available = () => !!backend;
export const usingDemo = () => backend?.name === 'demo';

async function load(session) {
  state.session = session;
  state.profile = null;
  if (session) {
    try {
      const p = await backend.profile(session.user.id);
      state.profile = p ? { ...p, look: cleanLook(p) } : null;
    } catch (e) { console.error('Couldn’t load your profile', e); }
  }
  state.loading = false;
  emit();
}

export async function initMembers() {
  await ready;
  if (!backend) { state.loading = false; emit(); return; }
  backend.onChange((s) => { if ((s?.user?.id || null) !== (state.session?.user?.id || null)) load(s); });
  await load(await backend.session());
}

export const startLogin = (email) => backend.start(email.trim().toLowerCase());
export const verifyCode = (email, code) => backend.verifyCode(email.trim().toLowerCase(), code.replace(/\s/g, ''));
export async function logOut() { await backend.signOut(); await load(null); }
export const usernameFree = (name) => backend.usernameFree(name);

/** save your username and look; returns the saved profile */
export async function saveProfile({ username, look }) {
  const p = await backend.saveProfile({ id: state.session.user.id, username, ...cleanLook(look) });
  state.profile = { ...p, look: cleanLook(p) };
  emit();
  return state.profile;
}

/** join the shared map (see backend.join) */
export const joinVillage = (me, handlers) => backend.join(me, handlers);
