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

// Per-path query parameter allowlist. Unknown parameters are
// dropped, values outside the allowed set are replaced with the
// app defaults. This stops the proxy being used as a general
// CoinGecko markets proxy with other categories or currencies.
function buildParams(path, query) {
  const params = new URLSearchParams();
  const get = (name) => {
    const v = query?.[name];
    return Array.isArray(v) ? String(v[0]) : v === undefined ? undefined : String(v);
  };

  if (path === 'coins/markets') {
    params.set('vs_currency', 'usd');
    params.set('category', 'solana-ecosystem');
    const order = get('order');
    params.set('order', ['market_cap_desc', 'market_cap_asc', 'volume_desc', 'volume_asc'].includes(order) ? order : 'market_cap_desc');
    const perPage = Number.parseInt(get('per_page') ?? '50', 10);
    params.set('per_page', String(Number.isFinite(perPage) ? Math.min(50, Math.max(1, perPage)) : 50));
    params.set('page', '1');
    params.set('sparkline', get('sparkline') === 'false' ? 'false' : 'true');
    const pct = (get('price_change_percentage') ?? '1h,24h,7d')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => ['1h', '24h', '7d'].includes(s));
    params.set('price_change_percentage', pct.length ? pct.join(',') : '1h,24h,7d');
  } else if (path.endsWith('/market_chart')) {
    params.set('vs_currency', 'usd');
    const days = get('days');
    params.set('days', ['1', '7', '30'].includes(days) ? days : '7');
  }
  // search/trending takes no parameters.
  return params;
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

  if (!path || path.includes('..') || path.includes('\\') || path.includes('?') || path.includes('&') || !isAllowed(path)) {
    res.status(400).json({ error: 'Path not allowed' });
    return;
  }

  const params = buildParams(path, req.query || {});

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
