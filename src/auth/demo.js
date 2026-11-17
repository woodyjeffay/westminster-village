// A stand-in for Supabase, for trying the members' features on your own
// machine before a Supabase project is set up. Only ever used by the dev
// server (`npm run dev`) when VITE_SUPABASE_URL isn't set; never in a build.
//
// Accounts and profiles live in this browser's localStorage; your session
// lives in sessionStorage, so each tab can be a different member. Instead of
// sending email, the "email" is shown on screen. Tabs see each other on the
// map through a BroadcastChannel.

const ACCOUNTS = 'wv:demo:accounts', PROFILES = 'wv:demo:profiles', SESSION = 'wv:demo:session';
const read = (k, store = localStorage) => { try { return JSON.parse(store.getItem(k)) || {}; } catch { return {}; } };
const write = (k, v, store = localStorage) => store.setItem(k, JSON.stringify(v));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));

export function demoBackend() {
  const pending = new Map(); // email → code
  const listeners = new Set();
  const setSession = (s) => { s ? write(SESSION, s, sessionStorage) : sessionStorage.removeItem(SESSION); listeners.forEach((fn) => fn(s)); };

  // a pretend sign-up link: the page is reloaded with it, as if clicked in an email
  const q = new URLSearchParams(location.search);
  if (q.get('demo-link')) {
    const email = q.get('demo-link');
    const acc = read(ACCOUNTS);
    acc[email] ||= uid();
    write(ACCOUNTS, acc);
    write(SESSION, { user: { id: acc[email], email } }, sessionStorage);
    q.delete('demo-link');
    history.replaceState(null, '', location.pathname + (q.toString() ? `?${q}` : '') + location.hash);
  }

  return {
    name: 'demo',
    async start(email) {
      const known = read(ACCOUNTS)[email];
      if (known) {
        const code = String(Math.floor(100000 + Math.random() * 900000));
        pending.set(email, code);
        return { kind: 'code', demo: { code } };
      }
      const link = `${location.pathname}?${new URLSearchParams({ ...Object.fromEntries(new URLSearchParams(location.search)), 'demo-link': email })}`;
      return { kind: 'link', demo: { link } };
    },
    async verifyCode(email, token) {
      if (pending.get(email) !== token.trim()) throw new Error('That code isn’t right, or it has expired.');
      pending.delete(email);
      const s = { user: { id: read(ACCOUNTS)[email], email } };
      setSession(s);
      return s;
    },
    async session() { const s = read(SESSION, sessionStorage); return s.user ? s : null; },
    onChange(fn) { listeners.add(fn); },
    async signOut() { setSession(null); },
    async profile(id) { return read(PROFILES)[id] || null; },
    async usernameFree(name) { return !Object.values(read(PROFILES)).some((p) => p.username.toLowerCase() === name.toLowerCase()); },
    async saveProfile(p) {
      const all = read(PROFILES);
      if (Object.values(all).some((o) => o.id !== p.id && o.username.toLowerCase() === p.username.toLowerCase())) throw new Error('duplicate key value violates unique constraint "profiles_username_unique"');
      all[p.id] = { ...all[p.id], ...p };
      write(PROFILES, all);
      return all[p.id];
    },
    async join(me, { update, say }) {
      const bc = new BroadcastChannel('wv-demo-village');
      const others = new Map();
      let state = { ...me };
      const publish = () => update([state, ...[...others.values()].map((o) => o.state)]);
      const send = (type, extra = {}) => bc.postMessage({ type, state, ...extra });
      bc.onmessage = ({ data }) => {
        if (data.type === 'say') return say(data.state.id, data.text);
        if (data.type === 'bye') { others.delete(data.state.id); return publish(); }
        if (data.state.id === state.id) return;
        others.set(data.state.id, { state: data.state, seen: Date.now() });
        if (data.type === 'hello') send('here');
        publish();
      };
      const beat = setInterval(() => {
        send('here');
        for (const [id, o] of others) if (Date.now() - o.seen > 8000) others.delete(id);
        publish();
      }, 3000);
      const bye = () => send('bye');
      addEventListener('pagehide', bye);
      send('hello');
      publish();
      return {
        move: (at, to) => { state = { ...state, at, to, t: Date.now() }; send('here'); publish(); },
        look: (username, look) => { state = { ...state, username, look }; send('here'); publish(); },
        say: (text) => send('say', { text }),
        leave: () => { bye(); clearInterval(beat); removeEventListener('pagehide', bye); bc.close(); },
      };
    },
  };
}
