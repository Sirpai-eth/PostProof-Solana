# Entry 1: one token, three claims

Capture time: 8 Dec 2026, 12:38:25 UTC or 19:38:25 WIB.

Token: SANTAHAT.

Mint: `4it4auVMDWy5Bf4VhvYPhfV4LERvei5sTmyeKm5fj1Ru`.

Fixed rules and results:

| Claim rule | Observation | Status |
|---|---:|---|
| 24h volume must be at least $50,000 | $3,835,056.71 | Supported |
| Requested-token reserve must be at least $25,000 | $18,132.89 | Contradicted |
| Verified market cap must be returned | Unavailable | Unavailable |

FDV was present in the response but was not substituted for missing verified market cap.

The result shows why PostProof evaluates sentences separately instead of assigning one token-wide verdict.

The included JSON is a sanitized PostProof response. It contains no API key.
