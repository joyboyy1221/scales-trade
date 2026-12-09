import { NextResponse } from 'next/server';
import { cgFetch, DataSourceMode, hasAnalystKey } from '@/lib/coingecko';
import {
  analyzeSwapAgainstCandles,
  buildWalletAuditSummary,
  OhlcvCandle,
  RawWalletTrade,
} from '@/lib/executionMath';
import { getSampleAudit } from '@/lib/sampleData';
import {
  ALL_PRESET_TOKENS,
  isValidSolanaAddress,
  RWA_STOCK_TOKENS,
  SAMPLE_WALLETS,
} from '@/lib/solanaTokens';

interface CgTradeItem {
  id: string;
  attributes: {
    pool_address: string;
    pool_dex: string;
    block_number: number;
    block_timestamp: string;
    tx_hash: string;
    kind: 'buy' | 'sell';
    from_token_address: string;
    to_token_address: string;
    from_token_amount: string;
    to_token_amount: string;
    price_from_in_usd: string;
    price_to_in_usd: string;
    volume_in_usd: string;
    is_anomalous: boolean;
  };
}

interface CgOhlcvResponse {
  data?: { attributes?: { ohlcv_list?: OhlcvCandle[] } };
  meta?: { base?: { address?: string; symbol?: string }; quote?: { address?: string; symbol?: string } };
}

interface CgPnlResponse {
  data?: {
    attributes?: {
      total_realized_pnl_usd?: string;
      total_unrealized_pnl_usd?: string;
      token_stats?: Array<{ address: string; symbol: string }>;
    };
  };
}

interface CgTokenInfoResponse {
  data?: {
    attributes?: {
      symbol?: string;
      address?: string;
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

const rwaMints = new Set(RWA_STOCK_TOKENS.map((t) => t.mint.toLowerCase()));

function cleanSymbol(sym?: string | null): string | undefined {
  const s = (sym || '').trim();
  if (!s || s.toUpperCase() === 'N/A' || s.toUpperCase() === 'UNKNOWN') return undefined;
  return s;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const address = (searchParams.get('address') || SAMPLE_WALLETS[0].address).trim();

  if (!isValidSolanaAddress(address)) {
    return NextResponse.json({ error: 'Invalid Solana wallet address.' }, { status: 400 });
  }

  let sourceMode: DataSourceMode = 'snapshot-demo';

  if (hasAnalystKey()) {
    const [tradesRes, pnlRes] = await Promise.all([
      cgFetch<{ data?: CgTradeItem[] }>(
        `/onchain/networks/solana/wallets/${address}/trades`,
        { ttlSeconds: 30 },
      ),
      cgFetch<CgPnlResponse>(`/onchain/wallets/${address}/pnl?networks=solana`, {
        ttlSeconds: 45,
      }),
    ]);

    const rawList = tradesRes.data?.data?.slice(0, 10) || [];
    if (rawList.length > 0) {
      sourceMode = 'coingecko-analyst';

      const symbolMap = new Map<string, string>();
      for (const tok of ALL_PRESET_TOKENS) {
        symbolMap.set(tok.mint.toLowerCase(), tok.symbol);
      }
      for (const ts of pnlRes.data?.data?.attributes?.token_stats || []) {
        const cleaned = cleanSymbol(ts.symbol);
        if (ts.address && cleaned) symbolMap.set(ts.address.toLowerCase(), cleaned);
      }

      // Fetch 1-minute candles per unique trade pool/time window (max 8 concurrent)
      const candlePayloads = await Promise.all(
        rawList.slice(0, 8).map(async (item) => {
          const a = item.attributes;
          const unixSec = Math.floor(new Date(a.block_timestamp).getTime() / 1000);
          const ohlcvRes = await cgFetch<CgOhlcvResponse>(
            `/onchain/networks/solana/pools/${a.pool_address}/ohlcv/minute?before_timestamp=${unixSec + 300}&limit=25`,
            {
              ttlSeconds: 300,
              allowPublicFallbackPath: `/networks/solana/pools/${a.pool_address}/ohlcv/minute?before_timestamp=${unixSec + 300}&limit=25`,
            },
          );
          return { item, ohlcv: ohlcvRes.data };
        }),
      );

      const analyzed = candlePayloads.map(({ item, ohlcv }) => {
        const a = item.attributes;
        const candles = ohlcv?.data?.attributes?.ohlcv_list || [];
        const baseAddr = ohlcv?.meta?.base?.address || null;
        const baseSym = ohlcv?.meta?.base?.symbol;
        const quoteSym = ohlcv?.meta?.quote?.symbol;

        const fromLower = a.from_token_address.toLowerCase();
        const toLower = a.to_token_address.toLowerCase();
        const baseLower = (baseAddr || '').toLowerCase();

        const fromSym =
          symbolMap.get(fromLower) ||
          (fromLower === baseLower ? cleanSymbol(baseSym) : cleanSymbol(quoteSym)) ||
          a.from_token_address.slice(0, 4);
        const toSym =
          symbolMap.get(toLower) ||
          (toLower === baseLower ? cleanSymbol(baseSym) : cleanSymbol(quoteSym)) ||
          a.to_token_address.slice(0, 4);

        const raw: RawWalletTrade = {
          id: item.id,
          poolAddress: a.pool_address,
          poolDex: a.pool_dex,
          blockNumber: a.block_number,
          blockTimestamp: a.block_timestamp,
          txHash: a.tx_hash,
          kind: a.kind,
          fromTokenAddress: a.from_token_address,
          toTokenAddress: a.to_token_address,
          fromTokenSymbol: fromSym,
          toTokenSymbol: toSym,
          fromTokenAmount: parseFloat(a.from_token_amount || '0'),
          toTokenAmount: parseFloat(a.to_token_amount || '0'),
          priceFromUsd: parseFloat(a.price_from_in_usd || '0'),
          priceToUsd: parseFloat(a.price_to_in_usd || '0'),
          volumeUsd: parseFloat(a.volume_in_usd || '0'),
          isAnomalous: Boolean(a.is_anomalous),
          isRwaStock: rwaMints.has(fromLower) || rwaMints.has(toLower),
        };

        return analyzeSwapAgainstCandles(raw, candles, baseAddr);
      });

      const primaryTokenMint =
        analyzed[0]?.kind === 'buy'
          ? analyzed[0].toTokenAddress
          : analyzed[0]?.fromTokenAddress || 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263';

      const infoRes = await cgFetch<CgTokenInfoResponse>(
        `/onchain/networks/solana/tokens/${primaryTokenMint}/info`,
        {
          ttlSeconds: 120,
          allowPublicFallbackPath: `/networks/solana/tokens/${primaryTokenMint}/info`,
        },
      );

      const infoAttrs = infoRes.data?.data?.attributes;
      const summary = buildWalletAuditSummary(address, analyzed);

      return NextResponse.json({
        sourceMode,
        summary,
        realizedPnlUsd: parseFloat(pnlRes.data?.data?.attributes?.total_realized_pnl_usd || '0'),
        unrealizedPnlUsd: parseFloat(pnlRes.data?.data?.attributes?.total_unrealized_pnl_usd || '0'),
        topTokenSafety: {
          symbol: cleanSymbol(infoAttrs?.symbol) || analyzed[0]?.toTokenSymbol || 'TOKEN',
          mint: primaryTokenMint,
          gtScore: Math.round(infoAttrs?.gt_score ?? 75),
          mintAuthority: infoAttrs?.mint_authority || 'no',
          freezeAuthority: infoAttrs?.freeze_authority || 'no',
          top10Pct: parseFloat(infoAttrs?.holders?.distribution_percentage?.top_10 || '28.5'),
          holdersCount: infoAttrs?.holders?.count ?? 0,
        },
      });
    }

    // Live Analyst API key IS configured, and this wallet simply has 0 recent indexed DEX swaps:
    // return honest zero-swap telemetry instead of fake BONK/PENGU demo data.
    let mainnetTxCount: number | null = null;
    try {
      const rpcUrl = process.env.NEXT_PUBLIC_SOLANA_RPC || 'https://api.mainnet-beta.solana.com';
      const rpcRes = await fetch(rpcUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'getSignaturesForAddress',
          params: [address, { limit: 5 }],
        }),
        signal: AbortSignal.timeout(3000),
      });
      if (rpcRes.ok) {
        const rpcJson = (await rpcRes.json()) as { result?: unknown[] };
        if (Array.isArray(rpcJson.result)) {
          mainnetTxCount = rpcJson.result.length;
        }
      }
    } catch {
      mainnetTxCount = null;
    }

    const emptyReason = mainnetTxCount === 0 ? 'EMPTY_WALLET' : 'NO_RECENT_DEX_SWAPS';
    const realPnl = parseFloat(pnlRes.data?.data?.attributes?.total_realized_pnl_usd || '0');
    const unrealizedPnl = parseFloat(pnlRes.data?.data?.attributes?.total_unrealized_pnl_usd || '0');

    return NextResponse.json({
      sourceMode: tradesRes.mode === 'snapshot-demo' ? 'coingecko-analyst' : tradesRes.mode,
      emptyReason,
      mainnetTxCount,
      summary: {
        walletAddress: address,
        swapsAnalyzed: 0,
        totalVolumeUsd: 0,
        netSlippageUsd: 0,
        hiddenBleedUsd: 0,
        savedUsd: 0,
        bleedSolApprox: 0,
        avgEdgeBps: 0,
        anomalyHits: 0,
        executionGrade: 'A',
        percentileNote:
          emptyReason === 'EMPTY_WALLET'
            ? '0 transactions detected on Solana Mainnet for this address'
            : '0 recent DEX swaps indexed by CoinGecko for this wallet',
        worstDex: 'None',
        bestDex: 'None',
        dexScorecard: [],
        swaps: [],
      },
      realizedPnlUsd: realPnl,
      unrealizedPnlUsd: unrealizedPnl,
      topTokenSafety: null,
    });
  }

  // Fallback: Snapshot + live public GeckoTerminal token safety enrichment
  const fallback = getSampleAudit(address);
  const publicSafety = await cgFetch<CgTokenInfoResponse>(
    `/onchain/networks/solana/tokens/${fallback.topTokenSafety.mint}/info`,
    {
      ttlSeconds: 120,
      base: 'public-gt',
      allowPublicFallbackPath: `/networks/solana/tokens/${fallback.topTokenSafety.mint}/info`,
    },
  );
  if (publicSafety.data?.data?.attributes) {
    const attrs = publicSafety.data.data.attributes;
    fallback.topTokenSafety = {
      ...fallback.topTokenSafety,
      gtScore: Math.round(attrs.gt_score ?? fallback.topTokenSafety.gtScore),
      mintAuthority: attrs.mint_authority || fallback.topTokenSafety.mintAuthority,
      freezeAuthority: attrs.freeze_authority || fallback.topTokenSafety.freezeAuthority,
      top10Pct: parseFloat(
        attrs.holders?.distribution_percentage?.top_10 || String(fallback.topTokenSafety.top10Pct),
      ),
      holdersCount: attrs.holders?.count ?? fallback.topTokenSafety.holdersCount,
    };
  }

  return NextResponse.json({
    sourceMode,
    ...fallback,
  });
}

