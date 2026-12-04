import { describe, expect, it } from 'vitest';
import { formatPct, formatPrice, formatUsd, pctClass, sortCoins, topGainers, topLosers, totalMarketCap, totalVolume } from './utils';
import type { Coin } from './types';

describe('utils', () => {
  it('formats large usd values', () => {
    expect(formatUsd(2_500_000_000)).toBe('$2.50B');
    expect(formatUsd(3_200_000)).toBe('$3.20M');
    expect(formatUsd(null)).toBe('n/a');
  });

  it('formats prices by size', () => {
    expect(formatPrice(214.321)).toBe('$214.32');
    expect(formatPrice(0.00003142)).toBe('$0.000031');
  });

  it('formats percent with sign', () => {
    expect(formatPct(3.18)).toBe('+3.18%');
    expect(formatPct(-2.4)).toBe('-2.40%');
    expect(formatPct(-0.001)).toBe('0.00%');
    expect(formatPct(0)).toBe('0.00%');
  });

  it('ranks gainers and losers', () => {
    const coins = [
      { id: 'a', price_change_percentage_24h: 5 },
      { id: 'b', price_change_percentage_24h: -9 },
      { id: 'c', price_change_percentage_24h: 12 },
      { id: 'd', price_change_percentage_24h: null },
    ];
    expect(topGainers(coins, 2).map((c) => c.id)).toEqual(['c', 'a']);
    expect(topLosers(coins, 2).map((c) => c.id)).toEqual(['b']);
  });

  it('gainers never include losers and losers never include gainers', () => {
    const coins = [
      { id: 'a', price_change_percentage_24h: -1 },
      { id: 'b', price_change_percentage_24h: -9 },
      { id: 'c', price_change_percentage_24h: 0 },
    ];
    expect(topGainers(coins, 5)).toEqual([]);
    expect(topLosers(coins, 5).map((c) => c.id)).toEqual(['b', 'a']);
  });

  it('formats tiny prices with significant digits', () => {
    expect(formatPrice(0.0000003142)).toBe('$0.0000003142');
    expect(formatPrice(0.0026826)).toBe('$0.002683');
    expect(formatPrice(0)).toBe('$0.00');
    expect(formatPrice(Number.NaN)).toBe('n/a');
  });

  it('handles non-finite and nan values', () => {
    expect(formatUsd(Number.POSITIVE_INFINITY)).toBe('n/a');
    expect(pctClass(Number.NaN)).toBe('flat');
    expect(pctClass(null)).toBe('flat');
  });

  it('sorts coins asc and desc with nulls last', () => {
    const base = { image: '', market_cap_rank: null, total_volume: 0, price_change_percentage_24h: null } as const;
    const coins: Coin[] = [
      { ...base, id: 'a', symbol: 'a', name: 'A', current_price: 3, market_cap: 30 },
      { ...base, id: 'b', symbol: 'b', name: 'B', current_price: 1, market_cap: 10, price_change_percentage_1h_in_currency: 5 },
      { ...base, id: 'c', symbol: 'c', name: 'C', current_price: 2, market_cap: 20, price_change_percentage_1h_in_currency: -2 },
    ];
    expect(sortCoins(coins, 'price', 'asc').map((c) => c.id)).toEqual(['b', 'c', 'a']);
    expect(sortCoins(coins, 'price', 'desc').map((c) => c.id)).toEqual(['a', 'c', 'b']);
    expect(sortCoins(coins, 'mcap', 'asc').map((c) => c.id)).toEqual(['b', 'c', 'a']);
    // null 1h change stays last in both directions
    expect(sortCoins(coins, 'change1h', 'desc').map((c) => c.id)).toEqual(['b', 'c', 'a']);
    expect(sortCoins(coins, 'change1h', 'asc').map((c) => c.id)).toEqual(['c', 'b', 'a']);
  });

  it('sums market cap', () => {
    expect(totalMarketCap([{ market_cap: 10 }, { market_cap: 5 }])).toBe(15);
  });

  it('sums volume and tolerates null-ish values', () => {
    expect(totalVolume([{ total_volume: 10 }, { total_volume: 5 }])).toBe(15);
    expect(totalMarketCap([{ market_cap: Number.NaN }, { market_cap: 5 }])).toBe(5);
  });

  it('treats non-finite percent and negative prices as n/a', () => {
    expect(formatPct(Number.POSITIVE_INFINITY)).toBe('n/a');
    expect(formatPct(Number.NEGATIVE_INFINITY)).toBe('n/a');
    expect(pctClass(Number.POSITIVE_INFINITY)).toBe('flat');
    expect(formatPrice(-5)).toBe('n/a');
    expect(formatPrice(Number.POSITIVE_INFINITY)).toBe('n/a');
  });

  it('sorts non-finite values last instead of NaN comparisons', () => {
    const base = { image: '', market_cap_rank: null, total_volume: 0, price_change_percentage_24h: null } as const;
    const coins: Coin[] = [
      { ...base, id: 'a', symbol: 'a', name: 'A', current_price: Number.NaN, market_cap: 30 },
      { ...base, id: 'b', symbol: 'b', name: 'B', current_price: 1, market_cap: 10 },
      { ...base, id: 'c', symbol: 'c', name: 'C', current_price: 2, market_cap: 20 },
    ];
    expect(sortCoins(coins, 'price', 'asc').map((c) => c.id)).toEqual(['b', 'c', 'a']);
    expect(sortCoins(coins, 'price', 'desc').map((c) => c.id)).toEqual(['c', 'b', 'a']);
  });

  it('sorts by rank ascending with null ranks last', () => {
    const base = { image: '', total_volume: 0, price_change_percentage_24h: null, current_price: 1, market_cap: 1 } as const;
    const coins: Coin[] = [
      { ...base, id: 'a', symbol: 'a', name: 'A', market_cap_rank: null },
      { ...base, id: 'b', symbol: 'b', name: 'B', market_cap_rank: 7 },
      { ...base, id: 'c', symbol: 'c', name: 'C', market_cap_rank: 3 },
    ];
    expect(sortCoins(coins, 'rank', 'asc').map((c) => c.id)).toEqual(['c', 'b', 'a']);
    expect(sortCoins(coins, 'rank', 'desc').map((c) => c.id)).toEqual(['b', 'c', 'a']);
  });
});
