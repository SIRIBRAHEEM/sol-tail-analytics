export interface Coin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  market_cap_rank: number | null;
  total_volume: number;
  price_change_percentage_1h_in_currency?: number | null;
  price_change_percentage_24h_in_currency?: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_24h: number | null;
  sparkline_in_7d?: { price: number[] };
}

export interface TrendingCoin {
  id: string;
  name: string;
  symbol: string;
  thumb: string;
  market_cap_rank: number | null;
  data?: { price?: number; price_change_percentage_24h?: { usd?: number } };
}

export type DataSource = 'live' | 'demo';

export interface MarketResult {
  coins: Coin[];
  trending: TrendingCoin[];
  source: DataSource;
  fetchedAt: string;
}
