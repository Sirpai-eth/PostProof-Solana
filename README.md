# PostProof

PostProof is a creator-first evidence checker for Solana tokens. Paste a Solana token address and it maps common factual claims to live data from the CoinGecko API before a post goes live.

PostProof does not issue a buy, sell, safety, or return verdict. It reports whether a specific claim is supported by the available data, contradicted by it, or cannot be verified.

## Why this exists

Creators often see a trending token, open a chart, and repeat claims about liquidity, market cap, holders, or token controls. A chart can show movement, but it does not prove every sentence in a post.

PostProof turns the research step into a small, repeatable workflow:

1. Paste a Solana token address.
2. Fetch live token, pool, and holder fields.
3. Compare the fields with user-defined thresholds.
4. Show supported, contradicted, or unavailable evidence.
5. Export a timestamped evidence card.

## How CoinGecko API is used

The application calls these Pro API endpoints from the server:

- `/onchain/networks/solana/tokens/{address}?include=top_pools&include_composition=true`
- `/onchain/networks/solana/tokens/{address}/info`

The returned fields power the application rather than decorate it. PostProof uses them to check:

- 24-hour volume
- Token-side reserve across pools
- Verified market-cap availability
- Holder count and holder distribution
- Mint and freeze authority
- Top-pool activity and freshness

The API key remains server-side in `COINGECKO_API_KEY`. It is never included in the browser bundle or API response.

## How Solana is used

PostProof accepts Solana mint addresses and queries CoinGecko onchain endpoints with the network ID `solana`. The product works on live Solana token, DEX-pool, activity, and holder data.

## Data interpretation

- Holder data is beta and includes all wallet types, including exchange, treasury, and other program-controlled addresses.
- A missing market cap is shown as unavailable. PostProof does not substitute FDV for market cap.
- `total_reserve_in_usd` is labeled as token-side reserve across pools, not total two-sided pool liquidity.
- GT Score is displayed as a source metric, not converted into a safety verdict.

## Local setup

Requirements: Node.js 20 or newer.

```bash
cp .env.example .env.local
```

Add the key to `.env.local`, export it in your shell, then run:

```bash
COINGECKO_API_KEY=your_key npm run dev
```

Never commit `.env` or `.env.local`.

## Checks and build

```bash
npm test
npm run build
npm run validate
```

The deployment artifact is generated in `dist/` as a Cloudflare Worker ES module.

## Hackathon submission checklist

- Live app URL
- Public source repository
- Demo video no longer than three minutes
- Two to four screenshots or GIFs
- `.env.example` without a real key
- CoinGecko attribution wherever data appears
- A clear explanation of the CoinGecko API and Solana usage

Built during the Long Tail Solana Hackathon by @vanzdoteth.

