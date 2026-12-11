// Cloudflare Worker: a small proxy for GitHub's public API (profile + repos only).
// It adds your GitHub token on the server side, so the limit becomes 5,000 requests
// per hour shared across all visitors instead of 60 per visitor network.
//
// Setup: see the "Handling GitHub rate limits" section of the README.

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get('Origin') || '';
    const allowed = env.ALLOWED_ORIGIN || '*';
    const cors = {
      'Access-Control-Allow-Origin': allowed === '*' ? '*' : (origin === allowed ? origin : allowed),
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Expose-Headers': 'x-ratelimit-reset',
      'Vary': 'Origin',
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'GET') return json({ error: 'Method not allowed' }, 405, cors);

    // Only two routes are allowed: /users/<name> and /users/<name>/repos
    const url = new URL(request.url);
    const m = url.pathname.match(/^\/users\/([A-Za-z0-9][A-Za-z0-9-]{0,38})(\/repos)?$/);
    if (!m) return json({ error: 'Not found' }, 404, cors);

    const upstream = m[2]
      ? `https://api.github.com/users/${m[1]}/repos?per_page=100&sort=updated`
      : `https://api.github.com/users/${m[1]}`;

    // Cache successful lookups for an hour. Note: Cloudflare's Cache API only takes
    // effect on a custom domain, not on *.workers.dev. The token alone already
    // raises the limit to 5,000 requests per hour.
    const cache = caches.default;
    const cacheKey = new Request(upstream, { method: 'GET' });
    let res = await cache.match(cacheKey);

    if (!res) {
      const headers = { 'User-Agent': 'commitcv-proxy', 'Accept': 'application/vnd.github+json' };
      if (env.GITHUB_TOKEN) headers.Authorization = `Bearer ${env.GITHUB_TOKEN}`;
      const up = await fetch(upstream, { headers });
      const body = await up.text();
      res = new Response(body, {
        status: up.status,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': up.ok ? 'public, max-age=3600' : 'public, max-age=60',
        },
      });
      if (up.status === 200 || up.status === 404) ctx.waitUntil(cache.put(cacheKey, res.clone()));
    }

    const out = new Response(res.body, res);
    for (const [k, v] of Object.entries(cors)) out.headers.set(k, v);
    return out;
  },
};

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors },
  });
}
