import { DEMO_COINS, DEMO_TRENDING } from './demoData';
import type { Coin, MarketResult, TrendingCoin } from './types';

// All CoinGecko calls go through the serverless proxy at
// /api/coingecko (see api/coingecko.js). The Analyst API key is
// held server-side only and is never present in browser code.
// If the proxy is unavailable (for example a plain static host
// with no serverless functions), the app falls back to clearly
// labelled demo data.

function proxyUrl(path: string): string {
  const clean = path.replace(/^\//, '');
  const qIndex = clean.indexOf('?');
  const pathname = qIndex === -1 ? clean : clean.slice(0, qIndex);
  const query = qIndex === -1 ? '' : clean.slice(qIndex + 1);
  return `/api/coingecko?path=${encodeURIComponent(pathname)}${query ? `&${query}` : ''}`;
}

async function getJson<T>(path: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch(proxyUrl(path), { signal: controller.signal });
    if (!res.ok) throw new Error(`CoinGecko proxy ${res.status} for ${path}`);
    return (await res.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

function demoChart(coinId: string, days: number, sparkline?: number[]): { prices: [number, number][]; source: 'demo' } {
  const coin = DEMO_COINS.find((c) => c.id === coinId);
  // Prefer the selected coin's own 7d sparkline (from the markets
  // response) so the demo chart at least shows that coin's shape.
  // Only fall back to a demo coin's sparkline when we have nothing.
  const spark = sparkline && sparkline.length >= 2 ? sparkline : coin?.sparkline_in_7d?.price ?? DEMO_COINS[0].sparkline_in_7d?.price ?? [coin?.current_price ?? 1];
  const now = Date.now();
  const step = (days * 24 * 3600 * 1000) / Math.max(spark.length - 1, 1);
  return { prices: spark.map((p, i) => [now - (spark.length - 1 - i) * step, p] as [number, number]), source: 'demo' };
}

export async function fetchSolanaMarket(): Promise<MarketResult> {
  const fetchedAt = new Date().toISOString();
  // Markets is the required call. Trending is optional: if only
  // trending fails, keep the live markets instead of dropping the
  // whole app into demo mode.
  const [coinsRes, trendingRes] = await Promise.allSettled([
    getJson<Coin[]>(
      '/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=1h,24h,7d',
    ),
    getJson<{ coins: { item: TrendingCoin }[] }>('/search/trending'),
  ]);
  if (coinsRes.status === 'fulfilled' && Array.isArray(coinsRes.value) && coinsRes.value.length > 0) {
    const trending = trendingRes.status === 'fulfilled' && Array.isArray(trendingRes.value.coins)
      ? trendingRes.value.coins.map((c) => c.item)
      : [];
    return { coins: coinsRes.value, trending, source: 'live', fetchedAt };
  }
  return { coins: DEMO_COINS, trending: DEMO_TRENDING, source: 'demo', fetchedAt };
}

export async function fetchChart(coinId: string, days: number, sparkline?: number[]): Promise<{ prices: [number, number][]; source: 'live' | 'demo' }> {
  try {
    const data = await getJson<{ prices: [number, number][] }>(`/coins/${encodeURIComponent(coinId)}/market_chart?vs_currency=usd&days=${days}`);
    // Keep only well-formed [timestamp, price] pairs: a null or
    // non-finite point would poison min/max and break the canvas.
    const clean = Array.isArray(data.prices)
      ? data.prices.filter((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]))
      : [];
    if (clean.length === 0) throw new Error('Empty chart response');
    return { prices: clean, source: 'live' };
  } catch {
    return demoChart(coinId, days, sparkline);
  }
}
