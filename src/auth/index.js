// Who you are in the village. There are no accounts: your browser gets an
// identity of its own the first time you make a character, and keeps it.
// Your username and look are saved to Supabase (so usernames are unique
// across everyone, and others can see you) and kept in this browser too.
//
// If Supabase can't be reached, your character still works here, in this
// browser; you just can't see anyone else, or be seen.

import { cleanLook, USERNAME } from '../config/avatar.js';

const URL_ = import.meta.env.VITE_SUPABASE_URL, KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
const LOCAL = 'wv:me';

// Supabase is only loaded when it's needed: for someone who's made a
// character, or is making one. Visitors who just look round never fetch it.
let backend = null, loading = null;
async function getBackend() {
  if (!URL_ || !KEY) return null;
  loading ||= import('./supabase.js').then((m) => (backend = m.supabaseBackend(URL_, KEY))).catch((e) => { loading = null; throw e; });
  return loading;
}

const state = { id: null, profile: null, online: false, loading: true };
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(state));

const readLocal = () => {
  try {
    const p = JSON.parse(localStorage.getItem(LOCAL));
    return p && typeof p.id === 'string' && USERNAME.test(p.username || '') ? { ...p, look: cleanLook(p.look) } : (p?.id ? { id: p.id } : null);
  } catch { return null; }
};
const writeLocal = (p) => { try { p ? localStorage.setItem(LOCAL, JSON.stringify(p)) : localStorage.removeItem(LOCAL); } catch {} };
const localId = () => readLocal()?.id || (crypto.randomUUID ? crypto.randomUUID() : `local-${Date.now()}-${Math.random().toString(36).slice(2)}`);

/** call `fn(state)` now and whenever your character changes */
export function onMember(fn) { listeners.add(fn); fn(state); return () => listeners.delete(fn); }
export const member = () => state;
/** you've made a character: members' features are open to you */
export const isMember = () => !!state.profile;

/** find out who this browser is (without making an identity if it hasn't one yet) */
export async function initMembers() {
  const saved = readLocal();
  state.id = saved?.id || null;
  state.profile = saved?.username ? saved : null;
  if (state.profile && (await getBackend().catch(() => null))) {
    // someone who's been here before: pick up their identity, and their character as Supabase has it
    try {
      state.id = await backend.identity();
      const p = await backend.profile(state.id);
      if (p) state.profile = { ...p, look: cleanLook(p) };
      else state.profile = await backend.saveProfile({ id: state.id, username: state.profile.username, ...state.profile.look }).then((q) => ({ ...q, look: cleanLook(q) }));
      writeLocal({ id: state.id, username: state.profile.username, look: state.profile.look });
      state.online = true;
    } catch (e) { console.warn('The village’s shared map can’t be reached just now', e); state.online = false; }
  }
  state.loading = false;
  emit();
}

/** is this username free? (if we can't ask, assume so: the save will say if not) */
export async function usernameFree(name) {
  try {
    if (!(await getBackend())) return true;
    await backend.identity();
    return await backend.usernameFree(name);
  } catch { return true; }
}

/** save your username and look (making this browser's identity if it's the first time) */
export async function saveProfile({ username, look }) {
  const clean = cleanLook(look);
  let profile = { username, look: clean };
  if (await getBackend().catch(() => null)) {
    try {
      const id = await backend.identity();
      const p = await backend.saveProfile({ id, username, ...clean });
      state.id = id; state.online = true;
      profile = { ...p, look: cleanLook(p) };
    } catch (e) {
      if (/unique|duplicate/i.test(e.message || '')) throw e; // the username's taken: say so
      console.warn('Saved your character in this browser only', e);
      state.online = false;
    }
  }
  state.id ||= localId();
  state.profile = { ...profile, id: state.id };
  writeLocal({ id: state.id, username: state.profile.username, look: state.profile.look });
  emit();
  return state.profile;
}

/** start again: forget this browser's character and identity */
export async function forgetMe() {
  try { await backend?.forget(); } catch {}
  writeLocal(null);
  state.id = null; state.profile = null; state.online = false;
  emit();
}

/** join the shared map (see backend.join); null if there's no one to share it with */
export const joinVillage = (me, handlers) => (backend && state.online ? backend.join(me, handlers) : Promise.resolve(null));
