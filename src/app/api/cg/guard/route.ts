import { NextResponse } from 'next/server';
import { cgFetch, DataSourceMode } from '@/lib/coingecko';
import { computePreTradeGuard, OhlcvCandle } from '@/lib/executionMath';
import { SAMPLE_RWA_STOCKS } from '@/lib/sampleData';
import { ALL_PRESET_TOKENS, isValidSolanaAddress } from '@/lib/solanaTokens';

interface TokenWithPoolsResponse {
  data?: {
    attributes?: {
      name?: string;
      symbol?: string;
      price_usd?: string;
      total_reserve_in_usd?: string;
      volume_usd?: { h24?: string };
    };
    relationships?: {
      top_pools?: { data?: Array<{ id: string }> };
    };
  };
  included?: Array<{
    id: string;
    type: string;
    attributes?: {
      address?: string;
      name?: string;
      reserve_in_usd?: string;
      base_token_price_usd?: string;
      dex_id?: string;
    };
  }>;
}

interface TokenInfoResponse {
  data?: {
    attributes?: {
      gt_score?: number;
      mint_authority?: string | null;
      freeze_authority?: string | null;
      holders?: {
        count?: number;
        distribution_percentage?: { top_10?: string };
      };
    };
  };
}

type RwaMarketsResponse = Array<{
  id?: string;
  tokenized_market_data?: { current_price?: number };
}>;

interface SimpleSolPriceResponse {
  solana?: { usd?: number };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mint = (searchParams.get('mint') || ALL_PRESET_TOKENS[2].mint).trim();
  const tradeSizeUsd = Math.max(10, parseFloat(searchParams.get('usd') || '370'));

  if (!isValidSolanaAddress(mint)) {
    return NextResponse.json({ error: 'Invalid Solana token mint.' }, { status: 400 });
  }

  const preset = ALL_PRESET_TOKENS.find((t) => t.mint === mint);

  const [tokenRes, infoRes, solRes] = await Promise.all([
    cgFetch<TokenWithPoolsResponse>(
      `/onchain/networks/solana/tokens/${mint}?include=top_pools`,
      {
        ttlSeconds: 30,
        allowPublicFallbackPath: `/networks/solana/tokens/${mint}?include=top_pools`,
      },
    ),
    cgFetch<TokenInfoResponse>(`/onchain/networks/solana/tokens/${mint}/info`, {
      ttlSeconds: 60,
      allowPublicFallbackPath: `/networks/solana/tokens/${mint}/info`,
    }),
    cgFetch<SimpleSolPriceResponse>('/simple/price?ids=solana&vs_currencies=usd', {
      ttlSeconds: 120,
    }),
  ]);

  const solPriceUsd =
    solRes.data?.solana?.usd && solRes.data.solana.usd > 0
      ? Number(solRes.data.solana.usd.toFixed(2))
      : 61;

  let sourceMode: DataSourceMode = tokenRes.mode;
  const tokenAttrs = tokenRes.data?.data?.attributes;
  const infoAttrs = infoRes.data?.data?.attributes;
  const topPool = tokenRes.data?.included?.find((item) => item.type === 'pool');
  const poolAddress = topPool?.attributes?.address || null;

  let volatility1mPct = 0.65;
  if (poolAddress) {
    const ohlcvRes = await cgFetch<{ data?: { attributes?: { ohlcv_list?: OhlcvCandle[] } } }>(
      `/onchain/networks/solana/pools/${poolAddress}/ohlcv/minute?limit=10`,
      {
        ttlSeconds: 30,
        allowPublicFallbackPath: `/networks/solana/pools/${poolAddress}/ohlcv/minute?limit=10`,
      },
    );
    const candles = ohlcvRes.data?.data?.attributes?.ohlcv_list || [];
    if (candles.length > 0) {
      const avgRange =
        candles.reduce((acc, c) => acc + ((c[2] - c[3]) / Math.max(c[4], 1e-12)) * 100, 0) /
        candles.length;
      volatility1mPct = Number(avgRange.toFixed(2));
    }
  }

  let onchainPriceUsd = parseFloat(tokenAttrs?.price_usd || '0');
  let poolLiquidityUsd = parseFloat(
    topPool?.attributes?.reserve_in_usd || tokenAttrs?.total_reserve_in_usd || '0',
  );

  // RWA Stock reference comparison (Live CoinGecko RWA Index vs Solana DEX Price)
  let rwaReferenceUsd: number | null = null;
  let rwaPremiumPct: number | null = null;
  if (preset?.kind === 'rwa_stock' && preset.coingeckoRwaId) {
    const rwaRes = await cgFetch<RwaMarketsResponse>(
      `/rwas/markets?vs_currency=usd&ids=${encodeURIComponent(preset.coingeckoRwaId)}`,
      { ttlSeconds: 60 },
    );
    const liveRefPrice = Array.isArray(rwaRes.data)
      ? rwaRes.data[0]?.tokenized_market_data?.current_price
      : undefined;
    if (liveRefPrice && liveRefPrice > 0) {
      rwaReferenceUsd = liveRefPrice;
    } else {
      const sampleStock = SAMPLE_RWA_STOCKS.find((s) => s.baseAddress === mint);
      if (sampleStock) {
        rwaReferenceUsd = sampleStock.referencePriceUsd ?? null;
        if (onchainPriceUsd <= 0) {
          onchainPriceUsd = sampleStock.priceUsd;
          sourceMode = 'snapshot-demo';
        }
        if (poolLiquidityUsd <= 0) {
          poolLiquidityUsd = sampleStock.liquidityUsd;
          sourceMode = 'snapshot-demo';
        }
      }
    }
    if (rwaReferenceUsd && onchainPriceUsd > 0) {
      rwaPremiumPct = Number((((onchainPriceUsd - rwaReferenceUsd) / rwaReferenceUsd) * 100).toFixed(2));
    }
  }

  if (poolLiquidityUsd <= 0) {
    poolLiquidityUsd = preset?.kind === 'rwa_stock' ? 2_800_000 : 1_850_000;
    sourceMode = 'snapshot-demo';
  }

  const gtScore = infoAttrs?.gt_score ?? (preset ? 86 : 68);
  const mintAuthority = infoAttrs?.mint_authority ?? 'no';
  const freezeAuthority = infoAttrs?.freeze_authority ?? 'no';
  const top10HolderPct = infoAttrs?.holders?.distribution_percentage?.top_10
    ? parseFloat(infoAttrs.holders.distribution_percentage.top_10)
    : 28.4;

  const guard = computePreTradeGuard({
    poolLiquidityUsd,
    volatility1mPct,
    tradeSizeUsd,
    gtScore,
    mintAuthority,
    freezeAuthority,
    top10HolderPct,
    rwaPremiumPct,
  });

  return NextResponse.json({
    sourceMode,
    solPriceUsd,
    token: {
      mint,
      symbol: tokenAttrs?.symbol || preset?.symbol || mint.slice(0, 5),
      name: tokenAttrs?.name || preset?.name || 'Solana Token',
      kind: preset?.kind || 'crypto',
      issuer: preset?.issuer,
      priceUsd: onchainPriceUsd,
      poolAddress,
      poolDex: topPool?.attributes?.dex_id || 'raydium',
      poolLiquidityUsd,
      volatility1mPct,
      gtScore: Math.round(gtScore),
      mintAuthority,
      freezeAuthority,
      top10HolderPct,
      holdersCount: infoAttrs?.holders?.count ?? null,
      rwaReferenceUsd,
      rwaPremiumPct,
    },
    guard,
  });
}

