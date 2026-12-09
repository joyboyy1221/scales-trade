export interface TokenOption {
  symbol: string;
  name: string;
  mint: string;
  decimals: number;
  kind: 'crypto' | 'rwa_stock';
  coingeckoRwaId?: string;
  coingeckoCoinId?: string;
  issuer?: string;
  tickerHint?: string;
}

export const WSOL_MINT = 'So11111111111111111111111111111111111111112';
export const NATIVE_SOL_PLACEHOLDER = '11111111111111111111111111111111';
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';

export const CRYPTO_TOKENS: TokenOption[] = [
  {
    symbol: 'SOL',
    name: 'Solana',
    mint: WSOL_MINT,
    decimals: 9,
    kind: 'crypto',
    coingeckoCoinId: 'solana',
  },
  {
    symbol: 'USDC',
    name: 'USD Coin',
    mint: USDC_MINT,
    decimals: 6,
    kind: 'crypto',
    coingeckoCoinId: 'usd-coin',
  },
  {
    symbol: 'BONK',
    name: 'Bonk',
    mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
    decimals: 5,
    kind: 'crypto',
    coingeckoCoinId: 'bonk',
  },
  {
    symbol: 'JUP',
    name: 'Jupiter',
    mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
    decimals: 6,
    kind: 'crypto',
    coingeckoCoinId: 'jupiter-exchange-solana',
  },
  {
    symbol: 'WIF',
    name: 'dogwifhat',
    mint: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
    decimals: 6,
    kind: 'crypto',
    coingeckoCoinId: 'dogwifcoin',
  },
  {
    symbol: 'PENGU',
    name: 'Pudgy Penguins',
    mint: '2zMMhcVQEXDtdE6vsFS7S7D5oUodfJHE8vd1gnBouauv',
    decimals: 6,
    kind: 'crypto',
    coingeckoCoinId: 'pudgy-penguins',
  },
];

// Tokenized Stocks & RWAs on Solana (xStocks by Backed & Ondo Global Markets)
export const RWA_STOCK_TOKENS: TokenOption[] = [
  {
    symbol: 'NVDAx',
    name: 'NVIDIA xStock (Solana RWA)',
    mint: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh',
    decimals: 8,
    kind: 'rwa_stock',
    coingeckoRwaId: 'nvidia',
    issuer: 'Backed (xStocks)',
    tickerHint: 'NVDA',
  },
  {
    symbol: 'TSLAx',
    name: 'Tesla xStock (Solana RWA)',
    mint: 'XsDoVfqeBukxuZHWhdvWHBhgEHjGNst4MLodqsJHzoB',
    decimals: 8,
    kind: 'rwa_stock',
    coingeckoRwaId: 'tesla',
    issuer: 'Backed (xStocks)',
    tickerHint: 'TSLA',
  },
  {
    symbol: 'AAPLx',
    name: 'Apple xStock (Solana RWA)',
    mint: 'XsbEhLAtcf6HdfpFZ5xEMdqW8nfAvcsP5bdudRLJzJp',
    decimals: 8,
    kind: 'rwa_stock',
    coingeckoRwaId: 'apple',
    issuer: 'Backed (xStocks)',
    tickerHint: 'AAPL',
  },
  {
    symbol: 'SPYx',
    name: 'SPDR S&P 500 xStock (Solana RWA)',
    mint: 'XsoCS1TfEyfFhfvj8EtZ528L3CaKBDBRqRapnBbDF2W',
    decimals: 8,
    kind: 'rwa_stock',
    coingeckoRwaId: 'spdr-s-p-500-etf-trust',
    issuer: 'Backed (xStocks)',
    tickerHint: 'SPY',
  },
  {
    symbol: 'COINx',
    name: 'Coinbase xStock (Solana RWA)',
    mint: 'Xs7ZdzSHLU9ftNJsii5fCeJhoRWSC32SQGzGQtePxNu',
    decimals: 8,
    kind: 'rwa_stock',
    coingeckoRwaId: 'coinbase',
    issuer: 'Backed (xStocks)',
    tickerHint: 'COIN',
  },
];

export const ALL_PRESET_TOKENS: TokenOption[] = [...CRYPTO_TOKENS, ...RWA_STOCK_TOKENS];

export interface SampleWalletPreset {
  label: string;
  tag: string;
  address: string;
  blurb: string;
}

export const SAMPLE_WALLETS: SampleWalletPreset[] = [
  {
    label: 'WHALE #1',
    tag: 'Active SOL / Multi-DEX',
    address: 'Jn9fkJcmAja8Sas3osYYTSR7ciwxDQYytJ3MYoYsRwx',
    blurb: 'Live Solana multi-DEX trader across Orca, Raydium & Meteora pools',
  },
  {
    label: 'DEGEN #2',
    tag: 'PumpSwap Bleed',
    address: '59XedhGPRFU3MG4dCJXLpmxnBHXGF1Lkkyhy9txRgy9T',
    blurb: 'Active PumpSwap memecoin swaps showing real high-slippage bleed',
  },
  {
    label: 'RWA TRADER',
    tag: 'xStocks COINx/METAx',
    address: '98uR1cjGadNkAKUAWXiuvfRr1zJmqctwn35yKR7KzXVL',
    blurb: 'Live tokenized equity trader routing COINx & METAx on Solana DEXes',
  },
];

export function isValidSolanaAddress(value: string): boolean {
  return /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(value.trim());
}

export function shortenAddress(addr: string, chars = 4): string {
  if (!addr || addr.length < chars * 2 + 3) return addr;
  return `${addr.slice(0, chars)}...${addr.slice(-chars)}`;
}

