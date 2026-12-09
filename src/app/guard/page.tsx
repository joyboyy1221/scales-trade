'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { VersionedTransaction } from '@solana/web3.js';
import { useConnection, useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { playLizardMemeSound, playWarningBeep } from '@/lib/audioEngine';
import {
  ALL_PRESET_TOKENS,
  CRYPTO_TOKENS,
  RWA_STOCK_TOKENS,
  WSOL_MINT,
  isValidSolanaAddress,
  shortenAddress,
} from '@/lib/solanaTokens';

interface GuardApiPayload {
  sourceMode: 'coingecko-analyst' | 'geckoterminal-public' | 'snapshot-demo';
  solPriceUsd?: number;
  token: {
    mint: string;
    symbol: string;
    name: string;
    kind: 'crypto' | 'rwa_stock';
    issuer?: string;
    priceUsd: number;
    poolAddress: string;
    poolDex: string;
    poolLiquidityUsd: number;
    volatility1mPct: number;
    gtScore: number;
    mintAuthority: string;
    freezeAuthority: string;
    top10HolderPct: number;
    holdersCount: number;
    rwaReferenceUsd?: number;
    rwaPremiumPct?: number;
  };
  guard: {
    recommendedSlippageBps: number;
    estimatedImpactPct: number;
    verdict: 'SAFE_TO_SWAP' | 'CAUTION' | 'APE_TRAP';
    reasons: string[];
  };
}

function GuardView({
  initialTab,
  initialMint,
}: {
  initialTab: 'crypto' | 'rwa';
  initialMint: string;
}) {
  const { connection } = useConnection();
  const { publicKey, sendTransaction } = useWallet();

  const [tab, setTab] = useState<'crypto' | 'rwa'>(initialTab);
  const [selectedMint, setSelectedMint] = useState(initialMint);
  const [customMint, setCustomMint] = useState(initialMint);
  const [solAmount, setSolAmount] = useState(1.5);
  const [solPriceUsd, setSolPriceUsd] = useState(61);
  const [guardOn, setGuardOn] = useState(true);

  const [guardData, setGuardData] = useState<GuardApiPayload | null>(null);
  const [loadingCheck, setLoadingCheck] = useState(true);
  const [quoteLoading, setQuoteLoading] = useState(false);
  const [quoteInfo, setQuoteInfo] = useState<{
    outAmountRaw: string;
    priceImpactPct: string;
    routeLabel: string;
    rawQuote: unknown;
  } | null>(null);
  const [txStatus, setTxStatus] = useState<string>('');
  const [txSig, setTxSig] = useState<string>('');
  const [blinkCopied, setBlinkCopied] = useState(false);

  const usdSize = useMemo(
    () => Math.max(10, Math.round(solAmount * solPriceUsd)),
    [solAmount, solPriceUsd]
  );

  useEffect(() => {
    if (!isValidSolanaAddress(selectedMint)) return;
    let active = true;
    fetch(
      `/api/cg/guard?mint=${encodeURIComponent(selectedMint)}&usd=${encodeURIComponent(
        String(usdSize)
      )}`
    )
      .then(async (res) => {
        if (!res.ok) throw new Error(`Guard check failed (${res.status})`);
        return res.json() as Promise<GuardApiPayload>;
      })
      .then((json) => {
        if (!active) return;
        setGuardData(json);
        if (json.solPriceUsd && json.solPriceUsd > 0) {
          const nextSol = json.solPriceUsd;
          setSolPriceUsd((prev) => (Math.abs(nextSol - prev) >= 0.5 ? nextSol : prev));
        }
        setQuoteInfo(null);
        setTxStatus('');
        if (json.guard.verdict === 'APE_TRAP') {
          playWarningBeep();
        }
      })
      .catch((e) => {
        if (!active) return;
        setTxStatus(e instanceof Error ? e.message : 'Failed to inspect pool.');
      })
      .finally(() => {
        if (active) setLoadingCheck(false);
      });
    return () => {
      active = false;
    };
  }, [selectedMint, usdSize]);

  const effectiveBps = guardOn
    ? guardData?.guard.recommendedSlippageBps ?? 65
    : 500;

  const activePreset = ALL_PRESET_TOKENS.find((t) => t.mint === selectedMint);

  const handleFetchJupiterQuote = async () => {
    if (!guardData) return;
    if (guardData.token.mint === WSOL_MINT) {
      setTxStatus('Select a non-SOL output token (e.g. BONK, JUP, NVDAx) to route from SOL.');
      return;
    }

    setQuoteLoading(true);
    setTxStatus('');
    setTxSig('');
    try {
      const lamports = Math.max(1_000_000, Math.round(solAmount * 1e9));
      const res = await fetch(
        `/api/jupiter/quote?inputMint=${WSOL_MINT}&outputMint=${encodeURIComponent(
          guardData.token.mint
        )}&amount=${lamports}&slippageBps=${effectiveBps}`
      );
      const json = await res.json();
      if (!res.ok || !json.quote) {
        throw new Error(json.error || 'Jupiter quote unavailable for this pool right now.');
      }
      const routePlan = Array.isArray(json.quote.routePlan) ? json.quote.routePlan : [];
      const firstLabel = routePlan[0]?.swapInfo?.label || 'Jupiter Aggregator';
      setQuoteInfo({
        outAmountRaw: String(json.quote.outAmount ?? '0'),
        priceImpactPct: String(json.quote.priceImpactPct ?? '0'),
        routeLabel: firstLabel,
        rawQuote: json.quote,
      });
      playLizardMemeSound(guardOn);
    } catch (e) {
      setTxStatus(e instanceof Error ? e.message : 'Quote request failed.');
    } finally {
      setQuoteLoading(false);
    }
  };

  const handleExecuteSwap = async () => {
    if (!publicKey || !quoteInfo?.rawQuote) return;
    setQuoteLoading(true);
    setTxStatus('Building guarded Jupiter transaction...');
    try {
      const res = await fetch('/api/jupiter/quote', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          quoteResponse: quoteInfo.rawQuote,
          userPublicKey: publicKey.toBase58(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.swapTransaction) {
        throw new Error(json.error || 'Could not build swap transaction.');
      }

      const rawBytes = Uint8Array.from(atob(json.swapTransaction), (c) => c.charCodeAt(0));
      const tx = VersionedTransaction.deserialize(rawBytes);
      setTxStatus('Waiting for Phantom wallet approval...');
      const sig = await sendTransaction(tx, connection);
      setTxSig(sig);
      setTxStatus('Swap broadcasted to Solana! Confirming...');
      window.dispatchEvent(new Event('scales:swap-event'));
    } catch (e) {
      setTxStatus(e instanceof Error ? e.message : 'Swap cancelled or rejected.');
    } finally {
      setQuoteLoading(false);
    }
  };

  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://scales.trade';
  const blinkPath = `/api/actions/guard?mint=${encodeURIComponent(
    selectedMint
  )}&amount=${solAmount}&bps=${effectiveBps}`;
  const fullBlinkUrl = `${origin}${blinkPath}`;
  const dialToUrl = `https://dial.to/?action=${encodeURIComponent(`solana-action:${fullBlinkUrl}`)}`;

  const verdictColor =
    guardData?.guard.verdict === 'SAFE_TO_SWAP'
      ? 'text-[#00a854]'
      : guardData?.guard.verdict === 'CAUTION'
      ? 'text-[#d97706]'
      : 'text-[#e61e3a]';

  const tokenList = tab === 'rwa' ? RWA_STOCK_TOKENS : CRYPTO_TOKENS.filter((t) => t.mint !== WSOL_MINT);

  return (
    <div className="space-y-5">
      {/* HEADER */}
      <section className="zine-box p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[10px] font-pixel text-[var(--ink-muted)]">
            PRE-TRADE SLIPPAGE GUARD · CRYPTO + TOKENIZED STOCKS
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--ink)]">
            GUARDED SWAP &amp; RWA ORACLE
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setTab('crypto');
              const firstCrypto = CRYPTO_TOKENS.find((t) => t.mint !== WSOL_MINT)!;
              setSelectedMint(firstCrypto.mint);
              setCustomMint(firstCrypto.mint);
            }}
            className={`px-3 py-1.5 text-xs font-pixel border-2 border-[var(--border-main)] cursor-pointer ${
              tab === 'crypto'
                ? 'bg-[var(--accent-primary)] text-[#0b1a10] shadow-[2px_2px_0_var(--border-main)]'
                : 'bg-[var(--surface)] text-[var(--ink)]'
            }`}
          >
            [SOLANA CRYPTO]
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('rwa');
              setSelectedMint(RWA_STOCK_TOKENS[0].mint);
              setCustomMint(RWA_STOCK_TOKENS[0].mint);
            }}
            className={`px-3 py-1.5 text-xs font-pixel border-2 border-[var(--border-main)] cursor-pointer ${
              tab === 'rwa'
                ? 'bg-[var(--accent-cyan)] text-white shadow-[2px_2px_0_var(--border-main)]'
                : 'bg-[var(--surface)] text-[var(--ink)]'
            }`}
          >
            [STOCKS (RWA)]
          </button>
        </div>
      </section>

      {/* MAIN TWO-COLUMN TERMINAL */}
      <section className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-4 items-start">
        {/* LEFT: WIN95 GUARDED SWAP CONFIGURATOR */}
        <div className="win95-window p-2">
          <div className="win95-titlebar px-2.5 py-1 flex items-center justify-between text-[11px] font-pixel mb-2">
            <span>GUARDED_SWAP.EXE</span>
            <span>JUPITER v1</span>
          </div>

          <div className="bg-[var(--surface)] border border-[var(--border-main)] p-3 space-y-3">
            {/* Asset Quick Pills */}
            <div>
              <div className="text-[10px] font-pixel text-[var(--ink-muted)] mb-1.5">
                {tab === 'rwa'
                  ? 'SELECT TOKENIZED US STOCK (24/7 SOLANA RWA):'
                  : 'SELECT SOLANA ASSET:'}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tokenList.map((t) => (
                  <button
                    key={t.mint}
                    type="button"
                    onClick={() => {
                      setSelectedMint(t.mint);
                      setCustomMint(t.mint);
                    }}
                    className={`px-2.5 py-1 text-[11px] font-pixel border border-[var(--border-main)] cursor-pointer ${
                      selectedMint === t.mint
                        ? 'bg-[#0b1a10] text-[#b4f900]'
                        : 'bg-[var(--surface-paper)] text-[var(--ink)] hover:bg-[var(--accent-primary)]/40'
                    }`}
                  >
                    {t.symbol}
                    {t.tickerHint ? ` (${t.tickerHint})` : ''}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Mint Paste */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (isValidSolanaAddress(customMint.trim())) {
                  setSelectedMint(customMint.trim());
                } else {
                  setTxStatus('Invalid Solana token mint address.');
                }
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={customMint}
                onChange={(e) => setCustomMint(e.target.value)}
                placeholder="Or paste any SPL / RWA mint address..."
                aria-label="Custom SPL mint address"
                className="flex-1 bg-[var(--surface-paper)] text-[var(--ink)] border border-[var(--border-main)] px-2 py-1 text-[11px] font-mono"
              />
              <button type="submit" className="win95-btn px-2.5 py-1 text-[10px] font-pixel cursor-pointer">
                CHECK
              </button>
            </form>

            {/* SOL Amount Slider */}
            <div className="p-2.5 bg-[var(--surface-paper)] border border-dashed border-[var(--border-main)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-pixel text-[10px]">SWAP SIZE (SOL INPUT):</span>
                <span className="font-mono font-bold">
                  {solAmount.toFixed(2)} SOL (~${usdSize.toLocaleString()})
                </span>
              </div>
              <input
                type="range"
                min={0.25}
                max={25}
                step={0.25}
                value={solAmount}
                onChange={(e) => setSolAmount(Number(e.target.value))}
                className="w-full accent-[var(--accent-hot)] cursor-pointer"
              />
              <div className="flex justify-between text-[10px] font-mono text-[var(--ink-muted)]">
                {[0.5, 1.5, 5, 10, 25].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSolAmount(preset)}
                    className="underline cursor-pointer hover:text-[var(--ink)]"
                  >
                    {preset} SOL
                  </button>
                ))}
              </div>
            </div>

            {/* GUARD TOGGLE: SCALES GUARD vs APE LIZARD MODE */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setGuardOn(true);
                  playLizardMemeSound(true);
                }}
                className={`p-2 border-2 border-[var(--border-main)] text-left cursor-pointer ${
                  guardOn
                    ? 'bg-[#00a854] text-white shadow-[3px_3px_0_var(--border-main)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] opacity-75'
                }`}
              >
                <div className="font-pixel text-[10px]">
                  {guardOn ? '[X]' : '[ ]'} SCALES GUARD
                </div>
                <div className="text-[11px] font-mono mt-0.5">
                  Max Slippage: {guardData?.guard.recommendedSlippageBps ?? 65} bps
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setGuardOn(false);
                  playLizardMemeSound(false);
                  playWarningBeep();
                }}
                className={`p-2 border-2 border-[var(--border-main)] text-left cursor-pointer ${
                  !guardOn
                    ? 'bg-[#e61e3a] text-white shadow-[3px_3px_0_var(--border-main)]'
                    : 'bg-[var(--surface)] text-[var(--ink)] opacity-75'
                }`}
              >
                <div className="font-pixel text-[10px]">
                  {!guardOn ? '[X]' : '[ ]'} APE LIZARD
                </div>
                <div className="text-[11px] font-mono mt-0.5">Max Slippage: 500 bps (MEV Bait)</div>
              </button>
            </div>

            {/* JUPITER QUOTE & EXECUTION BUTTONS */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={handleFetchJupiterQuote}
                disabled={quoteLoading || loadingCheck}
                className="w-full py-2 bg-[var(--accent-primary)] text-[#0b1a10] border-2 border-[var(--border-main)] font-pixel text-xs shadow-[3px_3px_0_var(--border-main)] cursor-pointer disabled:opacity-50"
              >
                {quoteLoading
                  ? 'FETCHING JUPITER QUOTE...'
                  : `[GET GUARDED JUPITER QUOTE (${effectiveBps} BPS)]`}
              </button>

              {quoteInfo && (
                <div className="p-2.5 bg-[#0b1a10] text-[#b4f900] border border-[var(--border-main)] font-mono text-xs space-y-1.5">
                  <div className="flex justify-between">
                    <span>ROUTE:</span>
                    <span>{quoteInfo.routeLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>RAW OUTPUT UNITS:</span>
                    <span>{Number(quoteInfo.outAmountRaw).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>JUPITER PRICE IMPACT:</span>
                    <span>{(Number(quoteInfo.priceImpactPct) * 100).toFixed(3)}%</span>
                  </div>

                  {publicKey ? (
                    <button
                      type="button"
                      onClick={handleExecuteSwap}
                      disabled={quoteLoading}
                      className="w-full mt-1 py-2 bg-[#ff4d6d] text-white border border-white font-pixel text-xs cursor-pointer hover:bg-[#e61e3a]"
                    >
                      [SIGN &amp; EXECUTE IN PHANTOM ({shortenAddress(publicKey.toBase58())})]
                    </button>
                  ) : (
                    <div className="scales-wallet-wrap pt-1">
                      <WalletMultiButton />
                    </div>
                  )}
                </div>
              )}

              {txStatus && (
                <div className="p-2 bg-[var(--surface-paper)] border border-[var(--border-main)] text-[11px] font-mono">
                  {txStatus}
                  {txSig && (
                    <div className="mt-1">
                      <a
                        href={`https://solscan.io/tx/${txSig}`}
                        target="_blank"
                        rel="noreferrer"
                        className="underline font-bold text-[var(--accent-cyan)]"
                      >
                        View on Solscan ({shortenAddress(txSig, 6)}) ↗
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: LIVE PRE-TRADE POOL + RWA REPORT & BLINK CARD */}
        <div className="space-y-4">
          {/* Pool & RWA Audit Receipt */}
          <div className="receipt-paper p-4 space-y-3">
            <div className="flex items-start justify-between border-b-2 border-dashed border-[#0b1a10] pb-2">
              <div>
                <div className="font-pixel text-xs">
                  {guardData?.token.symbol || activePreset?.symbol || 'TOKEN'} PRE-TRADE CHECK
                </div>
                <div className="text-[10px] font-mono text-[#456352]">
                  MINT: {shortenAddress(selectedMint, 6)} · {guardData?.sourceMode || 'checking...'}
                </div>
              </div>
              {guardData && (
                <span className={`stamp-badge text-sm ${verdictColor}`}>
                  {guardData.guard.verdict.replaceAll('_', ' ')}
                </span>
              )}
            </div>

            {loadingCheck || !guardData ? (
              <div className="py-6 text-center font-pixel text-xs">
                WEIGHING POOL LIQUIDITY &amp; VOLATILITY...
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
                  <div>
                    <div className="text-[10px] text-[#456352]">SOLANA DEX PRICE</div>
                    <div className="font-bold text-sm">
                      ${guardData.token.priceUsd >= 1
                        ? guardData.token.priceUsd.toFixed(2)
                        : guardData.token.priceUsd.toPrecision(4)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#456352]">POOL DEPTH / VENUE</div>
                    <div className="font-bold text-sm uppercase">
                      ${Math.round(guardData.token.poolLiquidityUsd).toLocaleString()} ({guardData.token.poolDex})
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#456352]">1M VOLATILITY</div>
                    <div className="font-bold">{guardData.token.volatility1mPct.toFixed(2)}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-[#456352]">GT SCORE / TOP 10</div>
                    <div className="font-bold">
                      {guardData.token.gtScore}/100 · {guardData.token.top10HolderPct.toFixed(1)}%
                    </div>
                  </div>
                </div>

                {/* RWA STOCK PREMIUM ORACLE BOX */}
                {guardData.token.kind === 'rwa_stock' && (
                  <div className="p-2.5 bg-[#e6f7ff] border-2 border-[#0057ff] text-[#0b1a10] space-y-1">
                    <div className="font-pixel text-[10px] text-[#0057ff] flex justify-between">
                      <span>RWA TOKENIZED STOCK ORACLE</span>
                      <span>{guardData.token.issuer || 'xStocks'}</span>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span>GLOBAL EQUITY REF:</span>
                      <strong>${guardData.token.rwaReferenceUsd?.toFixed(2) ?? '—'}</strong>
                    </div>
                    <div className="flex justify-between text-xs font-mono">
                      <span>SOLANA DEX PREMIUM:</span>
                      <strong
                        className={
                          Math.abs(guardData.token.rwaPremiumPct ?? 0) > 1.5
                            ? 'text-[#e61e3a]'
                            : 'text-[#00a854]'
                        }
                      >
                        {(guardData.token.rwaPremiumPct ?? 0) >= 0 ? '+' : ''}
                        {(guardData.token.rwaPremiumPct ?? 0).toFixed(2)}%
                      </strong>
                    </div>
                  </div>
                )}

                {/* Guard Reasons */}
                <ul className="space-y-1 text-[11px] font-mono border-t border-dashed border-[#0b1a10] pt-2">
                  {guardData.guard.reasons.map((r, idx) => (
                    <li key={idx}>• {r}</li>
                  ))}
                </ul>
              </>
            )}
          </div>

          {/* SOLANA_BLINK.EXE SHAREABLE ACTION */}
          <div className="win95-window p-2">
            <div className="win95-titlebar px-2.5 py-1 flex items-center justify-between text-[10px] font-pixel mb-2">
              <span>SOLANA_BLINK.EXE</span>
              <span>@solana/actions</span>
            </div>

            <div className="bg-[var(--surface)] border border-[var(--border-main)] p-3 space-y-2 text-xs">
              <p className="text-[11px] text-[var(--ink-muted)] leading-snug">
                Share this guarded trade directly on X / Dialect with the exact SCALES max slippage ({effectiveBps} bps) locked in:
              </p>
              <div className="p-2 bg-[var(--surface-paper)] border border-[var(--border-main)] font-mono text-[10px] break-all">
                {blinkPath}
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(fullBlinkUrl);
                    setBlinkCopied(true);
                    setTimeout(() => setBlinkCopied(false), 1800);
                  }}
                  className="win95-btn px-2.5 py-1 text-[10px] font-pixel cursor-pointer"
                >
                  {blinkCopied ? 'COPIED BLINK!' : '[COPY BLINK URL]'}
                </button>
                <a
                  href={dialToUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-2.5 py-1 bg-[var(--accent-cyan)] text-white border border-[var(--border-main)] text-[10px] font-pixel"
                >
                  [PREVIEW IN DIAL.TO ↗]
                </a>
                <Link
                  href="/scalepedia#slippage-guard"
                  className="px-2 py-1 text-[10px] font-pixel underline text-[var(--ink)]"
                >
                  HOW IT WORKS
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function GuardClient() {
  const searchParams = useSearchParams();
  const qMint = searchParams.get('mint');
  const qTabParam = searchParams.get('tab');
  const isRwaMint = Boolean(qMint && RWA_STOCK_TOKENS.some((t) => t.mint === qMint));
  const initialTab: 'crypto' | 'rwa' =
    qTabParam === 'rwa' || isRwaMint ? 'rwa' : 'crypto';
  const initialMint =
    qMint && isValidSolanaAddress(qMint)
      ? qMint
      : initialTab === 'rwa'
      ? RWA_STOCK_TOKENS[0].mint
      : CRYPTO_TOKENS[2].mint;

  return (
    <GuardView
      key={`${initialTab}:${initialMint}`}
      initialTab={initialTab}
      initialMint={initialMint}
    />
  );
}

export default function GuardPage() {
  return (
    <Suspense
      fallback={
        <div className="zine-box p-6 font-pixel text-xs">LOADING SWAP GUARD...</div>
      }
    >
      <GuardClient />
    </Suspense>
  );
}
