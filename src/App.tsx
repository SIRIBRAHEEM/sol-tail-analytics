import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { fetchChart, fetchSolanaMarket } from './api';
import type { Coin, MarketResult } from './types';
import { formatPct, formatPrice, formatUsd, pctClass, sortCoins, topGainers, topLosers, totalMarketCap, totalVolume } from './utils';
import type { SortKey } from './utils';
import './styles.css';

/* ---------- small building blocks ---------- */

function TokenAvatar({ coin }: { coin: Coin }) {
  const [failed, setFailed] = useState(false);
  // Reset the fallback when the coin changes (the chart header reuses
  // this component across token switches, so a failed image for one
  // coin must not hide the next coin's image).
  useEffect(() => { setFailed(false); }, [coin.id, coin.image]);
  if (coin.image && !failed) {
    return <img className="avatar" src={coin.image} alt="" loading="lazy" onError={() => setFailed(true)} />;
  }
  return (
    <span className="avatar avatar-fallback" aria-hidden="true">
      {coin.symbol.slice(0, 2).toUpperCase()}
    </span>
  );
}

function PctPill({ value }: { value: number | null | undefined }) {
  const cls = pctClass(value);
  const arrow = cls === 'up' ? '▲' : cls === 'down' ? '▼' : '–';
  return (
    <span className={`pill ${cls}`}>
      <span className="pill-arrow" aria-hidden="true">{arrow}</span>
      {formatPct(value)}
    </span>
  );
}

function Sparkline({ prices: rawPrices, up }: { prices: number[]; up: boolean }) {
  const gid = useId().replace(/[:]/g, '');
  // Drop non-finite points so one bad value cannot blank the sparkline.
  const prices = rawPrices.filter((p) => Number.isFinite(p));
  if (prices.length < 2) return <span className="muted small">no data</span>;
  const w = 104;
  const h = 32;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  const pts = prices.map((p, i) => [
    (i / (prices.length - 1)) * (w - 4) + 2,
    h - 4 - ((p - min) / range) * (h - 8),
  ] as const);
  const line = pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} ${w - 2},${h - 1} 2,${h - 1}`;
  const stroke = up ? '#0d9488' : '#e11d48';
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg className="spark" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <defs>
        <linearGradient id={`sg-${gid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={stroke} stopOpacity="0.22" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#sg-${gid})`} />
      <polyline points={line} fill="none" stroke={stroke} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="2.6" fill={stroke} stroke="#fff" strokeWidth="1.2" />
    </svg>
  );
}

function PriceChart({ prices, symbol }: { prices: [number, number][]; symbol: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [size, setSize] = useState({ w: 720, h: 260 });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const r = el.getBoundingClientRect();
      setSize({ w: Math.max(320, Math.round(r.width)), h: 260 });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || prices.length < 2) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = size.w * dpr;
    canvas.height = size.h * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const w = size.w;
    const h = size.h;
    const padL = 8;
    const padR = 64;
    const padT = 14;
    const padB = 26;
    const vals = prices.map((p) => p[1]);
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const range = max - min || 1;
    const X = (i: number) => padL + (i / (vals.length - 1)) * (w - padL - padR);
    const Y = (v: number) => padT + (1 - (v - min) / range) * (h - padT - padB);

    ctx.clearRect(0, 0, w, h);

    // grid + y labels
    ctx.font = '11px "JetBrains Mono", monospace';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 4; i++) {
      const v = min + (range / 4) * i;
      const y = Y(v);
      ctx.strokeStyle = 'rgba(15,23,42,0.06)';
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR + 6, y);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(formatPrice(v), w - padR + 12, y);
    }

    // area fill
    const grad = ctx.createLinearGradient(0, padT, 0, h - padB);
    grad.addColorStop(0, 'rgba(124,58,237,0.20)');
    grad.addColorStop(1, 'rgba(124,58,237,0.0)');
    ctx.beginPath();
    vals.forEach((v, i) => {
      if (i === 0) ctx.moveTo(X(i), Y(v));
      else ctx.lineTo(X(i), Y(v));
    });
    ctx.lineTo(X(vals.length - 1), h - padB);
    ctx.lineTo(X(0), h - padB);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // line
    ctx.beginPath();
    vals.forEach((v, i) => {
      if (i === 0) ctx.moveTo(X(i), Y(v));
      else ctx.lineTo(X(i), Y(v));
    });
    ctx.strokeStyle = '#6d28d9';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();

    // end dot
    const li = vals.length - 1;
    ctx.beginPath();
    ctx.arc(X(li), Y(vals[li]), 4, 0, Math.PI * 2);
    ctx.fillStyle = '#6d28d9';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#fff';
    ctx.stroke();

    // crosshair
    if (hover !== null && hover >= 0 && hover < vals.length) {
      const x = X(hover);
      const y = Y(vals[hover]);
      ctx.strokeStyle = 'rgba(109,40,217,0.35)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(x, padT);
      ctx.lineTo(x, h - padB);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#6d28d9';
      ctx.stroke();
    }
  }, [prices, size, hover]);

  if (prices.length < 2) {
    return (
      <div className="chart-empty">
        <p>No chart data yet for this token.</p>
      </div>
    );
  }

  const vals = prices.map((p) => p[1]);
  // Hover index can outlive a shorter replacement series (range or
  // token switch, auto-refresh). Clamp it before rendering the tip.
  const safeHover = hover !== null && hover >= 0 && hover < prices.length ? hover : null;
  const onMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const padL = 8;
    const padR = 64;
    const ratio = (x - padL) / (rect.width - padL - padR);
    const idx = Math.round(ratio * (prices.length - 1));
    setHover(Math.min(prices.length - 1, Math.max(0, idx)));
  };

  return (
    <div ref={wrapRef} className="chart-wrap">
      <canvas
        ref={canvasRef}
        style={{ width: '100%', height: size.h }}
        className="bigchart"
        role="img"
        aria-label={`Price chart for ${symbol}. Low ${formatPrice(Math.min(...vals))}, high ${formatPrice(Math.max(...vals))}.`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHover(null)}
      />
      {safeHover !== null && (
        <div className="chart-tip" role="status">
          <b>{formatPrice(prices[safeHover][1])}</b>
          <span>{new Date(prices[safeHover][0]).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
        </div>
      )}
      <div className="chart-meta">
        <span>Low <b>{formatPrice(Math.min(...vals))}</b></span>
        <span>High <b>{formatPrice(Math.max(...vals))}</b></span>
        <span>{new Date(prices[0][0]).toLocaleDateString()} to {new Date(prices[prices.length - 1][0]).toLocaleDateString()}</span>
      </div>
    </div>
  );
}

function Skeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="skeleton" aria-hidden="true">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="sk-row">
          <span className="sk sk-dot" />
          <span className="sk sk-line" />
          <span className="sk sk-line short" />
          <span className="sk sk-line" />
        </div>
      ))}
    </div>
  );
}

/* ---------- app ---------- */

export default function App() {
  const [data, setData] = useState<MarketResult | null>(null);
  const [selected, setSelected] = useState<Coin | null>(null);
  const [chart, setChart] = useState<[number, number][]>([]);
  const [days, setDays] = useState(7);
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('mcap');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [loading, setLoading] = useState(true);
  const [chartLoading, setChartLoading] = useState(false);
  const [chartSource, setChartSource] = useState<'live' | 'demo' | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = (initial: boolean) => {
      fetchSolanaMarket()
        .then((r) => {
          if (cancelled) return;
          setData((prev) => {
            // Never downgrade live data to demo on a transient
            // refresh failure; keep the last good live snapshot.
            if (!initial && prev?.source === 'live' && r.source === 'demo') return prev;
            return r;
          });
          setSelected((prev) => {
            if (initial || !prev) {
              // Default to Solana itself, not the first row by market
              // cap (that is usually a bridged stablecoin like Tether).
              return r.coins.find((c) => c.id === 'solana') ?? r.coins[0] ?? null;
            }
            // Keep the user's token, refreshed with fresh numbers.
            return r.coins.find((c) => c.id === prev.id) ?? prev;
          });
        })
        .finally(() => { if (!cancelled && initial) setLoading(false); });
    };
    load(true);
    // Auto-refresh every 60s (matches the proxy cache window) so the
    // Updated time and prices stay current without a page reload.
    const timer = setInterval(() => load(false), 60_000);
    return () => { cancelled = true; clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!selected) return;
    let cancelled = false;
    setChartLoading(true);
    fetchChart(selected.id, days, selected.sparkline_in_7d?.price)
      .then((r) => {
        if (cancelled) return; // a newer token/range request won
        setChart(r.prices);
        setChartSource(r.source);
      })
      .finally(() => { if (!cancelled) setChartLoading(false); });
    return () => { cancelled = true; };
  }, [selected, days]);

  const coins = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    const filtered = q ? data.coins.filter((c) => (c.name ?? '').toLowerCase().includes(q) || (c.symbol ?? '').toLowerCase().includes(q)) : data.coins;
    return sortCoins(filtered, sortKey, sortDir);
  }, [data, query, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (key === sortKey) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else { setSortKey(key); setSortDir(key === 'rank' ? 'asc' : 'desc'); }
  };

  const gainers = data ? topGainers(data.coins, 5) : [];
  const losers = data ? topLosers(data.coins, 5) : [];
  const live = data?.source === 'live';

  const pick = (c: Coin) => {
    setSelected(c);
    document.getElementById('chart-panel')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <img className="brand-logo" src={`${import.meta.env.BASE_URL}logo.svg`} alt="SOL//TAIL - Solana Long Tail Analytics" width="172" height="40" />
          </div>
          <div className="status">
            <span className={live ? 'badge live' : 'badge demo'}>
              <span className="dot" aria-hidden="true" />
              {live ? 'LIVE COINGECKO DATA' : 'DEMO DATA - live proxy unavailable'}
            </span>
            <span className="muted small">Via server proxy</span>
            {data && <span className="muted small">Updated {new Date(data.fetchedAt).toLocaleTimeString()}</span>}
          </div>
        </div>
      </header>

      <div className="page">
        {data && (
          <div className="ticker" aria-label="Top tokens ticker">
            <div className="ticker-track">
              {data.coins.slice(0, 12).map((c) => (
                <button key={c.id} className={`tick ${selected?.id === c.id ? 'tick-sel' : ''}`} onClick={() => pick(c)}>
                  <b>{c.symbol.toUpperCase()}</b>
                  <span className="mono">{formatPrice(c.current_price)}</span>
                  <PctPill value={c.price_change_percentage_24h} />
                </button>
              ))}
            </div>
          </div>
        )}

        <section className="stats" aria-label="Market summary">
          <div className="stat">
            <span className="stat-label">Tracked Solana tokens</span>
            <b className="stat-value">{loading ? <span className="sk sk-num" /> : data ? data.coins.length : '-'}</b>
            <span className="stat-sub">Solana ecosystem category</span>
          </div>
          <div className="stat">
            <span className="stat-label">Total market cap</span>
            <b className="stat-value">{loading ? <span className="sk sk-num" /> : data ? formatUsd(totalMarketCap(data.coins)) : '-'}</b>
            <span className="stat-sub">Across tracked tokens</span>
          </div>
          <div className="stat">
            <span className="stat-label">24h volume</span>
            <b className="stat-value">{loading ? <span className="sk sk-num" /> : data ? formatUsd(totalVolume(data.coins)) : '-'}</b>
            <span className="stat-sub">Rolling 24 hours, USD</span>
          </div>
          <div className="stat stat-accent">
            <span className="stat-label">Data source</span>
            <b className="stat-value">CoinGecko API</b>
            <span className="stat-sub">{live ? 'Live market data' : 'Demo data, key not set'}</span>
          </div>
        </section>

        <main className="grid">
          <section className="panel chart-panel" id="chart-panel">
            <div className="panel-head">
              <div className="chart-title">
                {selected && <TokenAvatar coin={selected} />}
                <div>
                  <h2>{selected ? `${selected.name}` : 'Select a token'}</h2>
                  {selected && <span className="muted small">{selected.symbol.toUpperCase()} / USD · Rank #{selected.market_cap_rank ?? 'n/a'}</span>}
                </div>
              </div>
              <div className="ranges" role="group" aria-label="Chart range">
                {[1, 7, 30].map((d) => (
                  <button key={d} className={days === d ? 'active' : ''} onClick={() => setDays(d)} aria-pressed={days === d}>{d}D</button>
                ))}
              </div>
            </div>
            {selected && (
              <div className="selected-stats">
                <div><span>Price</span><b className="mono">{formatPrice(selected.current_price)}</b></div>
                <div><span>24h change</span><PctPill value={selected.price_change_percentage_24h} /></div>
                <div><span>Market cap</span><b className="mono">{formatUsd(selected.market_cap)}</b></div>
                <div><span>Volume 24h</span><b className="mono">{formatUsd(selected.total_volume)}</b></div>
              </div>
            )}
            {chartLoading && chart.length < 2 ? (
              <div className="chart-loading"><Skeleton rows={4} /></div>
            ) : (
              <PriceChart prices={chart} symbol={selected?.symbol.toUpperCase() ?? ''} />
            )}
            <p className="muted small source-line">
              Chart source: {chartSource === null ? 'loading...' : chartSource === 'live' ? 'CoinGecko /coins/{id}/market_chart via server proxy' : 'demo sparkline (live proxy unavailable)'}.
              {chartLoading && chart.length >= 2 ? ' Updating...' : ''}
            </p>
          </section>

          <aside className="side">
            <section className="panel">
              <h2 className="panel-title"><span className="title-dot violet" />Trending on CoinGecko</h2>
              {loading ? <Skeleton rows={5} /> : (data?.trending ?? []).length === 0 ? (
                <p className="muted small">Trending unavailable right now.</p>
              ) : (
                <ul className="trend">
                  {(data?.trending ?? []).slice(0, 7).map((t, i) => {
                    const match = data?.coins.find((c) => c.id === t.id);
                    return (
                      <li key={t.id}>
                        <span className="rank">{i + 1}</span>
                        {match ? (
                          <button className="link trend-name" onClick={() => pick(match)}>{t.name} <em>{t.symbol}</em></button>
                        ) : (
                          <span className="trend-name">{t.name} <em>{t.symbol}</em></span>
                        )}
                        <span className="muted mono small">#{t.market_cap_rank ?? 'n/a'}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="panel">
              <h2 className="panel-title"><span className="title-dot teal" />Top gainers 24h</h2>
              {loading ? <Skeleton rows={4} /> : gainers.length === 0 ? (
                <p className="muted small">No gainers in the last 24h.</p>
              ) : (
                <ul className="trend">
                  {gainers.map((c) => (
                    <li key={c.id}>
                      <button className="link" onClick={() => pick(c)}>{c.name}</button>
                      <PctPill value={c.price_change_percentage_24h} />
                    </li>
                  ))}
                </ul>
              )}
              <h2 className="panel-title mt"><span className="title-dot rose" />Top losers 24h</h2>
              {loading ? <Skeleton rows={4} /> : losers.length === 0 ? (
                <p className="muted small">No losers in the last 24h.</p>
              ) : (
                <ul className="trend">
                  {losers.map((c) => (
                    <li key={c.id}>
                      <button className="link" onClick={() => pick(c)}>{c.name}</button>
                      <PctPill value={c.price_change_percentage_24h} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </main>

        <section className="panel table-panel">
          <div className="panel-head wrap">
            <div>
              <h2 className="panel-title flush">Solana ecosystem markets</h2>
              <span className="muted small">{coins.length} tokens · click a row to load its chart</span>
            </div>
            <div className="controls">
              <label className="search">
                <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
                <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search token or symbol" aria-label="Search tokens" />
              </label>
              <select value={sortKey} onChange={(e) => { const k = e.target.value as SortKey; setSortKey(k); setSortDir(k === 'rank' ? 'asc' : 'desc'); }} aria-label="Sort tokens">
                <option value="mcap">Sort: market cap</option>
                <option value="volume">Sort: volume</option>
                <option value="change">Sort: 24h change</option>
                <option value="price">Sort: price</option>
                <option value="rank">Sort: rank</option>
              </select>
            </div>
          </div>
          {loading ? (
            <Skeleton rows={7} />
          ) : coins.length === 0 ? (
            <div className="empty">
              <b>No tokens match "{query}"</b>
              <span>Try a different name or symbol.</span>
              <button className="btn-ghost" onClick={() => setQuery('')}>Clear search</button>
            </div>
          ) : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    {([
                      ['rank', '#', false],
                      [null, 'Token', false],
                      ['price', 'Price', true],
                      ['change1h', '1h', true],
                      ['change', '24h', true],
                      ['change7d', '7d', true],
                      ['mcap', 'Market cap', true],
                      ['volume', 'Volume 24h', true],
                      [null, '7d trend', true],
                    ] as [SortKey | null, string, boolean][]).map(([key, label, num]) => (
                      <th key={label} scope="col" className={num ? 'num' : ''} aria-sort={key && sortKey === key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                        {key ? (
                          <button type="button" className="th-sort" onClick={() => toggleSort(key)} aria-label={`Sort by ${label}${sortKey === key ? `, currently ${sortDir === 'asc' ? 'ascending' : 'descending'}` : ''}`}>
                            {label}{sortKey === key ? <span aria-hidden="true"> {sortDir === 'asc' ? '▲' : '▼'}</span> : ''}
                          </button>
                        ) : label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {coins.map((c) => (
                    <tr
                      key={c.id}
                      className={selected?.id === c.id ? 'sel' : ''}
                      onClick={() => pick(c)}
                      tabIndex={0}
                      aria-selected={selected?.id === c.id}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(c); } }}
                    >
                      <td className="muted mono">{c.market_cap_rank ?? '–'}</td>
                      <td>
                        <span className="token-cell">
                          <TokenAvatar coin={c} />
                          <span><b>{c.name}</b> <span className="muted">{c.symbol.toUpperCase()}</span></span>
                        </span>
                      </td>
                      <td className="num mono">{formatPrice(c.current_price)}</td>
                      <td className="num"><PctPill value={c.price_change_percentage_1h_in_currency} /></td>
                      <td className="num"><PctPill value={c.price_change_percentage_24h_in_currency ?? c.price_change_percentage_24h} /></td>
                      <td className="num"><PctPill value={c.price_change_percentage_7d_in_currency} /></td>
                      <td className="num mono">{formatUsd(c.market_cap)}</td>
                      <td className="num mono">{formatUsd(c.total_volume)}</td>
                      <td className="num"><Sparkline prices={c.sparkline_in_7d?.price ?? []} up={(c.price_change_percentage_7d_in_currency ?? 0) >= 0} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="muted small source-line">Endpoint: /coins/markets?category=solana-ecosystem with sparkline and 1h, 24h, 7d change. Trending: /search/trending.</p>
        </section>

        <footer className="foot">
          <p>Data by <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">CoinGecko API</a>. Built for Solana. Long Tail: Analytics, Data and Media with CoinGecko Data, Superteam Earn.</p>
          <p className="muted">Not financial advice. Prices can move fast, always do your own research.</p>
        </footer>
      </div>
    </div>
  );
}
