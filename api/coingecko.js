// Vercel serverless proxy for CoinGecko Analyst (pro) API.
// The API key lives only in the server environment variable
// COINGECKO_API_KEY. It is never sent to the browser and never
// committed to the repository.
//
// Only the three paths this app uses are allowed. Anything else
// is rejected, so this is not an open proxy.

const BASE = 'https://pro-api.coingecko.com/api/v3';

const ALLOWED_PATHS = [
  /^coins\/markets$/,
  /^search\/trending$/,
  /^coins\/[a-z0-9][a-z0-9-]*\/market_chart$/,
];

function isAllowed(path) {
  return ALLOWED_PATHS.some((re) => re.test(path));
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const key = (process.env.COINGECKO_API_KEY || '').trim();
  if (!key) {
    res.status(500).json({ error: 'Server API key is not configured' });
    return;
  }

  const rawPath = typeof req.query?.path === 'string' ? req.query.path : '';
  const path = rawPath.replace(/^\/+/, '').replace(/\/+$/, '');

  if (!path || path.includes('..') || path.includes('\\') || !isAllowed(path)) {
    res.status(400).json({ error: 'Path not allowed' });
    return;
  }

  // Forward every query parameter except our own "path" selector.
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(req.query || {})) {
    if (name === 'path') continue;
    if (Array.isArray(value)) {
      for (const v of value) params.append(name, String(v));
    } else if (value !== undefined) {
      params.append(name, String(value));
    }
  }

  const qs = params.toString();
  const url = `${BASE}/${path}${qs ? `?${qs}` : ''}`;

  try {
    const upstream = await fetch(url, {
      headers: {
        'x-cg-pro-api-key': key,
        accept: 'application/json',
      },
    });
    const body = await upstream.text();
    res.setHeader('content-type', 'application/json; charset=utf-8');
    if (upstream.ok) {
      res.setHeader('cache-control', 'public, s-maxage=60, stale-while-revalidate=120');
    }
    res.status(upstream.status).send(body);
  } catch {
    res.status(502).json({ error: 'Upstream request failed' });
  }
}
