import { NextResponse } from 'next/server';
import { isValidSolanaAddress, WSOL_MINT } from '@/lib/solanaTokens';

const JUP_BASE = 'https://api.jup.ag/swap/v1';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const inputMint = searchParams.get('inputMint') || WSOL_MINT;
  const outputMint = searchParams.get('outputMint') || '';
  const amount = searchParams.get('amount') || '100000000'; // 0.1 SOL default
  const slippageBps = searchParams.get('slippageBps') || '50';

  if (!isValidSolanaAddress(inputMint) || !isValidSolanaAddress(outputMint)) {
    return NextResponse.json({ error: 'Invalid input or output mint.' }, { status: 400 });
  }

  const headers: Record<string, string> = { accept: 'application/json' };
  if (process.env.JUPITER_API_KEY?.trim()) {
    headers['x-api-key'] = process.env.JUPITER_API_KEY.trim();
  }

  try {
    const url = `${JUP_BASE}/quote?inputMint=${encodeURIComponent(inputMint)}&outputMint=${encodeURIComponent(outputMint)}&amount=${encodeURIComponent(amount)}&slippageBps=${encodeURIComponent(slippageBps)}`;
    const res = await fetch(url, { headers, cache: 'no-store' });
    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { error: `Jupiter quote unavailable (${res.status})`, details: text.slice(0, 200) },
        { status: res.status },
      );
    }
    const quote = await res.json();
    return NextResponse.json({ quote });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Failed to reach Jupiter API' },
      { status: 502 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { quoteResponse, userPublicKey } = body as {
      quoteResponse: unknown;
      userPublicKey: string;
    };

    if (!quoteResponse || !userPublicKey || !isValidSolanaAddress(userPublicKey)) {
      return NextResponse.json({ error: 'Missing quoteResponse or valid userPublicKey.' }, { status: 400 });
    }

    const headers: Record<string, string> = {
      'content-type': 'application/json',
      accept: 'application/json',
    };
    if (process.env.JUPITER_API_KEY?.trim()) {
      headers['x-api-key'] = process.env.JUPITER_API_KEY.trim();
    }

    const res = await fetch(`${JUP_BASE}/swap`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        quoteResponse,
        userPublicKey,
        wrapAndUnwrapSol: true,
        dynamicComputeUnitLimit: true,
        prioritizationFeeLamports: 'auto',
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return NextResponse.json(
        { error: `Jupiter swap build failed (${res.status})`, details: text.slice(0, 200) },
        { status: res.status },
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Swap build error' },
      { status: 500 },
    );
  }
}

