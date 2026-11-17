// Fetching from the Parliament and GOV.UK APIs. Every request goes through
// `get`, which picks the direct address or our proxy (see api/_upstreams.js),
// caches answers for a few minutes, and gives up after a while rather than
// leaving a room waiting forever.

import { UPSTREAMS } from '../../api/_upstreams.js';

const memory = new Map();
let BASE = ''; // where the proxy lives; only changed when testing outside the browser
export const setBase = (b) => { BASE = b; };
const MINUTES = 60 * 1000;

function urlFor(name, path) {
  const u = UPSTREAMS[name];
  if (!u) throw new Error(`Unknown API “${name}”`);
  return u.direct ? `${u.host}${path}` : `${BASE}/api/parl/${name}${path}`;
}

function remember(key) {
  const hit = memory.get(key);
  if (hit && hit.until > Date.now()) return hit;
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const s = JSON.parse(sessionStorage.getItem('wv:' + key));
    if (s && s.until > Date.now()) { memory.set(key, s); return s; }
  } catch {}
  return null;
}

function keep(key, value, ttl) {
  const entry = { value, until: Date.now() + ttl };
  memory.set(key, entry);
  try { sessionStorage.setItem('wv:' + key, JSON.stringify(entry)); } catch {} // too big, or storage off: memory will do
}

/**
 * GET a JSON (or, with `as: 'text'`, text) resource from one of the APIs.
 * `ttl` is how long to trust the answer, in minutes.
 */
export async function get(name, path, { ttl = 5, as = 'json', timeout = 12000 } = {}) {
  const url = urlFor(name, path);
  const hit = remember(url);
  if (hit) return hit.value;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, { signal: ctrl.signal, headers: as === 'json' ? { Accept: 'application/json' } : {} });
    if (!r.ok) throw new Error(`${name} answered ${r.status}`);
    const value = as === 'json' ? await r.json() : await r.text();
    keep(url, value, ttl * MINUTES);
    return value;
  } finally {
    clearTimeout(t);
  }
}

/** build a query string, skipping empty values */
export const qs = (o) => '?' + Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '').map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`).join('&');

/** YYYY-MM-DD in local time */
export const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
