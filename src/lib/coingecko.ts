const PRO_BASE = 'https://pro-api.coingecko.com/api/v3';
const GT_PUBLIC_BASE = 'https://api.geckoterminal.com/api/v2';
const CG_PUBLIC_BASE = 'https://api.coingecko.com/api/v3';

export type DataSourceMode = 'coingecko-analyst' | 'geckoterminal-public' | 'snapshot-demo';

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const memCache = new Map<string, CacheEntry<unknown>>();

export function hasAnalystKey(): boolean {
  const plan = process.env.COINGECKO_API_PLAN?.trim().toLowerCase();
  if (plan === 'demo') return false;
  return Boolean(process.env.COINGECKO_API_KEY && process.env.COINGECKO_API_KEY.trim().length > 8);
}

export function getDemoKey(): string | undefined {
  const explicitDemo = process.env.COINGECKO_DEMO_API_KEY?.trim();
  if (explicitDemo && explicitDemo.length > 8) return explicitDemo;
  const plan = process.env.COINGECKO_API_PLAN?.trim().toLowerCase();
  if (plan === 'demo') {
    const key = process.env.COINGECKO_API_KEY?.trim();
    if (key && key.length > 8) return key;
  }
  return undefined;
}

export async function cgFetch<T>(
  path: string,
  options?: {
    ttlSeconds?: number;
    allowPublicFallbackPath?: string;
    base?: 'pro' | 'public-cg' | 'public-gt';
  },
): Promise<{ data: T | null; mode: DataSourceMode; status: number }> {
  const ttl = (options?.ttlSeconds ?? 45) * 1000;
  const cacheKey = `${options?.base ?? 'auto'}:${path}`;
  const cached = memCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      data: cached.value as T,
      mode: hasAnalystKey() ? 'coingecko-analyst' : 'geckoterminal-public',
      status: 200,
    };
  }

  const proKey = hasAnalystKey() ? process.env.COINGECKO_API_KEY?.trim() : undefined;
  const demoKey = getDemoKey();

  // 1. Prefer CoinGecko Analyst/Pro API (pro-api.coingecko.com + x-cg-pro-api-key)
  if (proKey && options?.base !== 'public-gt' && options?.base !== 'public-cg') {
    try {
      const res = await fetch(`${PRO_BASE}${path}`, {
        headers: {
          'x-cg-pro-api-key': proKey,
          accept: 'application/json',
        },
        next: { revalidate: options?.ttlSeconds ?? 45 },
      });
      if (res.ok) {
        const json = (await res.json()) as T;
        memCache.set(cacheKey, { value: json, expiresAt: Date.now() + ttl });
        return { data: json, mode: 'coingecko-analyst', status: res.status };
      }
    } catch {
      // Fall through to demo/public route
    }
  }

  // 2. CoinGecko Free Demo API key support (api.coingecko.com + x-cg-demo-api-key)
  const demoOrFallbackKey = demoKey || (proKey && options?.base !== 'public-gt' ? proKey : undefined);
  if (demoOrFallbackKey && options?.base !== 'public-gt') {
    const cgPath = options?.base === 'public-cg' ? (options.allowPublicFallbackPath ?? path) : path;
    try {
      const res = await fetch(`${CG_PUBLIC_BASE}${cgPath}`, {
        headers: {
          'x-cg-demo-api-key': demoOrFallbackKey,
          accept: 'application/json',
        },
        next: { revalidate: options?.ttlSeconds ?? 45 },
      });
      if (res.ok) {
        const json = (await res.json()) as T;
        memCache.set(cacheKey, { value: json, expiresAt: Date.now() + ttl });
        return { data: json, mode: 'geckoterminal-public', status: res.status };
      }
    } catch {
      // Fall through to unauthenticated public route
    }
  }

  // 3. Unauthenticated Public GeckoTerminal / CoinGecko fallback
  const publicUrl =
    options?.base === 'public-cg'
      ? `${CG_PUBLIC_BASE}${options?.allowPublicFallbackPath ?? path}`
      : options?.allowPublicFallbackPath
        ? `${GT_PUBLIC_BASE}${options.allowPublicFallbackPath}`
        : null;

  if (publicUrl) {
    try {
      const res = await fetch(publicUrl, {
        headers: { accept: 'application/json' },
        next: { revalidate: options?.ttlSeconds ?? 60 },
      });
      if (res.ok) {
        const json = (await res.json()) as T;
        memCache.set(cacheKey, { value: json, expiresAt: Date.now() + ttl });
        return { data: json, mode: 'geckoterminal-public', status: res.status };
      }
      return { data: null, mode: 'snapshot-demo', status: res.status };
    } catch {
      return { data: null, mode: 'snapshot-demo', status: 500 };
    }
  }

  return { data: null, mode: 'snapshot-demo', status: proKey || demoKey ? 502 : 401 };
}
