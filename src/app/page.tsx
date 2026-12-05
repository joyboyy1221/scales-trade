'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useWallet } from '@solana/wallet-adapter-react';
import { LizardTvSimulator } from '@/components/LizardTvSimulator';
import { PixelGrassSilhouette } from '@/components/PixelSprites';
import {
  RWA_STOCK_TOKENS,
  SAMPLE_WALLETS,
  isValidSolanaAddress,
  shortenAddress,
} from '@/lib/solanaTokens';

export default function HomePage() {
  const router = useRouter();
  const { publicKey } = useWallet();
  const [walletInput, setWalletInput] = useState(SAMPLE_WALLETS[0].address);
  const [inputError, setInputError] = useState('');

  const handleAuditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = walletInput.trim();
    if (!isValidSolanaAddress(trimmed)) {
      setInputError('Enter a valid Solana wallet address (32–44 base58 chars) or click a preset below.');
      return;
    }
    setInputError('');
    router.push(`/audit?address=${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="space-y-6">
      {/* ABOVE-THE-FOLD HERO STAGE (EXACT CONCEPT ART MATCH ON OPEN GRAPH PAPER) */}
      <section className="relative pt-1 pb-2 space-y-4">
        {/* Clean SCALES.TRADE Header + Tilted Yellow Sticky Note directly on Graph Paper */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 px-1">
          <div className="space-y-1">
            <h1 className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight leading-none text-[var(--ink)]">
              SCALES.TRADE
            </h1>
            <p className="text-xs sm:text-[13px] font-mono text-[var(--ink-muted)]">
              Solana Execution X-Ray · RWA Stock Parity · Guarded Jupiter Swaps
            </p>
          </div>

          {/* Tilted Yellow Sticky Note (Follow-tilt micro-interaction) */}
          <div
            className="shrink-0 bg-[#fef08a] text-[#0b1a10] border border-[#0b1a10]/60 px-3.5 py-2.5 w-full sm:w-[196px] shadow-[3px_4px_0_rgba(11,26,16,0.85)] rotate-[2.8deg] hover:rotate-0 hover:-translate-y-1 hover:shadow-[6px_6px_0_rgba(11,26,16,0.9)] transition-all duration-150 cursor-default"
          >
            <p className="text-xs font-bold leading-snug font-mono">
              You&apos;re not bleeding slippage.{' '}
              <span className="underline decoration-[#e61e3a] decoration-2">Yet.</span>
            </p>
            <div className="mt-1 text-[9px] font-pixel text-[#9e0b1c] text-right">
              — TOM 🦎
            </div>
          </div>
        </div>

        {/* 3D Beige CRT Monitor + Floating Stickers + Stitched Coupon */}
        <LizardTvSimulator />

        {/* Flush Pixel Grass Divider right under Hero Stage */}
        <div className="pt-2 -mx-3 sm:-mx-5 border-b-2 border-[var(--border-main)] overflow-hidden">
          <PixelGrassSilhouette />
        </div>
      </section>

      {/* QUICK WALLET AUDIT BAR */}
      <section className="zine-box p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-pixel text-xs uppercase text-[var(--ink)] flex items-center gap-2">
            <span className="inline-block w-2.5 h-2.5 bg-[var(--accent-hot)] border border-[var(--border-main)]" />
            STEP 01 · X-RAY ANY SOLANA WALLET
          </h2>
          {publicKey && (
            <button
              type="button"
              onClick={() => router.push(`/audit?address=${encodeURIComponent(publicKey.toBase58())}`)}
              className="px-2.5 py-1 text-[10px] font-pixel bg-[var(--accent-primary)] text-[#0b1a10] border-2 border-[var(--border-main)] shadow-[2px_2px_0_var(--border-main)] hover:-translate-y-0.5 transition-transform cursor-pointer"
            >
              AUDIT CONNECTED ({shortenAddress(publicKey.toBase58())})
            </button>
          )}
        </div>

        <form onSubmit={handleAuditSubmit} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={walletInput}
            onChange={(e) => {
              setWalletInput(e.target.value);
              if (inputError) setInputError('');
            }}
            placeholder="Paste Solana wallet address (e.g. JUP6L...)"
            aria-label="Solana wallet address"
            className="flex-1 bg-[var(--surface)] text-[var(--ink)] border-2 border-[var(--border-main)] px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
          />
          <button
            type="submit"
            className="px-4 py-2 bg-[var(--accent-hot)] text-white border-2 border-[var(--border-main)] font-pixel text-xs shadow-[3px_3px_0_var(--border-main)] hover:translate-x-[-1px] hover:translate-y-[-1px] cursor-pointer whitespace-nowrap"
          >
            [X-RAY WALLET →]
          </button>
        </form>

        {inputError && (
          <p className="text-[11px] font-pixel text-[var(--accent-hot)]">{inputError}</p>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[10px] font-pixel text-[var(--ink-muted)]">TRY SAMPLE TRADER:</span>
          {SAMPLE_WALLETS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                setWalletInput(sample.address);
                router.push(`/audit?address=${encodeURIComponent(sample.address)}`);
              }}
              className="px-2 py-1 text-[10px] font-pixel border border-[var(--border-main)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--accent-primary)] hover:text-[#0b1a10] cursor-pointer"
              title={sample.blurb}
            >
              {sample.tag} · {sample.label}
            </button>
          ))}
        </div>
      </section>

      {/* THREE-CARD STITCHED WORKFLOW STRIP */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Link
          href="/audit"
          className="zine-box p-3.5 block hover:-translate-y-0.5 transition-transform group"
        >
          <div className="flex items-center justify-between text-[10px] font-pixel text-[var(--ink-muted)] mb-1">
            <span>01 / AUDIT FILL</span>
            <span className="text-[var(--accent-hot)]">X-RAY →</span>
          </div>
          <h3 className="font-display font-bold text-base text-[var(--ink)] group-hover:underline">
            CoinGecko 1m Candle Match
          </h3>
          <p className="text-[11px] text-[var(--ink-muted)] mt-1 leading-snug">
            Pulls real wallet trades + 1-minute OHLCV candles to expose hidden slippage in $ and SOL.
          </p>
        </Link>

        <Link
          href="/guard?tab=rwa"
          className="zine-box p-3.5 block hover:-translate-y-0.5 transition-transform group"
        >
          <div className="flex items-center justify-between text-[10px] font-pixel text-[var(--ink-muted)] mb-1">
            <span>02 / RWA STOCKS</span>
            <span className="text-[var(--accent-cyan)]">CHECK PEG →</span>
          </div>
          <h3 className="font-display font-bold text-base text-[var(--ink)] group-hover:underline">
            NVDAx · TSLAx · SPYx Gap
          </h3>
          <p className="text-[11px] text-[var(--ink-muted)] mt-1 leading-snug">
            Compares tokenized Solana equities vs global RWA reference prices so you don&apos;t overpay on weekends.
          </p>
        </Link>

        <Link
          href="/guard"
          className="zine-box p-3.5 block hover:-translate-y-0.5 transition-transform group"
        >
          <div className="flex items-center justify-between text-[10px] font-pixel text-[var(--ink-muted)] mb-1">
            <span>03 / GUARD SWAP</span>
            <span className="text-[#00a854]">PROTECT →</span>
          </div>
          <h3 className="font-display font-bold text-base text-[var(--ink)] group-hover:underline">
            Jupiter + Solana Blink
          </h3>
          <p className="text-[11px] text-[var(--ink-muted)] mt-1 leading-snug">
            Computes safe slippage bps from live 1m pool volatility and executes guarded Jupiter swaps or Blinks.
          </p>
        </Link>
      </section>

      {/* RECEIPT TEASER + LIVE RWA STOCK BOARD */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-4 items-start">
        <div className="receipt-paper p-4 relative">
          <div
            className="h-2 -mt-4 -mx-4 mb-3 border-b border-dashed border-[#0b1a10]"
            style={{
              backgroundImage:
                'linear-gradient(135deg, #0b1a10 50%, transparent 50%), linear-gradient(225deg, #0b1a10 50%, transparent 50%)',
              backgroundSize: '12px 8px',
              backgroundRepeat: 'repeat-x',
              opacity: 0.18,
            }}
          />

          <div className="flex items-start justify-between border-b-2 border-dashed border-[#0b1a10] pb-2">
            <div>
              <div className="font-pixel text-[11px]">SCALES TERMINAL #404</div>
              <div className="text-[10px] text-[#456352]">SOLANA EXECUTION AUDIT RECEIPT</div>
            </div>
            <span className="stamp-badge text-sm text-[#e61e3a]">GRADE C+</span>
          </div>

          <div className="py-3 space-y-1.5 text-xs font-mono">
            <div className="flex justify-between">
              <span>SWAPS WEIGHED (LAST 30)</span>
              <span className="font-bold">14 SWAPS</span>
            </div>
            <div className="flex justify-between">
              <span>HIDDEN BLEED VS 1M MID</span>
              <span className="font-bold text-[#e61e3a]">-$189.40 (-1.12 SOL)</span>
            </div>
            <div className="flex justify-between">
              <span>BEST VENUE (CLEANEST)</span>
              <span className="font-bold text-[#00a854]">METEORA (+0.18% BEAT)</span>
            </div>
            <div className="flex justify-between">
              <span>WORST VENUE (LEAKIEST)</span>
              <span className="font-bold text-[#e61e3a]">PUMPSWAP (-3.45% BLEED)</span>
            </div>
            <div className="flex justify-between">
              <span>RWA STOCK SPREAD</span>
              <span className="font-bold text-[#0057ff]">NVDAx +1.80% PREMIUM</span>
            </div>
          </div>

          <div className="border-t-2 border-dashed border-[#0b1a10] pt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[10px] text-[#456352]">* POWERED BY COINGECKO 1M OHLCV</span>
            <Link
              href="/audit"
              className="px-3 py-1 bg-[#0b1a10] text-[#b4f900] font-pixel text-[11px] hover:bg-[#e61e3a] hover:text-white transition-colors"
            >
              [INSPECT FULL RECEIPT →]
            </Link>
          </div>
        </div>

        <div className="win95-window p-2">
          <div className="win95-titlebar px-2 py-1 flex items-center justify-between text-[10px] font-pixel mb-2">
            <span>STOCK_ORACLE_24_7.EXE</span>
            <span className="bg-[#d4d0c8] text-black px-1 border border-black text-[9px]">RWA</span>
          </div>

          <div className="p-2 bg-[var(--surface)] border border-[var(--border-main)] space-y-2">
            <div className="text-[11px] text-[var(--ink)] leading-snug">
              Trade tokenized US equities on Solana 24/7 — but check if Solana DEX liquidity is trading at a steep premium first:
            </div>

            <div className="divide-y divide-dashed divide-[var(--border-main)] border border-[var(--border-main)]">
              {RWA_STOCK_TOKENS.map((stock) => (
                <div
                  key={stock.symbol}
                  className="px-2.5 py-1.5 flex items-center justify-between text-xs hover:bg-[var(--surface-paper)]"
                >
                  <div>
                    <span className="font-pixel text-[11px] text-[var(--ink)]">{stock.symbol}</span>
                    <span className="text-[10px] text-[var(--ink-muted)] ml-2">
                      {stock.issuer} · {stock.tickerHint}
                    </span>
                  </div>
                  <Link
                    href={`/guard?tab=rwa&mint=${encodeURIComponent(stock.mint)}`}
                    className="px-2 py-0.5 text-[10px] font-pixel bg-[var(--accent-cyan)] text-white border border-[var(--border-main)] hover:opacity-90"
                  >
                    GUARD →
                  </Link>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-1 text-[10px] font-pixel">
              <Link href="/dexes?filter=rwa" className="wavy-link text-[var(--ink)]">
                Compare All RWA Pools
              </Link>
              <Link href="/scalepedia#rwa-premium" className="text-[var(--ink-muted)] hover:underline">
                What is RWA Premium?
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* PIXEL GRASS SILHOUETTE FOOTER BORDER */}
      <div className="pt-2 -mx-3 sm:-mx-5 -mb-3 sm:-mb-5 overflow-hidden">
        <PixelGrassSilhouette />
      </div>
    </div>
  );
}
