import type { Coin } from './types';

export function formatUsd(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value) || !Number.isFinite(value)) return 'n/a';
  if (Math.abs(value) >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(2)}K`;
  if (Math.abs(value) < 0.01 && value !== 0) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(digits)}`;
}

export function formatPrice(value: number): string {
  if (!Number.isFinite(value) || value < 0) return 'n/a';
  if (value >= 1000) return `$${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  if (value >= 0.01) return `$${value.toFixed(4)}`;
  if (value >= 0.000001) return `$${value.toFixed(6)}`;
  if (value > 0) {
    // Very small prices (memecoins): keep significant digits instead of $0.000000
    const fixed = value.toFixed(12).replace(/0+$/, '').replace(/\.$/, '');
    return `$${fixed}`;
  }
  return '$0.00';
}

export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'n/a';
  // Avoid "-0.00%" for tiny negative moves that round to zero.
  const rounded = Math.round(value * 100) / 100;
  const sign = rounded > 0 ? '+' : '';
  return `${sign}${rounded.toFixed(2)}%`;
}

export function pctClass(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return 'flat';
  return value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
}

export function topGainers<T extends { price_change_percentage_24h: number | null }>(coins: T[], n = 5): T[] {
  return [...coins]
    .filter((c) => c.price_change_percentage_24h !== null && !Number.isNaN(c.price_change_percentage_24h) && c.price_change_percentage_24h > 0)
    .sort((a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0))
    .slice(0, n);
}

export function topLosers<T extends { price_change_percentage_24h: number | null }>(coins: T[], n = 5): T[] {
  return [...coins]
    .filter((c) => c.price_change_percentage_24h !== null && !Number.isNaN(c.price_change_percentage_24h) && c.price_change_percentage_24h < 0)
    .sort((a, b) => (a.price_change_percentage_24h ?? 0) - (b.price_change_percentage_24h ?? 0))
    .slice(0, n);
}

export type SortKey = 'rank' | 'price' | 'change1h' | 'change' | 'change7d' | 'mcap' | 'volume';

function sortValue(c: Coin, key: SortKey): number | null {
  let v: number | null | undefined;
  switch (key) {
    case 'rank': v = c.market_cap_rank; break;
    case 'price': v = c.current_price; break;
    case 'change1h': v = c.price_change_percentage_1h_in_currency; break;
    case 'change': v = c.price_change_percentage_24h_in_currency ?? c.price_change_percentage_24h; break;
    case 'change7d': v = c.price_change_percentage_7d_in_currency; break;
    case 'mcap': v = c.market_cap; break;
    case 'volume': v = c.total_volume; break;
  }
  // Treat missing/non-finite values as null so they sort last
  // instead of producing NaN comparisons.
  return v === null || v === undefined || !Number.isFinite(v) ? null : v;
}

export function sortCoins(coins: Coin[], key: SortKey, dir: 'asc' | 'desc'): Coin[] {
  const sign = dir === 'asc' ? 1 : -1;
  return [...coins].sort((a, b) => {
    const av = sortValue(a, key);
    const bv = sortValue(b, key);
    if (av === null && bv === null) return 0;
    if (av === null) return 1; // nulls always last, either direction
    if (bv === null) return -1;
    return (av - bv) * sign;
  });
}

export function totalMarketCap(coins: { market_cap: number }[]): number {
  return coins.reduce((sum, c) => sum + (c.market_cap || 0), 0);
}

export function totalVolume(coins: { total_volume: number }[]): number {
  return coins.reduce((sum, c) => sum + (c.total_volume || 0), 0);
}
