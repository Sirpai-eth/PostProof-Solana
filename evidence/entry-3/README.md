# PostProof Entry 3 Evidence Report

## Question

Can a green configuration health check still hide a broken end-to-end user flow?

## Verified answer

Yes, under the historical PostProof implementation and the reproduced runtime condition used for this test.

The historical commit returned HTTP 200 from `GET /api/health` because that route only checked whether `COINGECKO_API_KEY` existed. It did not execute the cache access, CoinGecko fetches, transformation, or response path used by `POST /api/analyze`.

## Source commits

- Historical build: `b975db72f892c4403f1699e4c76eaad535554270`
- Runtime hardening patch: `01e8fbe4d83e42859856ec16df45547d6d3ff157`
- Patch message: `Harden live analysis runtime`
- Canonical diff: https://github.com/Sirpai-eth/PostProof-Solana/commit/01e8fbe4d83e42859856ec16df45547d6d3ff157

The patch changed one file, `worker/index.js`, with 13 additions and 12 deletions. It removed the runtime cache dependency from the analysis path, hardened timestamp parsing, and added an explicit error boundary around `POST /api/analyze`.

## Controlled reproduction

The test imported the exact `worker/index.js` from both commits and ran them against identical inputs.

Locked conditions:

- Dummy API-key value, never a real secret.
- Deterministic CoinGecko-shaped responses for token data and token info.
- A runtime where the cache surface exists but rejects `match()`, reproducing the capability mismatch removed by the patch.
- A small platform wrapper that converts an unhandled worker exception into HTTP 500.
- The same Wrapped SOL mint request in both runs.

Results:

| Commit | Health | Analysis | Meaning |
|---|---:|---:|---|
| Historical `b975db7` | 200 | 500 | Configuration existed, but the end-to-end path hit the unsupported cache operation |
| Patched `01e8fbe` | 200 | 200 | The same request reached a complete evidence response |

The current worker route and validation test also passed after the patch:

`Worker routes and validation passed`

## What this proves

- The historical health route was narrower than the user journey.
- A successful health response did not exercise the CoinGecko analysis path.
- The verified patch removed the failing runtime dependency.
- Under the same controlled condition, the patched commit completed the analysis request.

## What this does not prove

- This JSON is a controlled reproduction, not an archived production server log.
- The dummy upstream values are not real market observations and must not be quoted as market data.
- The test does not claim every HTTP 500 has the same cause.
- A health endpoint is not useless. It is simply not an end-to-end acceptance test.

## Non-obvious insight

A health check validates setup. The same action a user takes validates the product.

That distinction is useful for a hackathon because a demo can appear deployed while its central workflow is still broken.

## Included proof

- `runtime_reproduction.json`: full machine-readable result.
- `reproduce.mjs`: deterministic reproduction harness.
- `commit_01e8fbe_diff.txt`: verified patch summary and canonical commit link.
- `PostProof_Entry3_Trace.png`: visual 200/500 evidence card.
- `SHA256SUMS.txt`: integrity hashes for the evidence files.
