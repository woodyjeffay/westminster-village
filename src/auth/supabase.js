// The village's shared side, through Supabase: an identity for each browser
// (an anonymous sign-in, with no email or password), characters in the
// `profiles` table, and the map everyone shares, over Realtime.
// See supabase/ for the database setup.

import { createClient } from '@supabase/supabase-js';

export function supabaseBackend(url, key) {
  const sb = createClient(url, key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'wv-identity' },
    // a ceiling on how much any one browser can send over Realtime, whatever it's asked to do
    realtime: { params: { eventsPerSecond: 5 } },
  });

  return {
    /** this browser's id: the one it already has, or a new one */
    async identity() {
      const { data } = await sb.auth.getSession();
      if (data.session) return data.session.user.id;
      const { data: made, error } = await sb.auth.signInAnonymously();
      if (error) throw error;
      return made.user.id;
    },
    /** forget this browser: delete its character (freeing the username), then its identity */
    async forget() {
      const { data } = await sb.auth.getSession();
      if (data.session) await sb.from('profiles').delete().eq('id', data.session.user.id);
      await sb.auth.signOut({ scope: 'local' });
    },

    async profile(id) {
      const { data, error } = await sb.from('profiles').select('id, username, skin, hair, shirt').eq('id', id).maybeSingle();
      if (error) throw error;
      return data;
    },
    async usernameFree(name) {
      const { data, error } = await sb.rpc('username_available', { name });
      if (error) throw error;
      return data;
    },
    async saveProfile(p) {
      const { data, error } = await sb.from('profiles').upsert(p).select('id, username, skin, hair, shirt').single();
      if (error) throw error;
      return data;
    },

    /**
     * Join the shared map. `me` is { id, username, look, at, to }.
     * handlers: { update(people), say(id, text), lost() } (`lost`: the connection broke after joining).
     * Everyone's entry carries `since`, when they joined, so the village can
     * tell who came first when it's full.
     * Returns { move(at, to), look(username, look), say(text), leave() }.
     */
    async join(me, { update, say, lost }) {
      const ch = sb.channel('village', { config: { private: true, presence: { key: me.id } } });
      const people = () => Object.values(ch.presenceState()).map((list) => list[list.length - 1]);
      ch.on('presence', { event: 'sync' }, () => update(people()))
        .on('broadcast', { event: 'say' }, ({ payload }) => say(payload?.id, payload?.text));
      let joined = false, left = false;
      try {
        await new Promise((resolve, reject) => ch.subscribe((status, err) => {
          if (status === 'SUBSCRIBED') { joined = true; resolve(); }
          else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            if (!joined) reject(err || new Error(status));
            else if (!left) { left = true; lost?.(); }
          }
        }));
      } catch (e) { left = true; sb.removeChannel(ch); throw e; }
      let state = { ...me, since: Date.now() };
      await ch.track(state);
      // where you are is sent at most a few times a second, however fast you click: the latest wins
      let pending = 0, sentAt = 0;
      const send = () => { pending = 0; sentAt = Date.now(); if (!left) ch.track(state); };
      return {
        move: (at, to) => {
          state = { ...state, at, to, t: Date.now() };
          if (!pending) pending = setTimeout(send, Math.max(0, sentAt + 300 - Date.now()));
        },
        look: (username, look) => { state = { ...state, username, look }; return ch.track(state); },
        say: (text) => ch.send({ type: 'broadcast', event: 'say', payload: { id: me.id, text } }),
        leave: () => { left = true; clearTimeout(pending); return sb.removeChannel(ch); },
      };
    },
  };
}
