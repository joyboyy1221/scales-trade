'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

interface DexBenchmarkCard {
  dex: string;
  grade: 'A' | 'A-' | 'B' | 'D';
  avgEdgeLabel: string;
  medianLiquidityUsd: number;
  poolCount: number;
  verdict: string;
}

interface ScreenedPoolItem {
  poolAddress: string;
  name: string;
  dex: string;
  baseSymbol: string;
  baseAddress: string;
  priceUsd: number;
  referencePriceUsd?: number;
  premiumPct?: number;
  liquidityUsd: number;
  volume24hUsd: number;
  priceChange24hPct: number;
  gtScore: number;
  kind: 'crypto' | 'rwa_stock';
  issuer?: string;
}

interface DexesApiPayload {
  sourceMode: 'coingecko-analyst' | 'geckoterminal-public' | 'snapshot-demo';
  dexCards: DexBenchmarkCard[];
  cryptoPools: ScreenedPoolItem[];
  rwaStocks: ScreenedPoolItem[];
}

function gradeBadgeStyle(grade: DexBenchmarkCard['grade']) {
  if (grade === 'A') return 'text-[#00a854] border-[#00a854] bg-[#ecffe6]';
  if (grade === 'A-') return 'text-[#0057ff] border-[#0057ff] bg-[#e6f7ff]';
  if (grade === 'B') return 'text-[#d97706] border-[#d97706] bg-[#fff8dc]';
  return 'text-[#e61e3a] border-[#e61e3a] bg-[#fff0f2]';
}

function DexesClient() {
  const searchParams = useSearchParams();
  const initialFilter =
    searchParams.get('filter') === 'rwa'
      ? 'rwa'
      : searchParams.get('filter') === 'safe'
      ? 'safe'
      : 'all';

  const [filter, setFilter] = useState<'all' | 'rwa' | 'safe'>(initialFilter);
  const [data, setData] = useState<DexesApiPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [badgeCopied, setBadgeCopied] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/cg/dexes')
      .then((r) => r.json())
      .then((json: DexesApiPayload) => {
        if (active) setData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const combinedPools: ScreenedPoolItem[] = data
    ? [...data.rwaStocks, ...data.cryptoPools]
    : [];

  const visiblePools = combinedPools.filter((p) => {
    if (filter === 'rwa') return p.kind === 'rwa_stock';
    if (filter === 'safe') return p.gtScore >= 75;
    return true;
  });

  const rotations = ['-1.4deg', '1.1deg', '-0.8deg', '1.6deg'];

  return (
    <div className="space-y-5">
      {/* TAPED ZINE HEADLINE */}
      <section className="zine-box p-4 relative overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="inline-block bg-[#fff59d] text-[#0b1a10] border border-[#0b1a10] px-2 py-0.5 text-[10px] font-pixel mb-1.5 -rotate-1">
              ISSUE NO. 01 · LIVE POOL BENCHMARK
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--ink)]">
              SOLANA DEX &amp; RWA BENCHMARK ZINE
            </h1>
            <p className="text-xs text-[var(--ink-muted)] mt-1">
              Where do Solana traders bleed the least? SCALES grades major Solana DEX venues and
              screens live Crypto + RWA Tokenized Stock pools.
            </p>
          </div>

          {data && (
            <div className="px-2.5 py-1 border-2 border-[var(--border-main)] bg-[var(--surface-paper)] text-[10px] font-pixel">
              FEED: {data.sourceMode.toUpperCase()}
            </div>
          )}
        </div>
      </section>

      {/* FOUR TILTED DEX STAMP CARDS */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {(data?.dexCards || []).map((card, idx) => (
          <div
            key={card.dex}
            className="zine-box p-3.5 space-y-2 transition-transform hover:rotate-0"
            style={{ transform: `rotate(${rotations[idx % rotations.length]})` }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-pixel text-[10px] text-[var(--ink-muted)]">SOLANA VENUE</div>
                <h2 className="font-pixel text-sm font-bold leading-tight whitespace-nowrap text-[var(--ink)]">
                  {card.dex}
                </h2>
              </div>
              <span
                className={`stamp-badge shrink-0 !px-1.5 !py-0.5 text-xs ${gradeBadgeStyle(card.grade)}`}
              >
                {card.grade}
              </span>
            </div>

            <div className="border-y border-dashed border-[var(--border-main)] py-1.5 font-mono text-xs space-y-0.5">
              <div className="flex justify-between">
                <span>EXECUTION:</span>
                <strong>{card.avgEdgeLabel}</strong>
              </div>
              <div className="flex justify-between">
                <span>MEDIAN DEPTH:</span>
                <strong>${Math.round(card.medianLiquidityUsd).toLocaleString()}</strong>
              </div>
              <div className="flex justify-between">
                <span>POOLS SCANNED:</span>
                <strong>{card.poolCount}</strong>
              </div>
            </div>

            <p className="text-[11px] text-[var(--ink-muted)] leading-snug">{card.verdict}</p>
          </div>
        ))}
      </section>

      {/* FILTERABLE CRYPTO + RWA STOCK POOLS TABLE */}
      <section className="zine-box p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`px-3 py-1 text-[11px] font-pixel border-2 border-[var(--border-main)] cursor-pointer ${
                filter === 'all'
                  ? 'bg-[var(--accent-primary)] text-[#0b1a10]'
                  : 'bg-[var(--surface-paper)] text-[var(--ink)]'
              }`}
            >
              [ALL POOLS ({combinedPools.length})]
            </button>
            <button
              type="button"
              onClick={() => setFilter('rwa')}
              className={`px-3 py-1 text-[11px] font-pixel border-2 border-[var(--border-main)] cursor-pointer ${
                filter === 'rwa'
                  ? 'bg-[var(--accent-cyan)] text-white'
                  : 'bg-[var(--surface-paper)] text-[var(--ink)]'
              }`}
            >
              [RWA STOCKS ({data?.rwaStocks.length || 0})]
            </button>
            <button
              type="button"
              onClick={() => setFilter('safe')}
              className={`px-3 py-1 text-[11px] font-pixel border-2 border-[var(--border-main)] cursor-pointer ${
                filter === 'safe'
                  ? 'bg-[#00a854] text-white'
                  : 'bg-[var(--surface-paper)] text-[var(--ink)]'
              }`}
            >
              [HIGH GT SCORE (75+)]
            </button>
          </div>

          <span className="text-[10px] font-pixel text-[var(--ink-muted)]">
            SORTED BY SCREENED RELEVANCE
          </span>
        </div>

        {loading ? (
          <div className="py-8 text-center font-pixel text-xs">
            QUERYING COINGECKO MEGAFILTER &amp; RWA FEEDS...
          </div>
        ) : (
          <div className="overflow-x-auto border border-[var(--border-main)]">
            <table className="w-full text-left border-collapse text-xs font-mono">
              <thead>
                <tr className="bg-[var(--surface-paper)] border-b-2 border-[var(--border-main)] text-[10px] font-pixel">
                  <th className="p-2">POOL / ASSET</th>
                  <th className="p-2">DEX</th>
                  <th className="p-2">SOLANA PRICE</th>
                  <th className="p-2">RWA SPREAD</th>
                  <th className="p-2">RESERVE DEPTH</th>
                  <th className="p-2">24H VOL</th>
                  <th className="p-2">GT SCORE</th>
                  <th className="p-2">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-dashed divide-[var(--border-main)]">
                {visiblePools.map((pool) => (
                  <tr key={pool.poolAddress + '-' + pool.name} className="hover:bg-[var(--surface-paper)]">
                    <td className="p-2 font-bold">
                      <span>{pool.name}</span>
                      {pool.kind === 'rwa_stock' && (
                        <span className="ml-1.5 px-1 py-0.5 text-[9px] font-pixel bg-[var(--accent-cyan)] text-white">
                          RWA STOCK
                        </span>
                      )}
                    </td>
                    <td className="p-2 uppercase text-[11px]">{pool.dex}</td>
                    <td className="p-2">
                      $
                      {pool.priceUsd >= 1
                        ? pool.priceUsd.toFixed(2)
                        : pool.priceUsd.toPrecision(4)}
                    </td>
                    <td className="p-2">
                      {typeof pool.premiumPct === 'number' ? (
                        <span
                          className={`font-bold ${
                            Math.abs(pool.premiumPct) > 1.5 ? 'text-[#e61e3a]' : 'text-[#00a854]'
                          }`}
                        >
                          {pool.premiumPct >= 0 ? '+' : ''}
                          {pool.premiumPct.toFixed(2)}% vs Ref
                        </span>
                      ) : (
                        <span className="text-[var(--ink-muted)]">—</span>
                      )}
                    </td>
                    <td className="p-2">${Math.round(pool.liquidityUsd).toLocaleString()}</td>
                    <td className="p-2">${Math.round(pool.volume24hUsd).toLocaleString()}</td>
                    <td className="p-2 font-bold">
                      <span
                        className={
                          pool.gtScore >= 80
                            ? 'text-[#00a854]'
                            : pool.gtScore >= 60
                            ? 'text-[#d97706]'
                            : 'text-[#e61e3a]'
                        }
                      >
                        {pool.gtScore}/100
                      </span>
                    </td>
                    <td className="p-2">
                      <Link
                        href={`/guard?mint=${encodeURIComponent(pool.baseAddress)}${
                          pool.kind === 'rwa_stock' ? '&tab=rwa' : ''
                        }`}
                        className="px-2 py-0.5 text-[9px] font-pixel bg-[var(--accent-primary)] text-[#0b1a10] border border-[var(--border-main)] hover:bg-[var(--accent-hot)] hover:text-white whitespace-nowrap"
                      >
                        GUARD SWAP →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* LINK BACK TO SCALES 88x31 EMBED BOX */}
      <section className="zine-coupon p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="font-pixel text-xs uppercase text-[var(--ink)]">
            LINK BACK TO SCALES! (NEOCITIES WEB-RING WIDGET)
          </h2>
          <p className="text-[11px] text-[var(--ink-muted)]">
            Embed our 88×31 badge on your Solana blog, Neocities zine, or trading terminal:
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-[88px] h-[31px] bg-[#0b1a10] border-2 border-[#b4f900] text-[#b4f900] font-pixel text-[9px] flex items-center justify-center">
            🦎 SCALES
          </div>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(
                '<a href="https://scales.trade"><img src="https://scales.trade/gecko-blink.svg" width="88" height="31" alt="Weighed on SCALES" /></a>'
              );
              setBadgeCopied(true);
              setTimeout(() => setBadgeCopied(false), 1800);
            }}
            className="win95-btn px-3 py-1.5 text-[10px] font-pixel cursor-pointer"
          >
            {badgeCopied ? 'COPIED HTML!' : '[COPY 88x31 HTML]'}
          </button>
        </div>
      </section>
    </div>
  );
}

export default function DexesPage() {
  return (
    <Suspense
      fallback={
        <div className="zine-box p-6 font-pixel text-xs">LOADING DEX BENCHMARK ZINE...</div>
      }
    >
      <DexesClient />
    </Suspense>
  );
}
