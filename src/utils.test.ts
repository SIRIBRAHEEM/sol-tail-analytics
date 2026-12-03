import { describe, expect, it } from 'vitest';
import { formatPct, formatPrice, formatUsd, topGainers, topLosers, totalMarketCap } from './utils';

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
  });

  it('ranks gainers and losers', () => {
    const coins = [
      { id: 'a', price_change_percentage_24h: 5 },
      { id: 'b', price_change_percentage_24h: -9 },
      { id: 'c', price_change_percentage_24h: 12 },
      { id: 'd', price_change_percentage_24h: null },
    ];
    expect(topGainers(coins, 2).map((c) => c.id)).toEqual(['c', 'a']);
    expect(topLosers(coins, 2).map((c) => c.id)).toEqual(['b', 'a']);
  });

  it('sums market cap', () => {
    expect(totalMarketCap([{ market_cap: 10 }, { market_cap: 5 }])).toBe(15);
  });
});
