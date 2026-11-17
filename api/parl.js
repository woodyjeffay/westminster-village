// Production proxy for the Parliament and GOV.UK APIs that don't allow
// browsers to call them directly. GET only, allowlisted hosts only, and the
// answer is cached at the edge for a few minutes so we're kind to the APIs.
//
// vercel.json rewrites /api/parl/<name>/<rest> to /api/parl?__p=<name>/<rest>,
// keeping the original query string alongside. (A Vercel serverless
// function; any host that can run a small fetch handler will do.)

import { upstreamFor } from './_upstreams.js';

const MAX_BYTES = 4 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== 'GET') { res.status(405).end(); return; }
  const url = new URL(req.url, 'http://x');
  const [name, ...rest] = (url.searchParams.get('__p') || '').split('/');
  url.searchParams.delete('__p');
  const query = url.searchParams.toString();
  const target = upstreamFor(name, rest.join('/'), query ? `?${query}` : '');
  if (!target) { res.status(404).json({ error: 'Unknown upstream' }); return; }
  try {
    const r = await fetch(target, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
    // a redirect must stay on the same host, and the answer must be JSON of a sensible size
    if (new URL(r.url).host !== new URL(target).host) { res.status(502).json({ error: 'Upstream redirected elsewhere' }); return; }
    if (!/json/i.test(r.headers.get('content-type') || '')) { res.status(502).json({ error: 'Upstream did not answer with JSON' }); return; }
    const body = Buffer.from(await r.arrayBuffer());
    if (body.length > MAX_BYTES) { res.status(502).json({ error: 'Upstream answer too large' }); return; }
    res.status(r.status);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', r.ok ? 'public, s-maxage=300, stale-while-revalidate=600' : 'no-store');
    res.send(body);
  } catch {
    res.status(502).json({ error: 'Upstream unreachable' });
  }
}
