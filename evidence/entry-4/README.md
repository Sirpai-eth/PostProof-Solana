# PostProof Entry 4 Evidence Report

## Question

Can a creator without builder knowledge move from a blank screen to inspectable, claim-specific evidence in under one minute?

## Live workflow observed

The public PostProof app was opened in a clean page state and tested through its visible controls.

Workflow:

1. Click `Use wrapped SOL example`.
2. Click `Check evidence`.
3. Read the visible metrics and six claim checks.

The result appeared in under one minute. The browser measurement was 383 milliseconds, but that exact number is deliberately excluded from campaign copy because Wrapped SOL had been requested earlier in the same browser session and may have benefited from a short-lived response cache.

The conservative and verifiable claim is therefore: two user actions produced six visible claim checks in under one minute.

## Timestamped live result

- Displayed capture time: 8 Dec 2026, 22:46 UTC or 9 Dec 2026, 05:46 WIB.
- Network: Solana.
- Token: Wrapped SOL.
- Mint: `So11111111111111111111111111111111111111112`.

Visible metrics:

| Metric | Displayed result |
|---|---:|
| Price | $59.93 |
| 24h volume | $2.26B |
| Requested-token reserve | $16.05B |
| Verified market cap | $829.74M |
| Holders | 4.37M |
| Top-10 supply share | 59.19% |
| GT Score | 89.6 |
| Last trade | Unavailable |

Claim checks under the default rules:

| Claim | Result |
|---|---|
| 24h volume meets $50K minimum | Supported |
| Requested-token reserve meets $25K minimum | Supported |
| Top-10 supply share is at or below 35% | Contradicted |
| Mint authority is disabled | Supported |
| Freeze authority is disabled | Supported |
| Verified market cap is available | Supported |

## Original proof boundary

The observation came from the live public app and its visible DOM state. The campaign video reconstructs that exact interface flow and those timestamped values in a clean 16:9 composition. It must not be described as an uncut browser screen recording.

The live app remains the primary verification surface:

https://postproof-solana-vanz.woodymap64.chatgpt.site/

## Non-obvious insight

For a creator, the last mile is not merely receiving an API response. It is reducing the manual judgment steps between data and a sentence.

Two actions and six small statuses are more defensible than asking a non-builder to reinterpret one large payload or accept one token-wide verdict.

## Claim boundaries

- All values are timestamped and may change.
- Supported and contradicted refer only to the configured rules.
- The result is not a safety, quality, investment, or return verdict.
- Requested-token reserve is not total two-sided liquidity.
- Holder data is beta and includes all wallet types.
- Do not generalize the observed load time into a performance guarantee.
