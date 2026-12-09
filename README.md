# SCALES (`SCALES.TRADE`) — Solana Execution X-Ray, RWA Parity Tracker & Guarded Swap

> **Long Tail: CoinGecko API Hackathon on Solana (Trading & Financial Markets Track)**
> Live: https://scales-trade.vercel.app/
> Handcrafted Indie-Web Zine UI (`[LIGHT]` · `[DARK]` · `[CRT]` · `[PUNK]`) exposing hidden slippage on Solana DEX crypto swaps and 24/7 tokenized US stocks (RWAs).

---

## What SCALES Does

Swap UIs promise `0.5% slippage`, but on-chain Solana execution frequently suffers **-3% to -6% hidden fill bleed** due to shallow pools, volatile 1-minute wicks, MEV sandwiching, or after-hours premiums on tokenized US equities (`NVDAx`, `TSLAx`, `AAPLx`, `SPYx`, `COINx`).

1. **Interactive Hero CRT (`LIZARD_SWAP_TV.EXE`)** — Pixel Tom the Green Lizard demonstrates Ape Mode vs SCALES Guard Mode live (with meme audio feedback) so traders see why blind 5% slippage bleeds SOL.
2. **Execution X-Ray (`/audit`)** — Audits any Solana wallet's swap history against CoinGecko 1-minute OHLCV candles (`meta.base`-aligned to avoid base/quote inversion bugs), producing a serrated Thermal Wallet Audit Receipt (`A`–`D` grade, hidden `$` & `SOL` bleed), `TOKEN_SAFETY.EXE` SPL checks, DEX Scorecard, and interactive 1m Candlestick Autopsy chart.
3. **Swap Guard & RWA Oracle (`/guard`)** — Pre-trade volatility + liquidity + SPL concentration check for both **Solana Crypto** and **Tokenized US Equities (RWAs)**. Compares live Solana DEX RWA pool prices against global RWA reference prices, computes minimum safe slippage `bps`, routes swaps via **Jupiter v1 + Phantom Wallet Adapter**, and generates shareable **Solana Blinks** (`/api/actions/guard`).
4. **DEX & RWA Benchmark Zine (`/dexes`)** — Grades `Meteora`, `Orca`, `Raydium`, and `PumpSwap` execution quality alongside a live filterable pool & tokenized-stock screener.
5. **Scalepedia (`/scalepedia`)** — Built-in visual reference explaining 1m candle midpoint math, MEV leakage, RWA stock premiums, and Solana safety scoring.

---

## Setup

### Prerequisites
- Node.js 18+ and npm
- Optional: a CoinGecko Analyst API key (`COINGECKO_API_KEY`) and Jupiter API key (`JUPITER_API_KEY`)

### Local Development
```bash
cd scales
npm install
cp .env.example .env.local
```

Edit `.env.local` (all keys remain **strictly server-side** inside Next.js Route Handlers):
```env
# Analyst / Pro key -> pro-api.coingecko.com (header: x-cg-pro-api-key)
COINGECKO_API_KEY=your_coingecko_analyst_api_key_here

# Or Free Demo key -> api.coingecko.com (header: x-cg-demo-api-key)
COINGECKO_DEMO_API_KEY=
COINGECKO_API_PLAN=

JUPITER_API_KEY=your_jupiter_api_key_here
NEXT_PUBLIC_SOLANA_RPC=https://api.mainnet-beta.solana.com
```

> **Note:** Without `COINGECKO_API_KEY`, SCALES automatically falls back to live public GeckoTerminal Solana pool data + labeled `snapshot-demo` wallet examples so every route works out of the box, and upgrades to full live CoinGecko Analyst endpoints as soon as `COINGECKO_API_KEY` is present.

Run locally:
```bash
npm run dev
```

Verify production build & lint:
```bash
npm run lint
npm run build
```

---

## How CoinGecko API Is Used

All CoinGecko & GeckoTerminal calls run through a server-side proxy (`src/lib/coingecko.ts`) using TTL in-memory caching and clean attribution (`Powered by CoinGecko · On-chain data provided by GeckoTerminal`). Zero keys are ever exposed to client bundles.

| Feature | Endpoints Used | Purpose |
| :--- | :--- | :--- |
| Wallet Audit (`/api/cg/audit`) | `/onchain/networks/solana/wallets/{address}/trades`, `/onchain/wallets/{address}/pnl` | Fetch wallet DEX swaps and realized/unrealized PnL |
| 1m Candle Fill Autopsy (`/api/cg/audit`) | `/onchain/networks/solana/pools/{pool}/ohlcv/minute` | Align fill price vs `meta.base` 1-minute market mid |
| SPL Token Safety (`/api/cg/audit`, `/api/cg/guard`) | `/onchain/networks/solana/tokens/{address}/info`, `/top_holders` | Extract `gt_score`, `mint_authority`, `freeze_authority`, and `top_10` holder % |
| RWA Stock Premium Oracle (`/api/cg/guard`, `/api/cg/dexes`) | `/rwas/markets`, `/simple/price` | Compare 24/7 Solana RWA pool prices (`NVDAx`, `TSLAx`, `AAPLx`, `SPYx`, `COINx`) vs live global RWA index reference prices |
| DEX & Pool Screener (`/api/cg/dexes`) | `/onchain/pools/megafilter`, `/onchain/networks/solana/trending_pools` | Grade Solana DEX venues and filter deep crypto + RWA pools |

*Disclaimer: Execution grades (`A`–`D`), slippage bps recommendations, and pre-trade safety verdicts (`SAFE_TO_SWAP`, `CAUTION`, `APE_TRAP`) are computed by SCALES using CoinGecko and GeckoTerminal market data.*

---

## How Solana Is Used

- **Solana Wallet Adapter (`@solana/wallet-adapter-react`)**: One-click Phantom/Solana wallet connection in `ZineShell` to audit your own connected wallet on `/audit` or sign guarded transactions on `/guard`.
- **Jupiter v1 Guarded Swaps (`src/app/api/jupiter/quote/route.ts`)**: Quotes routes (`SOL → SPL/RWA`) capped at SCALES-computed safe `slippageBps`, builds `VersionedTransaction` payloads, and sends them via `sendTransaction` in the user's connected wallet.
- **Solana Actions / Blinks (`src/app/actions.json/route.ts`, `src/app/api/actions/guard/route.ts`)**: Spec-compliant `@solana/actions` `GET`/`POST`/`OPTIONS` endpoints generating shareable Guarded Swap Blinks directly from `/guard`.

---

## Screenshots

*(Captured from the live Next.js application across Home, Audit Wallet, Swap Guard, and DEX & RWA Benchmark Zine)*

![Home — Lizard TV Simulator & Audit Receipt](public/screenshots/01-home.png)
![Home CRT Theme](public/screenshots/01b-home-crt.png)
![Audit Wallet — Receipt, Safety & 1m Candle Autopsy](public/screenshots/02-audit.png)
![Guard Swap — RWA Tokenized Stock Parity & Jupiter Quote](public/screenshots/03-guard.png)
![DEX & RWA Benchmark Zine](public/screenshots/04-dexes.png)
