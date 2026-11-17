import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { UPSTREAMS } from './api/_upstreams.js';

// In development, Vite stands in for the production proxy: /api/parl/<name>/…
// is forwarded to the matching API (see api/_upstreams.js).
const proxy = {};
for (const [name, u] of Object.entries(UPSTREAMS)) {
  if (u.direct) continue;
  proxy[`/api/parl/${name}/`] = {
    target: u.host,
    changeOrigin: true,
    rewrite: (path) => path.replace(`/api/parl/${name}`, ''),
    headers: { Origin: '' },
  };
}

// `vite preview` sends the same security headers as the live site (vercel.json), so they can be tested locally
const live = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8'));
const headers = Object.fromEntries(live.headers.find((h) => h.source === '/(.*)').headers.map((h) => [h.key, h.value]));

export default defineConfig({ server: { proxy }, preview: { proxy, headers } });
