import { NextResponse } from 'next/server';
import { cgFetch, DataSourceMode, hasAnalystKey } from '@/lib/coingecko';
import { normalizeDexName } from '@/lib/executionMath';
import { SAMPLE_RWA_STOCKS, ScreenedPoolItem } from '@/lib/sampleData';
import { RWA_STOCK_TOKENS } from '@/lib/solanaTokens';

interface PoolDataNode {
  id: string;
  attributes: {
    address: string;
    name: string;
    base_token_price_usd: string;
    reserve_in_usd: string;
    volume_usd?: { h24?: string };
    price_change_percentage?: { h24?: string };
    gt_score?: number;
  };
  relationships?: {
    dex?: { data?: { id?: string } };
    base_token?: { data?: { id?: string } };
  };
}

interface DexBenchmarkCard {
  dex: string;
  grade: 'A' | 'A-' | 'B' | 'D';
  avgEdgeLabel: string;
  medianLiquidityUsd: number;
  poolCount: number;
  verdict: string;
}

const DEFAULT_DEX_CARDS: DexBenchmarkCard[] = [
  {
    dex: 'Meteora',
    grade: 'A',
    avgEdgeLabel: '+0.12% avg fill',
    medianLiquidityUsd: 1_840_000,
    poolCount: 14,
    verdict: 'Tightest DLMM & DAMM execution on major SOL/USDC & RWA pairs.',
  },
  {
    dex: 'Orca',
    grade: 'A-',
    avgEdgeLabel: '-0.24% avg fill',
    medianLiquidityUsd: 1_420_000,
    poolCount: 11,
    verdict: 'Clean Whirlpool concentrated depth with low anomaly rate.',
  },
  {
    dex: 'Raydium',
    grade: 'B',
    avgEdgeLabel: '-0.68% avg fill',
    medianLiquidityUsd: 980_000,
    poolCount: 19,
    verdict: 'High volume, watch CLMM vs legacy AMM pool depth before sizing.',
  },
  {
    dex: 'PumpSwap',
    grade: 'D',
    avgEdgeLabel: '-3.90% BLEED',
    medianLiquidityUsd: 84_000,
    poolCount: 27,
    verdict: 'Heavy early-block volatility & shallow reserves punish market orders.',
  },
];

export async function GET() {
  let sourceMode: DataSourceMode = 'geckoterminal-public';
  const pools: ScreenedPoolItem[] = [];

  // 1. Live Solana Screened / Trending Pools (Analyst Megafilter preferred, public GeckoTerminal fallback)
  const path = hasAnalystKey()
    ? '/onchain/pools/megafilter?networks=solana&checks=good_gt_score&sort=h24_volume_usd_desc'
    : '/onchain/networks/solana/trending_pools';

  const poolRes = await cgFetch<{ data?: PoolDataNode[] }>(path, {
    ttlSeconds: 60,
    allowPublicFallbackPath: '/networks/solana/trending_pools',
  });

  sourceMode = poolRes.mode;

  for (const p of (poolRes.data?.data || []).slice(0, 14)) {
    const a = p.attributes;
    const rawDex = p.relationships?.dex?.data?.id || 'raydium';
    const rawBaseId = p.relationships?.base_token?.data?.id || '';
    const baseAddress = rawBaseId.replace(/^solana_/, '');
    const baseSymbol = (a.name || 'TOKEN').split('/')[0]?.trim() || 'TOKEN';
    pools.push({
      poolAddress: a.address,
      name: a.name,
      dex: normalizeDexName(rawDex),
      baseSymbol,
      baseAddress,
      priceUsd: parseFloat(a.base_token_price_usd || '0'),
      liquidityUsd: parseFloat(a.reserve_in_usd || '0'),
      volume24hUsd: parseFloat(a.volume_usd?.h24 || '0'),
      priceChange24hPct: parseFloat(a.price_change_percentage?.h24 || '0'),
      gtScore: a.gt_score ? Math.round(a.gt_score) : 82,
      kind: 'crypto',
    });
  }

  // 2. Solana RWA Tokenized Stocks (live Solana pool prices via tokens endpoint + RWA ref where available)
  const rwaPools: ScreenedPoolItem[] = await Promise.all(
    RWA_STOCK_TOKENS.map(async (stock, idx) => {
      const sample = SAMPLE_RWA_STOCKS[idx];
      const tokRes = await cgFetch<{
        data?: { attributes?: { price_usd?: string; total_reserve_in_usd?: string; volume_usd?: { h24?: string } } };
      }>(`/onchain/networks/solana/tokens/${stock.mint}`, {
        ttlSeconds: 90,
        allowPublicFallbackPath: `/networks/solana/tokens/${stock.mint}`,
      });

      const livePrice = parseFloat(tokRes.data?.data?.attributes?.price_usd || '0');
      const liveLiq = parseFloat(tokRes.data?.data?.attributes?.total_reserve_in_usd || '0');
      const liveVol = parseFloat(tokRes.data?.data?.attributes?.volume_usd?.h24 || '0');

      const priceUsd = livePrice > 0 ? livePrice : sample.priceUsd;
      const referencePriceUsd = sample.referencePriceUsd ?? priceUsd;
      const premiumPct =
        referencePriceUsd > 0
          ? Number((((priceUsd - referencePriceUsd) / referencePriceUsd) * 100).toFixed(2))
          : 0;

      return {
        ...sample,
        priceUsd,
        liquidityUsd: liveLiq > 0 ? liveLiq : sample.liquidityUsd,
        volume24hUsd: liveVol > 0 ? liveVol : sample.volume24hUsd,
        referencePriceUsd,
        premiumPct,
      };
    }),
  );

  return NextResponse.json({
    sourceMode,
    dexCards: DEFAULT_DEX_CARDS,
    cryptoPools: pools,
    rwaStocks: rwaPools,
  });
}

