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
  const res = await fetch(proxyUrl(path));
  if (!res.ok) throw new Error(`CoinGecko proxy ${res.status} for ${path}`);
  return (await res.json()) as T;
}

function demoChart(coinId: string, days: number): { prices: [number, number][]; source: 'demo' } {
  const coin = DEMO_COINS.find((c) => c.id === coinId) ?? DEMO_COINS[0];
  const spark = coin.sparkline_in_7d?.price ?? [coin.current_price];
  const now = Date.now();
  const step = (days * 24 * 3600 * 1000) / Math.max(spark.length - 1, 1);
  return { prices: spark.map((p, i) => [now - (spark.length - 1 - i) * step, p] as [number, number]), source: 'demo' };
}

export async function fetchSolanaMarket(): Promise<MarketResult> {
  const fetchedAt = new Date().toISOString();
  try {
    const [coins, trendingRaw] = await Promise.all([
      getJson<Coin[]>(
        '/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=50&page=1&sparkline=true&price_change_percentage=1h,24h,7d',
      ),
      getJson<{ coins: { item: TrendingCoin }[] }>('/search/trending'),
    ]);
    if (!Array.isArray(coins) || coins.length === 0) throw new Error('Empty market response');
    const trending = trendingRaw.coins.map((c) => c.item);
    return { coins, trending, source: 'live', fetchedAt };
  } catch {
    return { coins: DEMO_COINS, trending: DEMO_TRENDING, source: 'demo', fetchedAt };
  }
}

export async function fetchChart(coinId: string, days: number): Promise<{ prices: [number, number][]; source: 'live' | 'demo' }> {
  try {
    const data = await getJson<{ prices: [number, number][] }>(`/coins/${coinId}/market_chart?vs_currency=usd&days=${days}`);
    if (!Array.isArray(data.prices) || data.prices.length === 0) throw new Error('Empty chart response');
    return { prices: data.prices, source: 'live' };
  } catch {
    return demoChart(coinId, days);
  }
}
