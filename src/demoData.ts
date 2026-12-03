import type { Coin, TrendingCoin } from './types';

// Clearly labelled demo data. Used only when the server proxy is
// unavailable or the live request fails. The UI always shows a DEMO DATA badge in this mode.
function spark(base: number, drift: number): { price: number[] } {
  const price: number[] = [];
  let v = base;
  for (let i = 0; i < 42; i++) {
    v = v * (1 + drift + Math.sin(i * 0.7) * 0.008);
    price.push(Number(v.toFixed(6)));
  }
  return { price };
}

export const DEMO_COINS: Coin[] = [
  { id: 'solana', symbol: 'sol', name: 'Solana', image: '', current_price: 214.32, market_cap: 104_500_000_000, market_cap_rank: 5, total_volume: 3_420_000_000, price_change_percentage_1h_in_currency: 0.42, price_change_percentage_24h_in_currency: 3.18, price_change_percentage_7d_in_currency: 9.44, price_change_percentage_24h: 3.18, sparkline_in_7d: spark(196, 0.002) },
  { id: 'jupiter-exchange-solana', symbol: 'jup', name: 'Jupiter', image: '', current_price: 0.8124, market_cap: 2_450_000_000, market_cap_rank: 62, total_volume: 96_000_000, price_change_percentage_1h_in_currency: -0.31, price_change_percentage_24h_in_currency: 6.72, price_change_percentage_7d_in_currency: 14.2, price_change_percentage_24h: 6.72, sparkline_in_7d: spark(0.71, 0.003) },
  { id: 'jito-governance-token', symbol: 'jto', name: 'Jito', image: '', current_price: 3.41, market_cap: 1_180_000_000, market_cap_rank: 96, total_volume: 48_000_000, price_change_percentage_1h_in_currency: 0.18, price_change_percentage_24h_in_currency: -2.44, price_change_percentage_7d_in_currency: 4.1, price_change_percentage_24h: -2.44, sparkline_in_7d: spark(3.28, 0.001) },
  { id: 'pyth-network', symbol: 'pyth', name: 'Pyth Network', image: '', current_price: 0.1842, market_cap: 1_020_000_000, market_cap_rank: 104, total_volume: 39_000_000, price_change_percentage_1h_in_currency: 0.06, price_change_percentage_24h_in_currency: 1.92, price_change_percentage_7d_in_currency: -3.6, price_change_percentage_24h: 1.92, sparkline_in_7d: spark(0.191, -0.001) },
  { id: 'render-token', symbol: 'render', name: 'Render', image: '', current_price: 7.84, market_cap: 4_060_000_000, market_cap_rank: 41, total_volume: 182_000_000, price_change_percentage_1h_in_currency: 0.94, price_change_percentage_24h_in_currency: 8.15, price_change_percentage_7d_in_currency: 18.9, price_change_percentage_24h: 8.15, sparkline_in_7d: spark(6.6, 0.004) },
  { id: 'bonk', symbol: 'bonk', name: 'Bonk', image: '', current_price: 0.00003142, market_cap: 2_180_000_000, market_cap_rank: 68, total_volume: 210_000_000, price_change_percentage_1h_in_currency: -1.12, price_change_percentage_24h_in_currency: -5.88, price_change_percentage_7d_in_currency: 22.4, price_change_percentage_24h: -5.88, sparkline_in_7d: spark(0.0000257, 0.004) },
  { id: 'dogwifcoin', symbol: 'wif', name: 'dogwifhat', image: '', current_price: 2.14, market_cap: 2_140_000_000, market_cap_rank: 69, total_volume: 164_000_000, price_change_percentage_1h_in_currency: 0.55, price_change_percentage_24h_in_currency: 4.36, price_change_percentage_7d_in_currency: -6.2, price_change_percentage_24h: 4.36, sparkline_in_7d: spark(2.28, -0.001) },
  { id: 'raydium', symbol: 'ray', name: 'Raydium', image: '', current_price: 5.62, market_cap: 1_560_000_000, market_cap_rank: 81, total_volume: 88_000_000, price_change_percentage_1h_in_currency: -0.22, price_change_percentage_24h_in_currency: -1.74, price_change_percentage_7d_in_currency: 7.8, price_change_percentage_24h: -1.74, sparkline_in_7d: spark(5.21, 0.002) },
  { id: 'helium', symbol: 'hnt', name: 'Helium', image: '', current_price: 6.92, market_cap: 1_210_000_000, market_cap_rank: 93, total_volume: 24_000_000, price_change_percentage_1h_in_currency: 0.11, price_change_percentage_24h_in_currency: 0.84, price_change_percentage_7d_in_currency: 2.3, price_change_percentage_24h: 0.84, sparkline_in_7d: spark(6.77, 0.0005) },
  { id: 'tensor', symbol: 'tnsr', name: 'Tensor', image: '', current_price: 0.4218, market_cap: 210_000_000, market_cap_rank: 212, total_volume: 18_000_000, price_change_percentage_1h_in_currency: 1.48, price_change_percentage_24h_in_currency: 11.26, price_change_percentage_7d_in_currency: 26.5, price_change_percentage_24h: 11.26, sparkline_in_7d: spark(0.333, 0.005) },
  { id: 'kamino', symbol: 'kmno', name: 'Kamino', image: '', current_price: 0.0894, market_cap: 410_000_000, market_cap_rank: 168, total_volume: 31_000_000, price_change_percentage_1h_in_currency: -0.64, price_change_percentage_24h_in_currency: -4.92, price_change_percentage_7d_in_currency: -9.1, price_change_percentage_24h: -4.92, sparkline_in_7d: spark(0.0984, -0.002) },
  { id: 'drift-protocol', symbol: 'drift', name: 'Drift Protocol', image: '', current_price: 0.6214, market_cap: 320_000_000, market_cap_rank: 184, total_volume: 27_000_000, price_change_percentage_1h_in_currency: 0.37, price_change_percentage_24h_in_currency: 2.58, price_change_percentage_7d_in_currency: 5.4, price_change_percentage_24h: 2.58, sparkline_in_7d: spark(0.589, 0.001) },
];

export const DEMO_TRENDING: TrendingCoin[] = DEMO_COINS.slice(0, 7).map((c) => ({
  id: c.id,
  name: c.name,
  symbol: c.symbol.toUpperCase(),
  thumb: '',
  market_cap_rank: c.market_cap_rank,
  data: { price: c.current_price, price_change_percentage_24h: { usd: c.price_change_percentage_24h ?? 0 } },
}));
