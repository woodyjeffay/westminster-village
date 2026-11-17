// The APIs the village reads from, by short name. Shared by the dev server
// (vite.config.js) and the production proxy (api/parl.js), so the
// same list decides what can be fetched in both places.
//
// `direct: true` means the API allows browsers to call it themselves (CORS),
// so the site goes straight there. The rest are fetched through our own
// /api/parl/<name>/… proxy, which only forwards GET requests to these hosts.

export const UPSTREAMS = {
  members: { host: 'https://members-api.parliament.uk', direct: false },
  bills: { host: 'https://bills-api.parliament.uk', direct: false },
  committees: { host: 'https://committees-api.parliament.uk', direct: false },
  hansard: { host: 'https://hansard-api.parliament.uk', direct: false },
  govcontent: { host: 'https://www.gov.uk', direct: false },
  commonsvotes: { host: 'https://commonsvotes-api.parliament.uk', direct: true },
  lordsvotes: { host: 'https://lordsvotes-api.parliament.uk', direct: true },
  whatson: { host: 'https://whatson-api.parliament.uk', direct: true },
  petitions: { host: 'https://petition.parliament.uk', direct: true },
  govsearch: { host: 'https://www.gov.uk', direct: true },
  legislation: { host: 'https://www.legislation.gov.uk', direct: true },
};

/** the upstream URL for /api/parl/<name>/<rest>, or null if it isn't allowed */
export function upstreamFor(name, rest, query = '') {
  const u = UPSTREAMS[name];
  if (!u || u.direct) return null;
  // plain paths only: no climbing out with .., no odd characters, nothing too long
  if (rest.length > 300 || query.length > 600 || !/^[\w\-./%]*$/.test(rest) || rest.split('/').includes('..') || /%2e|%2f|%5c/i.test(rest)) return null;
  if (name === 'govcontent' && !rest.startsWith('api/content/')) return null;
  return `${u.host}/${rest}${query}`;
}
