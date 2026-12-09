'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useWallet } from '@solana/wallet-adapter-react';
import { CandleAutopsyChart } from '@/components/CandleAutopsyChart';
import { AnalyzedSwap, WalletAuditSummary } from '@/lib/executionMath';
import {
  SAMPLE_WALLETS,
  isValidSolanaAddress,
  shortenAddress,
} from '@/lib/solanaTokens';

interface AuditPayload {
  sourceMode: 'coingecko-analyst' | 'geckoterminal-public' | 'snapshot-demo';
  emptyReason?: 'EMPTY_WALLET' | 'NO_RECENT_DEX_SWAPS';
  mainnetTxCount?: number | null;
  summary: WalletAuditSummary;
  realizedPnlUsd: number;
  unrealizedPnlUsd: number;
  topTokenSafety: {
    symbol: string;
    mint: string;
    gtScore: number;
    mintAuthority: string;
    freezeAuthority: string;
    top10Pct: number;
    holdersCount: number;
  } | null;
}

function verdictStyle(v: AnalyzedSwap['verdict']) {
  if (v === 'BEAT_MID') return 'bg-[#00a854] text-white';
  if (v === 'CLEAN') return 'bg-[#b4f900] text-[#0b1a10]';
  if (v === 'BLEED') return 'bg-[#ff9900] text-[#0b1a10]';
  return 'bg-[#e61e3a] text-white';
}

function gradeColor(grade: string) {
  if (grade.startsWith('A')) return 'text-[#00a854]';
  if (grade.startsWith('B')) return 'text-[#0057ff]';
  if (grade.startsWith('C')) return 'text-[#d97706]';
  return 'text-[#e61e3a]';
}

function AuditView({ targetAddr }: { targetAddr: string }) {
  const router = useRouter();
  const { publicKey } = useWallet();

  const [addressInput, setAddressInput] = useState(targetAddr);
  const [data, setData] = useState<AuditPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [selectedSwapId, setSelectedSwapId] = useState<string>('');
  const [poppedOut, setPoppedOut] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/cg/audit?address=${encodeURIComponent(targetAddr)}`)
      .then(async (res) => {
        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `HTTP ${res.status}`);
        }
        return res.json() as Promise<AuditPayload>;
      })
      .then((json) => {
        if (!active) return;
        setData(json);
        if (json.summary.swaps.length > 0) {
          const worst = [...json.summary.swaps].sort((a, b) => a.edgeBps - b.edgeBps)[0];
          setSelectedSwapId(worst.id);
        }
      })
      .catch((e) => {
        if (!active) return;
        setErrorMsg(e instanceof Error ? e.message : 'Failed to load wallet audit.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [targetAddr]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = addressInput.trim();
    if (!isValidSolanaAddress(trimmed)) {
      setErrorMsg('Please enter a valid base58 Solana wallet address.');
      return;
    }
    setErrorMsg('');
    if (trimmed !== targetAddr) {
      router.push(`/audit?address=${encodeURIComponent(trimmed)}`);
    }
  };

  const activeAddress = targetAddr;

  const selectedSwap =
    data?.summary.swaps.find((s) => s.id === selectedSwapId) || data?.summary.swaps[0];

  return (
    <div className="space-y-5">
      {/* HEADER + ADDRESS INPUT */}
      <section className="zine-box p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-[10px] font-pixel text-[var(--ink-muted)]">
              SCALES EXECUTION X-RAY · SOLANA MAINNET
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--ink)]">
              WALLET EXECUTION AUTOPSY
            </h1>
          </div>

          {data && (
            <div className="px-2.5 py-1 border-2 border-[var(--border-main)] bg-[var(--surface-paper)] text-[10px] font-pixel">
              SOURCE:{' '}
              <span
                className={
                  data.sourceMode === 'coingecko-analyst'
                    ? 'text-[#00a854]'
                    : 'text-[var(--accent-amber)]'
                }
              >
                {data.sourceMode === 'coingecko-analyst'
                  ? 'LIVE COINGECKO ANALYST API'
                  : 'SNAPSHOT DEMO (SET COINGECKO_API_KEY FOR LIVE TRADES)'}
              </span>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={addressInput}
            onChange={(e) => setAddressInput(e.target.value)}
            placeholder="Paste Solana wallet address..."
            aria-label="Solana wallet address"
            className="flex-1 bg-[var(--surface)] text-[var(--ink)] border-2 border-[var(--border-main)] px-3 py-2 text-xs font-mono"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-[var(--accent-primary)] text-[#0b1a10] border-2 border-[var(--border-main)] font-pixel text-xs shadow-[3px_3px_0_var(--border-main)] cursor-pointer disabled:opacity-50"
          >
            {loading ? 'SCANNING...' : '[RUN X-RAY]'}
          </button>
          {publicKey && (
            <button
              type="button"
              onClick={() => router.push(`/audit?address=${encodeURIComponent(publicKey.toBase58())}`)}
              className="px-3 py-2 bg-[var(--accent-cyan)] text-white border-2 border-[var(--border-main)] font-pixel text-[11px] cursor-pointer"
            >
              USE PHANTOM ({shortenAddress(publicKey.toBase58())})
            </button>
          )}
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[10px] font-pixel text-[var(--ink-muted)]">PRESETS:</span>
          {SAMPLE_WALLETS.map((w) => (
            <button
              key={w.label}
              type="button"
              onClick={() => router.push(`/audit?address=${encodeURIComponent(w.address)}`)}
              className={`px-2 py-1 text-[10px] font-pixel border border-[var(--border-main)] cursor-pointer ${
                activeAddress === w.address
                  ? 'bg-[var(--accent-hot)] text-white'
                  : 'bg-[var(--surface-paper)] text-[var(--ink)]'
              }`}
              title={w.blurb}
            >
              {w.tag} · {w.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="p-2 bg-[#fff0f2] border-2 border-[#e61e3a] text-xs text-[#e61e3a] font-pixel">
            ERR: {errorMsg}
          </div>
        )}
      </section>

      {loading && !data ? (
        <div className="zine-box p-8 text-center font-pixel text-xs text-[var(--ink)]">
          FETCHING WALLET TRADES &amp; MATCHING 1-MINUTE COINGECKO CANDLES...
        </div>
      ) : data && data.summary.swaps.length === 0 ? (
        <section className="zine-box p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-[var(--border-main)] pb-3">
            <div>
              <div className="font-pixel text-xs text-[var(--accent-amber)]">
                {data.emptyReason === 'EMPTY_WALLET'
                  ? '0 SOLANA MAINNET TRANSACTIONS FOUND'
                  : '0 RECENT COINGECKO DEX SWAPS INDEXED'}
              </div>
              <div className="text-xs font-mono text-[var(--ink-muted)] mt-1">
                ADDR: {data.summary.walletAddress}
              </div>
            </div>
            <span className="stamp-badge text-xs text-[#00a854]">LIVE CHECK · 0 SWAPS</span>
          </div>

          <p className="text-xs font-mono leading-relaxed text-[var(--ink)]">
            {data.emptyReason === 'EMPTY_WALLET'
              ? 'Solana Mainnet RPC & CoinGecko found 0 transactions for this address (new/unused wallet, devnet wallet, or address typo). No fake sample receipt is shown.'
              : 'CoinGecko Analyst API returned 0 recent Solana DEX swaps for this wallet (recent activity may be simple SOL transfers, staking, or older than the live index window).'}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-[10px] font-pixel text-[var(--ink-muted)]">
              TRY LIVE ACTIVE WALLETS:
            </span>
            {SAMPLE_WALLETS.map((w) => (
              <button
                key={w.label}
                type="button"
                onClick={() => router.push(`/audit?address=${encodeURIComponent(w.address)}`)}
                className="px-2.5 py-1 text-[10px] font-pixel bg-[var(--accent-primary)] text-[#0b1a10] border-2 border-[var(--border-main)] shadow-[2px_2px_0_var(--border-main)] cursor-pointer"
              >
                {w.tag} · {w.label} →
              </button>
            ))}
          </div>
        </section>
      ) : data ? (
        <>
          {/* TOP GRID: SERRATED RECEIPT + WIN95 TOKEN SAFETY */}
          <section className="grid grid-cols-1 lg:grid-cols-[1.2fr_0.9fr] gap-4 items-start">
            {/* Thermal Audit Receipt */}
            <div className="receipt-paper p-4 relative">
              <div className="flex items-start justify-between border-b-2 border-dashed border-[#0b1a10] pb-2.5">
                <div>
                  <div className="font-pixel text-xs">WALLET AUDIT RECEIPT</div>
                  <div className="text-[11px] font-mono text-[#456352]">
                    ADDR: {shortenAddress(data.summary.walletAddress, 6)}
                  </div>
                </div>
                <span className={`stamp-badge text-lg ${gradeColor(data.summary.executionGrade)}`}>
                  GRADE {data.summary.executionGrade}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-3 border-b-2 border-dashed border-[#0b1a10] text-xs font-mono">
                <div>
                  <div className="text-[10px] text-[#456352]">SWAPS ANALYZED</div>
                  <div className="text-base font-bold">{data.summary.swapsAnalyzed}</div>
                </div>
                <div>
                  <div className="text-[10px] text-[#456352]">VOLUME TRACKED</div>
                  <div className="text-base font-bold">
                    ${Math.round(data.summary.totalVolumeUsd).toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#456352]">AVG EDGE VS 1M</div>
                  <div
                    className={`text-base font-bold ${
                      data.summary.avgEdgeBps >= 0 ? 'text-[#00a854]' : 'text-[#e61e3a]'
                    }`}
                  >
                    {data.summary.avgEdgeBps >= 0 ? '+' : ''}
                    {data.summary.avgEdgeBps} bps
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#456352]">HIDDEN BLEED</div>
                  <div className="text-base font-bold text-[#e61e3a]">
                    -${Math.abs(data.summary.hiddenBleedUsd).toFixed(2)} (-
                    {Math.abs(data.summary.bleedSolApprox).toFixed(2)} SOL)
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#456352]">SAVED VS MID</div>
                  <div className="text-base font-bold text-[#00a854]">
                    +${data.summary.savedUsd.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-[#456352]">REALIZED PNL</div>
                  <div
                    className={`text-base font-bold ${
                      data.realizedPnlUsd >= 0 ? 'text-[#00a854]' : 'text-[#e61e3a]'
                    }`}
                  >
                    {data.realizedPnlUsd >= 0 ? '+' : '-'}$
                    {Math.abs(Math.round(data.realizedPnlUsd)).toLocaleString()}
                  </div>
                </div>
              </div>

              <div className="pt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span>{data.summary.percentileNote}</span>
                <span className="text-[10px] text-[#456352]">
                  BEST: <strong>{data.summary.bestDex.toUpperCase()}</strong> · WORST:{' '}
                  <strong>{data.summary.worstDex.toUpperCase()}</strong>
                </span>
              </div>
              <div className="mt-1.5 text-[10px] text-[#456352]">
                * Execution grades &amp; slippage deltas are computed by SCALES from CoinGecko 1m OHLCV data.
              </div>
            </div>

            {/* Win95 TOKEN_SAFETY.EXE */}
            {data.topTokenSafety && (
            <div className="win95-window p-2">
              <div className="win95-titlebar px-2.5 py-1 flex items-center justify-between text-[10px] font-pixel mb-2">
                <span>TOKEN_SAFETY.EXE — {data.topTokenSafety.symbol}</span>
                <span>[?] [X]</span>
              </div>

              <div className="bg-[var(--surface)] border border-[var(--border-main)] p-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between border-b border-dashed border-[var(--border-main)] pb-2">
                  <div>
                    <div className="text-[10px] font-pixel text-[var(--ink-muted)]">
                      GECKOTERMINAL SCORE
                    </div>
                    <div className="font-display text-2xl font-extrabold text-[var(--ink)]">
                      {data.topTokenSafety.gtScore}/100
                    </div>
                  </div>
                  <span
                    className={`stamp-badge text-xs ${
                      data.topTokenSafety.gtScore >= 75
                        ? 'text-[#00a854]'
                        : data.topTokenSafety.gtScore >= 50
                        ? 'text-[#d97706]'
                        : 'text-[#e61e3a]'
                    }`}
                  >
                    {data.topTokenSafety.gtScore >= 75
                      ? 'LOW RISK'
                      : data.topTokenSafety.gtScore >= 50
                      ? 'CAUTION'
                      : 'HIGH RISK'}
                  </span>
                </div>

                <div className="space-y-1 font-mono text-[11px]">
                  <div className="flex justify-between">
                    <span>MINT AUTHORITY:</span>
                    <span
                      className={
                        data.topTokenSafety.mintAuthority === 'no' ||
                        data.topTokenSafety.mintAuthority === 'revoked'
                          ? 'font-bold text-[#00a854]'
                          : 'font-bold text-[#e61e3a]'
                      }
                    >
                      {data.topTokenSafety.mintAuthority.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>FREEZE AUTHORITY:</span>
                    <span
                      className={
                        data.topTokenSafety.freezeAuthority === 'no' ||
                        data.topTokenSafety.freezeAuthority === 'revoked'
                          ? 'font-bold text-[#00a854]'
                          : 'font-bold text-[#e61e3a]'
                      }
                    >
                      {data.topTokenSafety.freezeAuthority.toUpperCase()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>TOP 10 HOLDERS:</span>
                    <span
                      className={
                        data.topTokenSafety.top10Pct <= 35
                          ? 'font-bold text-[#00a854]'
                          : 'font-bold text-[#e61e3a]'
                      }
                    >
                      {data.topTokenSafety.top10Pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>TOTAL HOLDERS:</span>
                    <span className="font-bold">
                      {data.topTokenSafety.holdersCount.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="pt-1 flex justify-between items-center">
                  <Link
                    href={`/guard?mint=${encodeURIComponent(data.topTokenSafety.mint)}`}
                    className="win95-btn px-2.5 py-1 text-[10px] font-pixel inline-block"
                  >
                    GUARD NEXT {data.topTokenSafety.symbol} SWAP →
                  </Link>
                  <span className="text-[9px] text-[var(--ink-muted)]">SOLANA SPL AUDIT</span>
                </div>
              </div>
            </div>
            )}
          </section>

          {/* 1-MINUTE CANDLE AUTOPSY CHART */}
          {selectedSwap && (
            <section className={poppedOut ? 'fixed inset-0 z-50 bg-black/85 p-4 flex items-center justify-center' : ''}>
              <div className={poppedOut ? 'w-full max-w-[900px]' : 'w-full'}>
                <CandleAutopsyChart
                  swap={selectedSwap}
                  isPoppedOut={poppedOut}
                  onPopOut={() => setPoppedOut((p) => !p)}
                />
              </div>
            </section>
          )}

          {/* DEX SCORECARD */}
          <section className="zine-box p-4 space-y-3">
            <h2 className="font-pixel text-xs uppercase text-[var(--ink)]">
              DEX VENUE SCORECARD (THIS WALLET)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {data.summary.dexScorecard.map((row) => (
                <div key={row.dex} className="zine-double-box p-3 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-pixel text-xs uppercase text-[var(--ink)]">
                      {row.dex}
                    </span>
                    <span className={`font-pixel text-sm ${gradeColor(row.grade)}`}>
                      {row.grade}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-[var(--ink-muted)]">
                    {row.swapsCount} swaps · ${Math.round(row.volumeUsd).toLocaleString()}
                  </div>
                  <div
                    className={`text-xs font-bold font-mono ${
                      row.avgEdgeBps >= 0 ? 'text-[#00a854]' : 'text-[#e61e3a]'
                    }`}
                  >
                    Avg Edge: {row.avgEdgeBps >= 0 ? '+' : ''}
                    {row.avgEdgeBps} bps
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* CLICKABLE AUDITED SWAPS TABLE */}
          <section className="zine-box p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-pixel text-xs uppercase text-[var(--ink)]">
                AUDITED SWAPS LOG (CLICK ANY ROW FOR 1M CANDLE X-RAY)
              </h2>
              <span className="text-[10px] font-pixel text-[var(--ink-muted)]">
                SHOWING {data.summary.swaps.length} SWAPS
              </span>
            </div>

            <div className="overflow-x-auto border border-[var(--border-main)]">
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-[var(--surface-paper)] border-b-2 border-[var(--border-main)] text-[10px] font-pixel">
                    <th className="p-2">PAIR</th>
                    <th className="p-2">DEX</th>
                    <th className="p-2">VOLUME</th>
                    <th className="p-2">FILL VS MID</th>
                    <th className="p-2">$ IMPACT</th>
                    <th className="p-2">VERDICT</th>
                    <th className="p-2">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed divide-[var(--border-main)]">
                  {data.summary.swaps.map((s) => {
                    const isSelected = selectedSwap?.id === s.id;
                    return (
                      <tr
                        key={s.id}
                        onClick={() => setSelectedSwapId(s.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-[var(--accent-primary)]/25'
                            : 'hover:bg-[var(--surface-paper)]'
                        }`}
                      >
                        <td className="p-2 font-bold">
                          <span>{s.displayPair}</span>
                          {s.isRwaStock && (
                            <span className="ml-1.5 px-1 py-0.5 text-[9px] font-pixel bg-[var(--accent-cyan)] text-white">
                              RWA
                            </span>
                          )}
                        </td>
                        <td className="p-2 uppercase text-[11px]">{s.poolDex}</td>
                        <td className="p-2">${Math.round(s.volumeUsd).toLocaleString()}</td>
                        <td
                          className={`p-2 font-bold ${
                            s.edgeBps >= 0 ? 'text-[#00a854]' : 'text-[#e61e3a]'
                          }`}
                        >
                          {s.edgeBps >= 0 ? '+' : ''}
                          {s.edgeBps} bps
                        </td>
                        <td
                          className={`p-2 font-bold ${
                            s.usdImpact >= 0 ? 'text-[#00a854]' : 'text-[#e61e3a]'
                          }`}
                        >
                          {s.usdImpact >= 0 ? '+' : '-'}${Math.abs(s.usdImpact).toFixed(2)}
                        </td>
                        <td className="p-2">
                          <span className={`px-1.5 py-0.5 text-[9px] font-pixel ${verdictStyle(s.verdict)}`}>
                            {s.verdict}
                          </span>
                        </td>
                        <td className="p-2">
                          <Link
                            href={`/guard?mint=${encodeURIComponent(s.toTokenAddress)}${
                              s.isRwaStock ? '&tab=rwa' : ''
                            }`}
                            onClick={(e) => e.stopPropagation()}
                            className="px-2 py-0.5 text-[9px] font-pixel border border-[var(--border-main)] bg-[var(--surface)] hover:bg-[var(--accent-primary)] hover:text-[#0b1a10]"
                          >
                            GUARD →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </div>
  );
}

function AuditClient() {
  const searchParams = useSearchParams();
  const paramAddr = searchParams.get('address');
  const targetAddr =
    paramAddr && isValidSolanaAddress(paramAddr) ? paramAddr : SAMPLE_WALLETS[0].address;
  return <AuditView key={targetAddr} targetAddr={targetAddr} />;
}

export default function AuditPage() {
  return (
    <Suspense
      fallback={
        <div className="zine-box p-6 font-pixel text-xs">LOADING WALLET X-RAY...</div>
      }
    >
      <AuditClient />
    </Suspense>
  );
}
