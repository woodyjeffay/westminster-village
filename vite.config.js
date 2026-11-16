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

export default defineConfig({ server: { proxy } });
