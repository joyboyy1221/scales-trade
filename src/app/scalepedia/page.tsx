'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ScalepediaGlobe } from '@/components/PixelSprites';

interface WikiSection {
  id: string;
  title: string;
  subtitle: string;
  summary: string;
  formula?: string;
  bullets: string[];
}

const WIKI_SECTIONS: WikiSection[] = [
  {
    id: 'hidden-slippage',
    title: '1. Hidden Slippage & Execution Edge',
    subtitle: 'Why "0.5% slippage" in a swap UI hides real dollar bleed',
    summary:
      'Most DEX frontends show price impact against an optimistic quote before transaction landing. When your swap actually mines 1–3 slots later, MEV bots, stale pool depth, or sudden candle wicks move the fill price away from the 1-minute market midpoint.',
    formula:
      'edgeBps = ((benchmarkMidUsd - fillPriceUsd) / benchmarkMidUsd) * 10,000  [for BUYs]',
    bullets: [
      'Positive edge (+bps) means you beat the 1-minute CoinGecko market midpoint (clean or favorable fill).',
      'Negative edge (-bps) means hidden slippage cost you extra dollars or SOL compared to fair 1m mid.',
      'SCALES expresses bleed in both USD and approximate SOL so every trader feels the real fee.',
    ],
  },
  {
    id: 'candle-autopsy',
    title: '2. 1-Minute Candle Autopsy & meta.base Math',
    subtitle: 'Avoiding inverted base/quote bugs on Solana pools',
    summary:
      'GeckoTerminal OHLCV endpoints return candles priced in USD for the pool’s meta.base token — not necessarily whichever token happened to sit on the left side of a swap trade payload. Naive tools compare token B fill price to token A candles and divide by 1000x by mistake.',
    bullets: [
      'SCALES inspects meta.base.address on every CoinGecko /pools/{pool}/ohlcv/minute call.',
      'Trade fill price and direction (BUY vs SELL base) are normalized against that exact base token mint.',
      'Swaps below -300 bps (-3%) or flagged as anomalous by CoinGecko trigger a SANDWICH_RISK warning stamp.',
    ],
  },
  {
    id: 'rwa-premium',
    title: '3. Solana RWA Tokenized Stock Premiums',
    subtitle: 'Why NVDAx or COINx on Solana can diverge from Nasdaq/NYSE',
    summary:
      'Tokenized US stocks (xStocks such as NVDAx, TSLAx, AAPLx, SPYx, and COINx) trade 24/7 on Solana DEXs like Meteora and Orca. Outside regular US Eastern equity market hours (or during weekend news spikes), DEX liquidity providers widen spreads, creating a Solana DEX Premium or Discount.',
    formula:
      'rwaPremiumPct = ((solanaPoolPriceUsd - coinGeckoGlobalRwaUsd) / coinGeckoGlobalRwaUsd) * 100',
    bullets: [
      'Green zone (-0.5% to +0.5%): Tight peg — safe for size.',
      'Warning zone (> +1.5%): You are paying a weekend/after-hours markup over NYSE/Nasdaq parity.',
      'ZineShell displays live NYC Eastern Market Open/Closed status next to 24/7 Solana blocks.',
    ],
  },
  {
    id: 'slippage-guard',
    title: '4. Slippage Guard, Solana Safety & Blinks',
    subtitle: 'Pre-trade protection + honest Solana token hygiene',
    summary:
      'Before signing a Jupiter v1 swap, SCALES reads pool depth, 1-minute high-low volatility, and SPL token metadata. Instead of setting lazy 5% ("Ape Lizard") slippage, SCALES computes the minimum safe bps tolerance needed for the trade to land without inviting sandwich bots.',
    bullets: [
      'Solana safety checks use gt_score, mint_authority, freeze_authority, and top_10 holder share.',
      'Every guarded check exports a shareable Solana Blink (/api/actions/guard) via @solana/actions.',
      'Important: All grades (A through D) and safety verdicts are computed locally by SCALES using CoinGecko & GeckoTerminal market feeds.',
    ],
  },
];

export default function ScalepediaPage() {
  const [query, setQuery] = useState('');

  const filtered = WIKI_SECTIONS.filter(
    (s) =>
      !query.trim() ||
      s.title.toLowerCase().includes(query.toLowerCase()) ||
      s.summary.toLowerCase().includes(query.toLowerCase()) ||
      s.bullets.some((b) => b.toLowerCase().includes(query.toLowerCase()))
  );

  return (
    <div className="space-y-5">
      {/* WIKI MASTHEAD (blake-vevo.neocities.org/wiki tribute) */}
      <section className="zine-box p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-[var(--border-main)] pb-4">
          <div className="flex items-center gap-3">
            <ScalepediaGlobe />
            <div>
              <h1 className="font-zine-serif text-3xl sm:text-4xl font-bold tracking-tight text-[var(--ink)]">
                SCALEPEDIA
              </h1>
              <div className="text-xs italic font-zine-serif text-[var(--ink-muted)]">
                The Free Solana Execution &amp; RWA Stock Encyclopedia that Tom the Lizard edits at 3 AM.
              </div>
            </div>
          </div>

          <div className="w-full sm:w-[250px]">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Scalepedia..."
              aria-label="Search Scalepedia articles"
              className="w-full bg-[var(--surface-paper)] text-[var(--ink)] border-2 border-[var(--border-main)] px-2.5 py-1.5 text-xs font-mono"
            />
          </div>
        </div>

        {/* Classic Wikipedia Infobox + Contents */}
        <div className="grid grid-cols-1 md:grid-cols-[1fr_240px] gap-4 pt-4 items-start">
          <div className="space-y-2 text-xs leading-relaxed">
            <p>
              <strong>SCALES</strong> (<em>Solana Candle Audit &amp; Leakage Execution System</em>) is a
              diagnostic trading terminal built for the <strong>Long Tail CoinGecko API Hackathon on Solana</strong>.
              It combines CoinGecko Analyst wallet trade histories, 1-minute OHLCV candlestick alignment,
              SPL token concentration checks, RWA tokenized stock parity tracking, and guarded Jupiter swap Blinks.
            </p>
            <div className="p-2.5 bg-[var(--surface-paper)] border border-[var(--border-main)] inline-block">
              <div className="font-pixel text-[10px] mb-1">CONTENTS</div>
              <ul className="space-y-0.5 text-[11px] font-mono">
                {WIKI_SECTIONS.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="wavy-link text-[var(--ink)]">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right Wikipedia Infobox */}
          <aside className="border-2 border-[var(--border-main)] bg-[var(--surface-paper)] p-2.5 text-[11px] font-mono space-y-1.5">
            <div className="bg-[var(--accent-primary)] text-[#0b1a10] font-pixel text-[10px] px-2 py-1 text-center border border-[var(--border-main)]">
              SYSTEM INFOBOX
            </div>
            <div className="flex justify-between border-b border-dashed border-[var(--border-main)] pb-1">
              <span>CHAIN:</span>
              <strong>Solana Mainnet</strong>
            </div>
            <div className="flex justify-between border-b border-dashed border-[var(--border-main)] pb-1">
              <span>DATA:</span>
              <strong>CoinGecko + GT</strong>
            </div>
            <div className="flex justify-between border-b border-dashed border-[var(--border-main)] pb-1">
              <span>ROUTER:</span>
              <strong>Jupiter v1 API</strong>
            </div>
            <div className="flex justify-between border-b border-dashed border-[var(--border-main)] pb-1">
              <span>BLINKS:</span>
              <strong>@solana/actions</strong>
            </div>
            <div className="flex justify-between">
              <span>MASCOT:</span>
              <strong>Tom the Lizard 🦎</strong>
            </div>
          </aside>
        </div>
      </section>

      {/* ENCYCLOPEDIA ARTICLES */}
      <div className="space-y-4">
        {filtered.map((sec) => (
          <article key={sec.id} id={sec.id} className="zine-box p-4 space-y-2.5">
            <div className="border-b-2 border-[var(--border-main)] pb-1.5">
              <h2 className="font-zine-serif text-xl sm:text-2xl font-bold text-[var(--ink)]">
                {sec.title}
              </h2>
              <div className="text-[11px] italic text-[var(--ink-muted)]">{sec.subtitle}</div>
            </div>

            <p className="text-xs leading-relaxed text-[var(--ink)]">{sec.summary}</p>

            {sec.formula && (
              <div className="p-2.5 bg-[#0b1a10] text-[#b4f900] border border-[var(--border-main)] font-mono text-[11px] overflow-x-auto">
                {sec.formula}
              </div>
            )}

            <ul className="list-disc pl-5 space-y-1 text-xs text-[var(--ink)]">
              {sec.bullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      {/* BOTTOM ACTION STRIP */}
      <section className="zine-coupon p-4 flex flex-wrap items-center justify-between gap-3">
        <span className="font-pixel text-xs text-[var(--ink)]">
          DONE READING? TRY IT LIVE ON YOUR WALLET OR NEXT SWAP:
        </span>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/audit"
            className="px-3 py-1.5 bg-[var(--accent-hot)] text-white border-2 border-[var(--border-main)] font-pixel text-[11px]"
          >
            [AUDIT WALLET →]
          </Link>
          <Link
            href="/guard"
            className="px-3 py-1.5 bg-[var(--accent-primary)] text-[#0b1a10] border-2 border-[var(--border-main)] font-pixel text-[11px]"
          >
            [GUARD SWAP →]
          </Link>
        </div>
      </section>
    </div>
  );
}

