// Members, through Supabase: logging in by email, profiles, and the shared
// map (who's where, and what they say) over Realtime.
//
// Joining and logging in both start with `start(email)`:
//  - someone we've seen before is sent a one-time code (the "Magic Link"
//    email template shows {{ .Token }}), which they type in: `verifyCode`;
//  - someone new is sent a link to finish signing up (the "Confirm signup"
//    template), which brings them back here signed in.
// See supabase/ for the database setup and the two email templates.

import { createClient } from '@supabase/supabase-js';

const NEW_PERSON = /signups? (are )?not allowed|user not found|otp_disabled|signup_disabled/i;

export function supabaseBackend(url, key) {
  const sb = createClient(url, key, {
    auth: { flowType: 'pkce', detectSessionInUrl: true, persistSession: true, autoRefreshToken: true },
  });
  const back = () => location.origin + location.pathname;

  return {
    name: 'supabase',

    async start(email) {
      // try as someone we know: they get a code
      const known = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
      if (!known.error) return { kind: 'code' };
      if (!NEW_PERSON.test(`${known.error.code} ${known.error.message}`)) throw known.error;
      // someone new: they get a link to finish signing up
      const fresh = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: true, emailRedirectTo: back() } });
      if (fresh.error) throw fresh.error;
      return { kind: 'link' };
    },

    async verifyCode(email, token) {
      let r = await sb.auth.verifyOtp({ email, token, type: 'email' });
      if (r.error) r = await sb.auth.verifyOtp({ email, token, type: 'signup' }); // a code from a sign-up email
      if (r.error) throw r.error;
      return r.data.session;
    },

    async session() { return (await sb.auth.getSession()).data.session; },
    onChange(fn) { sb.auth.onAuthStateChange((_event, session) => fn(session)); },
    async signOut() { await sb.auth.signOut(); },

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
     * handlers: { update(people), say(id, text) }. Returns { move(at, to), say(text), leave() }.
     */
    async join(me, { update, say }) {
      const ch = sb.channel('village', { config: { private: true, presence: { key: me.id } } });
      const people = () => Object.values(ch.presenceState()).map((list) => list[list.length - 1]);
      ch.on('presence', { event: 'sync' }, () => update(people()))
        .on('broadcast', { event: 'say' }, ({ payload }) => say(payload.id, payload.text));
      await new Promise((resolve, reject) => ch.subscribe((status, err) => {
        if (status === 'SUBSCRIBED') resolve();
        else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') reject(err || new Error(status));
      }));
      let state = { ...me };
      await ch.track(state);
      return {
        move: (at, to) => { state = { ...state, at, to, t: Date.now() }; return ch.track(state); },
        look: (username, look) => { state = { ...state, username, look }; return ch.track(state); },
        say: (text) => ch.send({ type: 'broadcast', event: 'say', payload: { id: me.id, text } }),
        leave: () => sb.removeChannel(ch),
      };
    },
  };
}
