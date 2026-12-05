import {
  AnalyzedSwap,
  OhlcvCandle,
  RawWalletTrade,
  analyzeSwapAgainstCandles,
  buildWalletAuditSummary,
  WalletAuditSummary,
} from './executionMath';
import { RWA_STOCK_TOKENS, SAMPLE_WALLETS } from './solanaTokens';

function makeCandles(basePrice: number, startSec: number, spikeIdx: number, spikeDir: 1 | -1): OhlcvCandle[] {
  const candles: OhlcvCandle[] = [];
  let p = basePrice;
  for (let i = 0; i < 20; i++) {
    const ts = startSec + i * 60;
    const wave = Math.sin(i * 0.65) * 0.008 * basePrice;
    const open = p;
    const close = Math.max(basePrice * 0.85, p + wave);
    let high = Math.max(open, close) * 1.006;
    let low = Math.min(open, close) * 0.994;
    if (i === spikeIdx) {
      if (spikeDir === 1) {
        high = close * 1.052;
      } else {
        low = close * 0.952;
      }
    }
    const vol = 12_000 + i * 1_900;
    candles.push([ts, open, high, low, close, vol]);
    p = close;
  }
  return candles;
}

export function getSampleAudit(address: string): {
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
  };
} {
  const nowSec = Math.floor(Date.now() / 1000) - 7200;
  const isDegen = address === SAMPLE_WALLETS[1]?.address;
  const isRwa = address === SAMPLE_WALLETS[2]?.address;

  const rawTrades: { trade: RawWalletTrade; candles: OhlcvCandle[]; baseAddr: string }[] = [
    {
      baseAddr: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      candles: makeCandles(0.0000241, nowSec - 1200, 12, 1),
      trade: {
        id: 'sample_1',
        poolAddress: '6oFWm7KPLfxnwMb3z5xwBoRgixCa6xjnB7YaB1pPB263',
        poolDex: 'pumpswap',
        blockNumber: 312450112,
        blockTimestamp: new Date((nowSec - 1200 + 12 * 60 + 22) * 1000).toISOString(),
        txHash: '5U2h8UzY9Q7pumpswapSampleTx11111111111111111111',
        kind: 'buy',
        fromTokenAddress: 'So11111111111111111111111111111111111111112',
        toTokenAddress: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
        fromTokenSymbol: 'SOL',
        toTokenSymbol: 'BONK',
        fromTokenAmount: 7.2,
        toTokenAmount: 42_180_000,
        priceFromUsd: 148.0,
        priceToUsd: 0.00002538, // +4.6% above mid
        volumeUsd: 1065.6,
        isAnomalous: true,
      },
    },
    {
      baseAddr: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
      candles: makeCandles(0.842, nowSec - 3600, 12, -1),
      trade: {
        id: 'sample_2',
        poolAddress: '2QdhepnKRTLjjSqPL1PtKNwqrUkoLee5Gqs8bvZhRdMv',
        poolDex: 'meteora',
        blockNumber: 312442810,
        blockTimestamp: new Date((nowSec - 3600 + 12 * 60 + 15) * 1000).toISOString(),
        txHash: '3Km9pUzY9Q7meteoraSampleTx222222222222222222222',
        kind: 'buy',
        fromTokenAddress: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        toTokenAddress: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
        fromTokenSymbol: 'USDC',
        toTokenSymbol: 'JUP',
        fromTokenAmount: 1850,
        toTokenAmount: 2210,
        priceFromUsd: 1.0,
        priceToUsd: 0.8365, // beat mid
        volumeUsd: 1850.0,
        isAnomalous: false,
      },
    },
    {
      baseAddr: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
      candles: makeCandles(142.4, nowSec - 5400, 12, 1),
      trade: {
        id: 'sample_3',
        poolAddress: '7NvdaxPoolSolanaRwa1111111111111111111111111',
        poolDex: 'raydium-clmm',
        blockNumber: 312438011,
        blockTimestamp: new Date((nowSec - 5400 + 12 * 60 + 40) * 1000).toISOString(),
        txHash: '9Rz4xStockSampleTx33333333333333333333333333333',
        kind: 'buy',
        fromTokenAddress: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
        toTokenAddress: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
        fromTokenSymbol: 'USDC',
        toTokenSymbol: 'NVDAx',
        fromTokenAmount: isRwa ? 3200 : 1200,
        toTokenAmount: isRwa ? 22.15 : 8.31,
        priceFromUsd: 1.0,
        priceToUsd: 144.4,
        volumeUsd: isRwa ? 3200 : 1200,
        isAnomalous: false,
        isRwaStock: true,
      },
    },
    {
      baseAddr: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
      candles: makeCandles(2.14, nowSec - 7000, 12, -1),
      trade: {
        id: 'sample_4',
        poolAddress: 'EP2ib6dYdEeqD8MfE2ezHCxX3kP3K2eLKbdJH5QaWMQy',
        poolDex: 'orca',
        blockNumber: 312430500,
        blockTimestamp: new Date((nowSec - 7000 + 12 * 60 + 5) * 1000).toISOString(),
        txHash: '8OrcaSellSampleTx444444444444444444444444444444',
        kind: 'sell',
        fromTokenAddress: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
        toTokenAddress: 'So11111111111111111111111111111111111111112',
        fromTokenSymbol: 'WIF',
        toTokenSymbol: 'SOL',
        fromTokenAmount: 420,
        toTokenAmount: 6.08,
        priceFromUsd: 2.138,
        priceToUsd: 148.0,
        volumeUsd: 899.84,
        isAnomalous: false,
      },
    },
    {
      baseAddr: '2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv',
      candles: makeCandles(0.0312, nowSec - 9200, 12, 1),
      trade: {
        id: 'sample_5',
        poolAddress: '9PenguPumpSwapPool55555555555555555555555555',
        poolDex: 'pumpswap',
        blockNumber: 312422110,
        blockTimestamp: new Date((nowSec - 9200 + 12 * 60 + 49) * 1000).toISOString(),
        txHash: '4PumpBleedSampleTx55555555555555555555555555555',
        kind: 'buy',
        fromTokenAddress: 'So11111111111111111111111111111111111111112',
        toTokenAddress: '2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv',
        fromTokenSymbol: 'SOL',
        toTokenSymbol: 'PENGU',
        fromTokenAmount: isDegen ? 18.0 : 9.5,
        toTokenAmount: isDegen ? 81200 : 42850,
        priceFromUsd: 148.0,
        priceToUsd: isDegen ? 0.0338 : 0.0329,
        volumeUsd: isDegen ? 2664.0 : 1406.0,
        isAnomalous: isDegen,
      },
    },
  ];

  const analyzed: AnalyzedSwap[] = rawTrades.map((item) =>
    analyzeSwapAgainstCandles(item.trade, item.candles, item.baseAddr),
  );

  return {
    summary: buildWalletAuditSummary(address, analyzed),
    realizedPnlUsd: isDegen ? -642.15 : isRwa ? 3120.8 : 1840.2,
    unrealizedPnlUsd: isDegen ? -194.0 : 412.6,
    topTokenSafety: {
      symbol: 'BONK',
      mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
      gtScore: 84,
      mintAuthority: 'no',
      freezeAuthority: 'no',
      top10Pct: 32.9,
      holdersCount: 742190,
    },
  };
}

export interface ScreenedPoolItem {
  poolAddress: string;
  name: string;
  dex: string;
  baseSymbol: string;
  baseAddress: string;
  priceUsd: number;
  liquidityUsd: number;
  volume24hUsd: number;
  priceChange24hPct: number;
  gtScore: number | null;
  kind: 'crypto' | 'rwa_stock';
  referencePriceUsd?: number | null;
  premiumPct?: number | null;
  issuer?: string;
}

export const SAMPLE_RWA_STOCKS: ScreenedPoolItem[] = [
  {
    poolAddress: '7NvdaxSolanaPool1111111111111111111111111111',
    name: 'NVDAx / USDC',
    dex: 'Raydium CLMM',
    baseSymbol: RWA_STOCK_TOKENS[0].symbol,
    baseAddress: RWA_STOCK_TOKENS[0].mint,
    priceUsd: 144.95,
    referencePriceUsd: 142.4,
    premiumPct: 1.79,
    liquidityUsd: 4_850_000,
    volume24hUsd: 2_310_000,
    priceChange24hPct: 2.41,
    gtScore: 91,
    kind: 'rwa_stock',
    issuer: 'Backed (xStocks)',
  },
  {
    poolAddress: '8TslaxSolanaPool2222222222222222222222222222',
    name: 'TSLAx / USDC',
    dex: 'Meteora',
    baseSymbol: RWA_STOCK_TOKENS[1].symbol,
    baseAddress: RWA_STOCK_TOKENS[1].mint,
    priceUsd: 352.4,
    referencePriceUsd: 351.8,
    premiumPct: 0.17,
    liquidityUsd: 3_420_000,
    volume24hUsd: 1_940_000,
    priceChange24hPct: -1.12,
    gtScore: 89,
    kind: 'rwa_stock',
    issuer: 'Backed (xStocks)',
  },
  {
    poolAddress: '9AaplxSolanaPool3333333333333333333333333333',
    name: 'AAPLx / USDC',
    dex: 'Orca',
    baseSymbol: RWA_STOCK_TOKENS[2].symbol,
    baseAddress: RWA_STOCK_TOKENS[2].mint,
    priceUsd: 229.1,
    referencePriceUsd: 229.45,
    premiumPct: -0.15,
    liquidityUsd: 2_780_000,
    volume24hUsd: 980_000,
    priceChange24hPct: 0.64,
    gtScore: 90,
    kind: 'rwa_stock',
    issuer: 'Backed (xStocks)',
  },
  {
    poolAddress: '4SpyxSolanaPool44444444444444444444444444444',
    name: 'SPYx / USDC',
    dex: 'Meteora',
    baseSymbol: RWA_STOCK_TOKENS[3].symbol,
    baseAddress: RWA_STOCK_TOKENS[3].mint,
    priceUsd: 604.9,
    referencePriceUsd: 603.1,
    premiumPct: 0.3,
    liquidityUsd: 6_120_000,
    volume24hUsd: 3_150_000,
    priceChange24hPct: 0.45,
    gtScore: 94,
    kind: 'rwa_stock',
    issuer: 'Backed (xStocks)',
  },
  {
    poolAddress: '5CoinxSolanaPool5555555555555555555555555555',
    name: 'COINx / USDC',
    dex: 'Raydium',
    baseSymbol: RWA_STOCK_TOKENS[4].symbol,
    baseAddress: RWA_STOCK_TOKENS[4].mint,
    priceUsd: 308.2,
    referencePriceUsd: 299.8,
    premiumPct: 2.8,
    liquidityUsd: 1_190_000,
    volume24hUsd: 740_000,
    priceChange24hPct: 4.18,
    gtScore: 84,
    kind: 'rwa_stock',
    issuer: 'Backed (xStocks)',
  },
];
