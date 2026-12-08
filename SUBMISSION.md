# Long Tail submission pack

## One-line description

PostProof is a creator-first Solana token evidence checker that maps common factual claims to live CoinGecko API fields before a post goes live.

## Problem

Creators can see price movement quickly, but a chart alone does not prove claims about volume, reserve, verified market cap, token controls, or holder distribution. Unsupported claims travel faster than the research behind them.

## Solution

PostProof accepts a Solana mint address, fetches live CoinGecko data, applies thresholds chosen by the user, and labels each claim as supported, contradicted, or unavailable. It also exports a timestamped evidence card.

## What is original

PostProof is not a generic token scanner and does not issue a safety or trading score. Its unit of analysis is a creator's claim. Missing data remains visible instead of being replaced with an estimate or generated conclusion.

## CoinGecko API usage

- Token market data and top pool composition
- Holder distribution and holder count
- Mint and freeze authority
- Verified market-cap availability
- Trade freshness and observed activity

## Solana usage

Every analysis begins with a Solana mint address and queries live Solana token, DEX-pool, activity, and holder fields through CoinGecko onchain endpoints.

## Three-minute demo outline

### 0:00–0:20 · Problem

Show a draft token post with three unsupported factual claims. Explain that a price chart cannot prove all three.

### 0:20–0:45 · Input

Open PostProof, paste the Solana mint address, and show that the evidence thresholds are user-defined rather than recommendations.

### 0:45–1:40 · Live result

Show price, volume, token-side reserve, verified market cap availability, holder distribution, mint authority, and freeze authority. Open the claim-evidence section.

### 1:40–2:10 · Missing data

Use a token with an unavailable field. Show that PostProof returns “Unavailable” instead of inventing a value or substituting FDV for market cap.

### 2:10–2:35 · Export

Download the evidence card and show the capture time and CoinGecko attribution.

### 2:35–3:00 · Outcome

Return to the original draft. Keep one supported claim, rewrite one contradicted claim, and remove one unverifiable claim.

## Screenshots to submit

1. Landing page and Solana address input.
2. Live metrics result for one token.
3. Supported, contradicted, and unavailable claim states.
4. Downloaded evidence card.

## Final checks

- Live URL works without the visitor supplying an API key.
- Public GitHub repository is accessible.
- Real key is absent from source, commits, screenshots, and video.
- `.env.example` contains only a placeholder.
- README includes “How CoinGecko API is used” and “How Solana is used.”
- Demo is publicly viewable and no longer than three minutes.
- CoinGecko attribution is visible beside the data.

