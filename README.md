# Solana Long Tail Analytics

A dark data terminal for Solana tokens, built with the CoinGecko API.

It tracks the Solana ecosystem in one screen: trending tokens, price charts, market cap, 24h volume, 1h / 24h / 7d change, sparklines, top gainers and top losers. Click any token in the ticker, table, gainers or losers list to load its chart for 1, 7 or 30 days.

Built for the Long Tail: Analytics, Data and Media with CoinGecko Data track on Superteam Earn.

## Live app

Add the deployed URL here after deploy.

## What it does

- Solana ecosystem market table, sorted by market cap, volume or 24h change
- Search by token name or symbol
- Trending coins from CoinGecko search
- Price chart per token with low, high and date range
- 7d sparkline per row
- Top gainers and top losers for the last 24h
- Clear data badge: LIVE COINGECKO DATA when the server proxy returns live CoinGecko data, DEMO DATA when the proxy is unavailable or the request fails. Demo numbers are never shown as live.

## How Coingecko API is used

The browser never calls CoinGecko directly and never sees the API key. Every request goes through a small serverless proxy, `api/coingecko.js`, which adds the key on the server and forwards only the three paths this app uses. Any other path is rejected, so the proxy cannot be used as an open relay.

Browser request shape: `GET /api/coingecko?path=coins/markets&vs_currency=usd&...`

Upstream: `https://pro-api.coingecko.com/api/v3` with header `x-cg-pro-api-key`, read from the server environment variable `COINGECKO_API_KEY`.

1. Market table and stats
   - Endpoint: `GET /coins/markets`
   - Params: `vs_currency=usd`, `category=solana-ecosystem`, `order=market_cap_desc`, `per_page=50`, `sparkline=true`, `price_change_percentage=1h,24h,7d`
   - Used for: price, market cap, rank, volume, 1h / 24h / 7d change, 7d sparkline
   - Code: `src/api.ts` in `fetchSolanaMarket`, proxied by `api/coingecko.js`

2. Trending list
   - Endpoint: `GET /search/trending`
   - Used for: trending coin names, symbols and market cap rank
   - Code: `src/api.ts` in `fetchSolanaMarket`, proxied by `api/coingecko.js`

3. Price chart
   - Endpoint: `GET /coins/{id}/market_chart`
   - Params: `vs_currency=usd`, `days=1`, `7` or `30`
   - Used for: the main price chart, low and high in range
   - Code: `src/api.ts` in `fetchChart`, proxied by `api/coingecko.js`

Auth: server-side only. The proxy sends `x-cg-pro-api-key` from `COINGECKO_API_KEY`. There is no `VITE_` key variable, and no key value exists anywhere in the frontend code, the built bundle or this repository. If the proxy is missing (for example on a plain static host with no serverless functions) or a request fails, the app falls back to clearly labelled demo data and the badge shows DEMO DATA.

Solana link: the market table is filtered to the CoinGecko `solana-ecosystem` category, so every row is a Solana token. This is the Solana part of the build.

## Setup

Requirements: Node 20 or newer.

```bash
npm install
cp .env.example .env
npm run dev
```

Then open the local URL Vite prints. Note that `npm run dev` serves the frontend only, so `/api/coingecko` is not available there and the app shows labelled demo data. Use `vercel dev` (or the deployed Vercel URL) to exercise the proxy locally with live data.

## Deploy on Vercel

1. Import this repository into Vercel. Framework preset: Vite. Build command `npm run build`, output directory `dist`. The `api/` folder is picked up automatically as serverless functions.
2. In the Vercel project, open Settings, then Environment Variables, and add:
   - Name: `COINGECKO_API_KEY`
   - Value: your CoinGecko Analyst API key
   - Environments: Production, Preview and Development as needed
3. Redeploy after adding the variable. Environment changes only apply to new deployments.
4. Open the deployed URL and confirm the badge reads LIVE COINGECKO DATA.

Keep the key private: never commit it, never put it in frontend code, and never rename it with a `VITE_` prefix. `.env` and `.env.local` are gitignored.

Without the server key the app still runs with clearly labelled demo data, so reviewers can open it without any setup.

## Scripts

```bash
npm run dev        # local dev server
npm run typecheck  # TypeScript check
npm test           # unit tests
npm run build      # production build to dist/
npm run preview    # preview the production build
```

## Project structure

```text
api/
  coingecko.js  serverless proxy, holds the API key server-side
src/
  App.tsx       terminal UI, ticker, stats, chart, tables
  api.ts        proxy calls and demo fallback
  demoData.ts   labelled demo coins used only when the proxy is unavailable
  types.ts      Coin and trending types
  utils.ts      number formatting and ranking helpers
  utils.test.ts tests for formatting and ranking
  styles.css    dark blue terminal theme
```

## Data attribution

Data by CoinGecko. CoinGecko API: https://www.coingecko.com/en/api

Prices and market data belong to CoinGecko and its data partners. This app is for information only and is not financial advice.

## Licence

MIT. Free tools only: Vite, React, TypeScript and Vitest.
