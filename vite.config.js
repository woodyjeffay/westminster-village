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

// index.html can't import the site's words, so {{key}} in it (the page title,
// the description and one label) is filled in from src/copy/en-GB.json here,
// whenever the page is served or built. The file is read afresh each time, so
// an edit to it shows on the next reload. A key that isn't there stops the build.
const COPY = new URL('./src/copy/en-GB.json', import.meta.url);
const attr = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const copyInHtml = {
  name: 'copy-in-html',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const copy = JSON.parse(readFileSync(COPY, 'utf8'));
      return html.replace(/\{\{([\w.-]+)\}\}/g, (_, key) => {
        const v = key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), copy);
        if (typeof v !== 'string') throw new Error(`index.html asks for “${key}”, which isn’t in src/copy/en-GB.json`);
        return attr(v);
      });
    },
  },
};

export default defineConfig({ plugins: [copyInHtml], server: { proxy }, preview: { proxy, headers } });
