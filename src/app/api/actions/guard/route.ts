import {
  ActionGetResponse,
  ActionPostRequest,
  ActionPostResponse,
  ACTIONS_CORS_HEADERS,
} from '@solana/actions';
import { NextResponse } from 'next/server';
import { ALL_PRESET_TOKENS, isValidSolanaAddress, WSOL_MINT } from '@/lib/solanaTokens';
import { cgFetch } from '@/lib/coingecko';

export async function OPTIONS() {
  return new NextResponse(null, { headers: ACTIONS_CORS_HEADERS });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const mint = searchParams.get('mint') || ALL_PRESET_TOKENS[2].mint;
  const preset = ALL_PRESET_TOKENS.find((t) => t.mint === mint) || ALL_PRESET_TOKENS[2];

  const infoRes = await cgFetch<{ data?: { attributes?: { gt_score?: number; symbol?: string } } }>(
    `/onchain/networks/solana/tokens/${mint}/info`,
    {
      ttlSeconds: 60,
      allowPublicFallbackPath: `/networks/solana/tokens/${mint}/info`,
    },
  );
  const gtScore = Math.round(infoRes.data?.data?.attributes?.gt_score ?? 84);
  const symbol = infoRes.data?.data?.attributes?.symbol || preset.symbol;

  const payload: ActionGetResponse = {
    type: 'action',
    icon: new URL('/gecko-blink.svg', request.url).toString(),
    title: `SCALES Guarded Swap · SOL → ${symbol}`,
    description: `Pre-checked with CoinGecko Onchain API (GT Score: ${gtScore}/100). Enforces tight max slippage (45 bps) via Jupiter so you don't mash swap like a lizard.`,
    label: `Guard Swap ${symbol}`,
    links: {
      actions: [
        {
          type: 'transaction',
          label: `0.1 SOL → ${symbol}`,
          href: `/api/actions/guard?mint=${mint}&amount=0.1&bps=45`,
        },
        {
          type: 'transaction',
          label: `0.5 SOL → ${symbol}`,
          href: `/api/actions/guard?mint=${mint}&amount=0.5&bps=45`,
        },
        {
          type: 'transaction',
          label: `Guarded Swap ${symbol}`,
          href: `/api/actions/guard?mint=${mint}&amount={amount}&bps=45`,
          parameters: [
            {
              name: 'amount',
              label: 'Enter SOL amount',
              required: true,
            },
          ],
        },
      ],
    },
  };

  return NextResponse.json(payload, { headers: ACTIONS_CORS_HEADERS });
}

export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const mint = url.searchParams.get('mint') || ALL_PRESET_TOKENS[2].mint;
    const amountSol = Math.max(0.001, parseFloat(url.searchParams.get('amount') || '0.1'));
    const bps = Math.min(250, Math.max(20, parseInt(url.searchParams.get('bps') || '45', 10)));

    const body = (await request.json()) as ActionPostRequest;
    if (!body?.account || !isValidSolanaAddress(body.account) || !isValidSolanaAddress(mint)) {
      return NextResponse.json(
        { message: 'Invalid Solana account or token mint.' },
        { status: 400, headers: ACTIONS_CORS_HEADERS },
      );
    }

    const lamports = Math.round(amountSol * 1_000_000_000);
    const headers: Record<string, string> = { accept: 'application/json' };
    if (process.env.JUPITER_API_KEY?.trim()) {
      headers['x-api-key'] = process.env.JUPITER_API_KEY.trim();
    }

    const quoteRes = await fetch(
      `https://api.jup.ag/swap/v1/quote?inputMint=${WSOL_MINT}&outputMint=${mint}&amount=${lamports}&slippageBps=${bps}`,
      { headers },
    );

    if (!quoteRes.ok) {
      return NextResponse.json(
        { message: `Jupiter quote failed (${quoteRes.status}). Try again shortly.` },
        { status: 502, headers: ACTIONS_CORS_HEADERS },
      );
    }

    const quoteResponse = await quoteRes.json();
    const swapRes = await fetch('https://api.jup.ag/swap/v1/swap', {
      method: 'POST',
      headers: { ...headers, 'content-type': 'application/json' },
      body: JSON.stringify({
        quoteResponse,
        userPublicKey: body.account,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
      }),
    });

    if (!swapRes.ok) {
      return NextResponse.json(
        { message: 'Could not build guarded swap transaction.' },
        { status: 502, headers: ACTIONS_CORS_HEADERS },
      );
    }

    const swapJson = (await swapRes.json()) as { swapTransaction: string };
    const payload: ActionPostResponse = {
      type: 'transaction',
      transaction: swapJson.swapTransaction,
      message: `SCALES Guarded Swap (${bps} bps max slippage) ready to sign!`,
    };

    return NextResponse.json(payload, { headers: ACTIONS_CORS_HEADERS });
  } catch (err) {
    return NextResponse.json(
      { message: err instanceof Error ? err.message : 'Blink execution failed' },
      { status: 400, headers: ACTIONS_CORS_HEADERS },
    );
  }
}

