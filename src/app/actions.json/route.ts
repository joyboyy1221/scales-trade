import { ACTIONS_CORS_HEADERS, ActionsJson } from '@solana/actions';
import { NextResponse } from 'next/server';

export async function GET() {
  const payload: ActionsJson = {
    rules: [
      {
        pathPattern: '/guard',
        apiPath: '/api/actions/guard',
      },
      {
        pathPattern: '/api/actions/guard/*',
        apiPath: '/api/actions/guard/*',
      },
    ],
  };

  return NextResponse.json(payload, {
    headers: ACTIONS_CORS_HEADERS,
  });
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: ACTIONS_CORS_HEADERS });
}

