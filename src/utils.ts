export function formatUsd(value: number | null | undefined, digits = 2): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'n/a';
  if (Math.abs(value) >= 1_000_000_000) return `$${(value / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(2)}K`;
  if (Math.abs(value) < 0.01 && value !== 0) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(digits)}`;
}

export function formatPrice(value: number): string {
  if (value >= 1000) return `$${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
  if (value >= 1) return `$${value.toFixed(2)}`;
  if (value >= 0.01) return `$${value.toFixed(4)}`;
  return `$${value.toFixed(6)}`;
}

export function formatPct(value: number | null | undefined): string {
  if (value === null || value === undefined || Number.isNaN(value)) return 'n/a';
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

export function pctClass(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'flat';
  return value > 0 ? 'up' : value < 0 ? 'down' : 'flat';
}

export function topGainers<T extends { price_change_percentage_24h: number | null }>(coins: T[], n = 5): T[] {
  return [...coins]
    .filter((c) => c.price_change_percentage_24h !== null)
    .sort((a, b) => (b.price_change_percentage_24h ?? 0) - (a.price_change_percentage_24h ?? 0))
    .slice(0, n);
}

export function topLosers<T extends { price_change_percentage_24h: number | null }>(coins: T[], n = 5): T[] {
  return [...coins]
    .filter((c) => c.price_change_percentage_24h !== null)
    .sort((a, b) => (a.price_change_percentage_24h ?? 0) - (b.price_change_percentage_24h ?? 0))
    .slice(0, n);
}

export function totalMarketCap(coins: { market_cap: number }[]): number {
  return coins.reduce((sum, c) => sum + (c.market_cap || 0), 0);
}

export function totalVolume(coins: { total_volume: number }[]): number {
  return coins.reduce((sum, c) => sum + (c.total_volume || 0), 0);
}
