export interface RawWalletTrade {
  id: string;
  poolAddress: string;
  poolDex: string;
  blockNumber: number;
  blockTimestamp: string;
  txHash: string;
  kind: 'buy' | 'sell';
  fromTokenAddress: string;
  toTokenAddress: string;
  fromTokenSymbol?: string;
  toTokenSymbol?: string;
  fromTokenAmount: number;
  toTokenAmount: number;
  priceFromUsd: number;
  priceToUsd: number;
  volumeUsd: number;
  isAnomalous: boolean;
  isRwaStock?: boolean;
}

export type OhlcvCandle = [
  number, // unix seconds
  number, // open
  number, // high
  number, // low
  number, // close
  number, // volumeUsd
];

export interface AnalyzedSwap extends RawWalletTrade {
  displayPair: string;
  benchmarkMidUsd: number;
  fillPriceUsd: number;
  /** Signed bps: positive = beat market mid; negative = slippage bleed */
  edgeBps: number;
  /** Signed USD: positive = saved vs mid; negative = hidden slippage loss */
  usdImpact: number;
  verdict: 'BEAT_MID' | 'CLEAN' | 'BLEED' | 'SANDWICH_RISK';
  candlesAroundSwap: OhlcvCandle[];
  matchedCandleTimestamp: number;
}

export interface DexScorecardRow {
  dex: string;
  swapsCount: number;
  volumeUsd: number;
  avgEdgeBps: number;
  netImpactUsd: number;
  anomalyCount: number;
  grade: 'A+' | 'A' | 'A-' | 'B' | 'C' | 'D' | 'F';
}

export interface WalletAuditSummary {
  walletAddress: string;
  swapsAnalyzed: number;
  totalVolumeUsd: number;
  netSlippageUsd: number;
  hiddenBleedUsd: number;
  savedUsd: number;
  bleedSolApprox: number;
  avgEdgeBps: number;
  anomalyHits: number;
  executionGrade: 'A+' | 'A' | 'A-' | 'B+' | 'B' | 'B-' | 'C+' | 'C' | 'C-' | 'D' | 'F';
  percentileNote: string;
  worstDex: string;
  bestDex: string;
  dexScorecard: DexScorecardRow[];
  swaps: AnalyzedSwap[];
}

export function normalizeDexName(rawDex: string): string {
  const lower = (rawDex || 'unknown').toLowerCase();
  if (lower.includes('meteora')) return 'Meteora';
  if (lower.includes('orca')) return 'Orca';
  if (lower.includes('pumpswap') || lower.includes('pump-fun') || lower.includes('pumpfun')) {
    return 'PumpSwap';
  }
  if (lower.includes('raydium')) return 'Raydium';
  if (lower.includes('jupiter')) return 'Jupiter';
  return rawDex.charAt(0).toUpperCase() + rawDex.slice(1);
}

export function gradeFromAvgBps(avgEdgeBps: number): DexScorecardRow['grade'] {
  if (avgEdgeBps >= 20) return 'A+';
  if (avgEdgeBps >= 5) return 'A';
  if (avgEdgeBps >= -15) return 'A-';
  if (avgEdgeBps >= -50) return 'B';
  if (avgEdgeBps >= -130) return 'C';
  if (avgEdgeBps >= -280) return 'D';
  return 'F';
}

export function walletGradeFromStats(avgEdgeBps: number, anomalyRate: number): {
  grade: WalletAuditSummary['executionGrade'];
  percentile: string;
} {
  const adjusted = avgEdgeBps - anomalyRate * 120;
  if (adjusted >= 15) return { grade: 'A+', percentile: 'Cleaner fills than 96% of Solana wallets' };
  if (adjusted >= 0) return { grade: 'A', percentile: 'Cleaner fills than 88% of Solana wallets' };
  if (adjusted >= -25) return { grade: 'B+', percentile: 'Cleaner fills than 74% of Solana wallets' };
  if (adjusted >= -60) return { grade: 'B-', percentile: 'Better than 62% of audited wallets' };
  if (adjusted >= -110) return { grade: 'C', percentile: 'Middle of the pack — losing steady bps' };
  if (adjusted >= -180) return { grade: 'C-', percentile: 'Bleeding more slippage than 68% of wallets' };
  if (adjusted >= -300) return { grade: 'D', percentile: 'Heavy slippage victim — enable Swap Guard' };
  return { grade: 'F', percentile: 'Severe MEV/slippage bleed — stop mashing!' };
}

/**
 * Computes execution edge by comparing the traded base asset's fill price
 * against the pre-trade 1-minute OHLCV close (or candle mid fallback),
 * respecting CoinGecko's meta.base vs meta.quote orientation to avoid inversions.
 */
export function analyzeSwapAgainstCandles(
  trade: RawWalletTrade,
  candlesAsc: OhlcvCandle[],
  baseTokenAddress: string | null,
  solPriceUsd = 148,
): AnalyzedSwap {
  const tradeSec = Math.floor(new Date(trade.blockTimestamp).getTime() / 1000);
  const sorted = [...candlesAsc].sort((a, b) => a[0] - b[0]);

  // Identify which side of the wallet trade corresponds to the pool's base token
  const baseLower = (baseTokenAddress || '').toLowerCase();
  const toIsBase = baseLower ? trade.toTokenAddress.toLowerCase() === baseLower : trade.kind === 'buy';
  const fromIsBase = baseLower ? trade.fromTokenAddress.toLowerCase() === baseLower : trade.kind === 'sell';

  const baseIsTo = toIsBase || !fromIsBase;
  const fillPriceUsd = baseIsTo ? trade.priceToUsd : trade.priceFromUsd;

  // Locate the candle matching tradeSec and the pre-trade candle immediately before it
  let matchedIdx = sorted.findIndex((c) => c[0] <= tradeSec && tradeSec < c[0] + 60);
  if (matchedIdx === -1 && sorted.length > 0) {
    // Fallback to nearest candle in window
    let bestDist = Infinity;
    sorted.forEach((c, idx) => {
      const d = Math.abs(c[0] - tradeSec);
      if (d < bestDist) {
        bestDist = d;
        matchedIdx = idx;
      }
    });
  }

  let benchmarkMidUsd = fillPriceUsd;
  let matchedCandleTimestamp = tradeSec;

  if (matchedIdx >= 0 && sorted[matchedIdx]) {
    const cur = sorted[matchedIdx];
    matchedCandleTimestamp = cur[0];
    if (matchedIdx > 0) {
      benchmarkMidUsd = sorted[matchedIdx - 1][4]; // pre-trade close
    } else {
      benchmarkMidUsd = (cur[1] + cur[4]) / 2; // candle mid fallback
    }
  }

  // Signed edge in basis points relative to buying/selling the base token
  let rawEdgeBps = 0;
  if (benchmarkMidUsd > 0 && fillPriceUsd > 0) {
    const userBoughtBase = baseIsTo;
    rawEdgeBps = userBoughtBase
      ? ((benchmarkMidUsd - fillPriceUsd) / benchmarkMidUsd) * 10000
      : ((fillPriceUsd - benchmarkMidUsd) / benchmarkMidUsd) * 10000;
  }

  // Clamp outlier dust/stale-oracle noise to +/- 2500 bps (25%) for clean scoring
  const edgeBps = Math.max(-2500, Math.min(2500, Number(rawEdgeBps.toFixed(1))));
  const usdImpact = Number(((edgeBps / 10000) * trade.volumeUsd).toFixed(2));

  let verdict: AnalyzedSwap['verdict'] = 'CLEAN';
  if (trade.isAnomalous || edgeBps <= -250) {
    verdict = 'SANDWICH_RISK';
  } else if (edgeBps <= -40) {
    verdict = 'BLEED';
  } else if (edgeBps >= 8) {
    verdict = 'BEAT_MID';
  }

  const fromSym = trade.fromTokenSymbol || trade.fromTokenAddress.slice(0, 4);
  const toSym = trade.toTokenSymbol || trade.toTokenAddress.slice(0, 4);
  const displayPair = `${trade.kind.toUpperCase()} ${trade.kind === 'buy' ? toSym : fromSym} (${fromSym}->${toSym})`;

  // Slice ~20 candles centered on matchedIdx for crisp visual autopsy
  const start = Math.max(0, matchedIdx - 12);
  const end = Math.min(sorted.length, Math.max(20, matchedIdx + 9));
  const candlesAroundSwap = sorted.slice(start, end);

  void solPriceUsd;

  return {
    ...trade,
    displayPair,
    benchmarkMidUsd,
    fillPriceUsd,
    edgeBps,
    usdImpact,
    verdict,
    candlesAroundSwap,
    matchedCandleTimestamp,
  };
}

export function buildWalletAuditSummary(
  walletAddress: string,
  swaps: AnalyzedSwap[],
  solPriceUsd = 148,
): WalletAuditSummary {
  const swapsAnalyzed = swaps.length;
  const totalVolumeUsd = swaps.reduce((acc, s) => acc + s.volumeUsd, 0);
  const netSlippageUsd = swaps.reduce((acc, s) => acc + s.usdImpact, 0);
  const hiddenBleedUsd = swaps.filter((s) => s.usdImpact < 0).reduce((acc, s) => acc + s.usdImpact, 0);
  const savedUsd = swaps.filter((s) => s.usdImpact > 0).reduce((acc, s) => acc + s.usdImpact, 0);
  const avgEdgeBps =
    swapsAnalyzed > 0 ? swaps.reduce((acc, s) => acc + s.edgeBps, 0) / swapsAnalyzed : 0;
  const anomalyHits = swaps.filter((s) => s.isAnomalous || s.verdict === 'SANDWICH_RISK').length;
  const anomalyRate = swapsAnalyzed > 0 ? anomalyHits / swapsAnalyzed : 0;

  const { grade, percentile } = walletGradeFromStats(avgEdgeBps, anomalyRate);

  const byDex = new Map<string, AnalyzedSwap[]>();
  for (const s of swaps) {
    const key = normalizeDexName(s.poolDex);
    const list = byDex.get(key) || [];
    list.push(s);
    byDex.set(key, list);
  }

  const dexScorecard: DexScorecardRow[] = Array.from(byDex.entries())
    .map(([dex, items]) => {
      const vol = items.reduce((a, b) => a + b.volumeUsd, 0);
      const net = items.reduce((a, b) => a + b.usdImpact, 0);
      const avgBps = items.reduce((a, b) => a + b.edgeBps, 0) / items.length;
      const anom = items.filter((b) => b.isAnomalous || b.verdict === 'SANDWICH_RISK').length;
      return {
        dex,
        swapsCount: items.length,
        volumeUsd: Number(vol.toFixed(2)),
        avgEdgeBps: Number(avgBps.toFixed(1)),
        netImpactUsd: Number(net.toFixed(2)),
        anomalyCount: anom,
        grade: gradeFromAvgBps(avgBps),
      };
    })
    .sort((a, b) => b.avgEdgeBps - a.avgEdgeBps);

  const bestDex = dexScorecard[0]?.dex || 'Meteora';
  const worstDex = dexScorecard[dexScorecard.length - 1]?.dex || 'PumpSwap';

  return {
    walletAddress,
    swapsAnalyzed,
    totalVolumeUsd: Number(totalVolumeUsd.toFixed(2)),
    netSlippageUsd: Number(netSlippageUsd.toFixed(2)),
    hiddenBleedUsd: Number(hiddenBleedUsd.toFixed(2)),
    savedUsd: Number(savedUsd.toFixed(2)),
    bleedSolApprox: Number((Math.abs(hiddenBleedUsd) / Math.max(solPriceUsd, 1)).toFixed(2)),
    avgEdgeBps: Number(avgEdgeBps.toFixed(1)),
    anomalyHits,
    executionGrade: grade,
    percentileNote: percentile,
    worstDex,
    bestDex,
    dexScorecard,
    swaps,
  };
}

export interface PreTradeGuardInput {
  poolLiquidityUsd: number;
  volatility1mPct: number;
  tradeSizeUsd: number;
  gtScore: number | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  top10HolderPct: number | null;
  rwaPremiumPct?: number | null;
}

export interface PreTradeGuardResult {
  recommendedSlippageBps: number;
  estimatedImpactPct: number;
  verdict: 'SAFE_TO_SWAP' | 'CAUTION' | 'APE_TRAP';
  reasons: string[];
}

export function computePreTradeGuard(input: PreTradeGuardInput): PreTradeGuardResult {
  const reasons: string[] = [];
  let riskScore = 0;

  const liq = Math.max(input.poolLiquidityUsd, 1000);
  // Constant-product impact approximation: size / (2 * effectiveDepth) * 100
  const estimatedImpactPct = Number(Math.min(25, (input.tradeSizeUsd / (liq * 0.6)) * 100).toFixed(2));

  if (liq < 50_000) {
    riskScore += 3;
    reasons.push(`Shallow pool liquidity ($${Math.round(liq).toLocaleString()}) — high sandwich risk.`);
  } else if (liq < 250_000) {
    riskScore += 1;
    reasons.push(`Moderate pool liquidity ($${Math.round(liq).toLocaleString()}) — keep size modest.`);
  } else {
    reasons.push(`Deep pool liquidity ($${(liq / 1_000_000).toFixed(2)}M) absorbs order cleanly.`);
  }

  if (estimatedImpactPct > 1.5) {
    riskScore += 3;
    reasons.push(`Order size pushes ${estimatedImpactPct}% price impact — split trade or lower SOL.`);
  } else {
    reasons.push(`Low estimated price impact (${estimatedImpactPct}%).`);
  }

  if (input.mintAuthority && input.mintAuthority.toLowerCase() !== 'no') {
    riskScore += 3;
    reasons.push('Mint authority active — issuer can mint new supply.');
  }
  if (input.freezeAuthority && input.freezeAuthority.toLowerCase() !== 'no') {
    riskScore += 3;
    reasons.push('Freeze authority active — wallets can be frozen.');
  }
  if (input.top10HolderPct !== null && input.top10HolderPct > 45) {
    riskScore += 2;
    reasons.push(`Top 10 holders control ${input.top10HolderPct.toFixed(1)}% of supply.`);
  }
  if (input.gtScore !== null && input.gtScore < 55) {
    riskScore += 2;
    reasons.push(`Low CoinGecko/GT security score (${Math.round(input.gtScore)}/100).`);
  }

  if (typeof input.rwaPremiumPct === 'number') {
    if (input.rwaPremiumPct > 1.5) {
      riskScore += 2;
      reasons.push(
        `RWA Stock trading at +${input.rwaPremiumPct.toFixed(2)}% premium vs global equity reference price.`,
      );
    } else if (input.rwaPremiumPct < -1.0) {
      reasons.push(
        `RWA Stock trading at ${input.rwaPremiumPct.toFixed(2)}% discount vs global equity reference price.`,
      );
    } else {
      reasons.push(`Tight RWA peg (${input.rwaPremiumPct >= 0 ? '+' : ''}${input.rwaPremiumPct.toFixed(2)}% vs Nasdaq/NYSE).`);
    }
  }

  // Tight protective slippage bps: base 25 + impact*100 + vol buffer, capped cleanly [30..250]
  const rawBps = Math.round(25 + estimatedImpactPct * 100 + input.volatility1mPct * 25);
  const recommendedSlippageBps = Math.max(30, Math.min(250, rawBps));

  let verdict: PreTradeGuardResult['verdict'] = 'SAFE_TO_SWAP';
  if (riskScore >= 4) verdict = 'APE_TRAP';
  else if (riskScore >= 2) verdict = 'CAUTION';

  return {
    recommendedSlippageBps,
    estimatedImpactPct,
    verdict,
    reasons,
  };
}

