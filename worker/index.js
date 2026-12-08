const COINGECKO_API_BASE = "https://pro-api.coingecko.com/api/v3";
const SOLANA_ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

const securityHeaders = {
  "content-security-policy": [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "connect-src 'self'",
    "font-src 'self' data:",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
  ].join("; "),
  "referrer-policy": "strict-origin-when-cross-origin",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...securityHeaders,
      ...extraHeaders,
    },
  });
}

function asNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function asTimestamp(value) {
  if (!value) return null;
  const numeric = Number(value);
  if (Number.isFinite(numeric)) {
    const milliseconds = numeric < 1_000_000_000_000 ? numeric * 1000 : numeric;
    const parsed = new Date(milliseconds);
    return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function authorityState(value) {
  if (value === null || value === undefined || value === "") return "unknown";
  if (value === false || value === "no" || value === "false" || value === "disabled") return "disabled";
  if (value === true || value === "yes" || value === "true" || value === "enabled") return "enabled";
  return String(value).toLowerCase();
}

async function coinGeckoFetch(path, apiKey) {
  const response = await fetch(COINGECKO_API_BASE + path, {
    headers: {
      accept: "application/json",
      "x-cg-pro-api-key": apiKey,
    },
  });

  if (!response.ok) {
    const code = response.status;
    let message = "CoinGecko API request failed";
    if (code === 401 || code === 403) message = "The CoinGecko API key was rejected";
    if (code === 404) message = "No CoinGecko onchain data was found for this address";
    if (code === 429) message = "CoinGecko rate limit reached. Please try again shortly";
    throw Object.assign(new Error(message), { status: code });
  }

  return response.json();
}

function transform(address, tokenDataPayload, tokenInfoPayload) {
  const market = tokenDataPayload?.data?.attributes || {};
  const info = tokenInfoPayload?.data?.attributes || {};
  const included = Array.isArray(tokenDataPayload?.included) ? tokenDataPayload.included : [];
  const topPool = included.find((item) => item?.type === "pool") || null;
  const pool = topPool?.attributes || {};
  const dexRelationship = topPool?.relationships?.dex?.data?.id || null;
  const holders = info.holders || {};
  const distribution = holders.distribution_percentage || {};

  const name = market.name || info.name || "Unknown token";
  const symbol = market.symbol || info.symbol || "UNKNOWN";

  return {
    token: {
      address,
      name,
      symbol,
      imageUrl: market.image_url || info.image_url || info.image?.small || null,
      coinGeckoId: market.coingecko_coin_id || info.coingecko_coin_id || null,
      gtVerified: typeof info.gt_verified === "boolean" ? info.gt_verified : null,
      gtScore: asNumber(info.gt_score),
    },
    market: {
      priceUsd: asNumber(market.price_usd),
      marketCapUsd: asNumber(market.market_cap_usd),
      fdvUsd: asNumber(market.fdv_usd),
      volume24hUsd: asNumber(market.volume_usd?.h24),
      tokenSideReserveUsd: asNumber(market.total_reserve_in_usd),
      lastTradeAt: asTimestamp(market.last_trade_timestamp),
    },
    controls: {
      mintAuthority: authorityState(info.mint_authority),
      freezeAuthority: authorityState(info.freeze_authority),
      developerHoldingPct: asNumber(info.developer_holding_percentage),
    },
    holders: {
      count: asNumber(holders.count),
      top10Pct: asNumber(distribution.top_10),
      next10Pct: asNumber(distribution["11_20"]),
      restPct: asNumber(distribution.rest),
      lastUpdatedAt: asTimestamp(holders.last_updated),
      status: holders.count !== undefined ? "available_beta" : "unavailable",
    },
    topPool: topPool ? {
      address: pool.address || null,
      name: pool.name || null,
      dex: dexRelationship,
      createdAt: asTimestamp(pool.pool_created_at),
      reserveUsd: asNumber(pool.reserve_in_usd),
      volume24hUsd: asNumber(pool.volume_usd?.h24),
      priceChange24hPct: asNumber(pool.price_change_percentage?.h24),
      buys24h: asNumber(pool.transactions?.h24?.buys),
      sells24h: asNumber(pool.transactions?.h24?.sells),
      uniqueTraders24h: asNumber(pool.transactions?.h24?.unique_traders),
      lastTradeAt: asTimestamp(pool.last_trade_timestamp),
    } : null,
    evidence: {
      capturedAt: new Date().toISOString(),
      network: "solana",
      dataProvider: "CoinGecko API",
      endpoints: [
        `/onchain/networks/solana/tokens/${address}`,
        `/onchain/networks/solana/tokens/${address}/info`,
      ],
      caveats: [
        "Holder data is beta and includes all wallet types.",
        "Unavailable market cap is not replaced with FDV.",
        "Token-side reserve is not total two-sided pool liquidity.",
      ],
    },
  };
}

async function analyze(request, env, ctx) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Invalid JSON body", code: "INVALID_BODY" }, 400);
  }

  const address = String(body?.address || "").trim();
  if (!SOLANA_ADDRESS_PATTERN.test(address)) {
    return json({
      error: "Enter a valid Solana token address",
      code: "INVALID_ADDRESS",
    }, 400);
  }

  if (!env?.COINGECKO_API_KEY) {
    return json({
      error: "Live data is not configured yet",
      code: "SETUP_REQUIRED",
    }, 503);
  }

  const paths = [
    `/onchain/networks/solana/tokens/${encodeURIComponent(address)}?include=top_pools&include_composition=true`,
    `/onchain/networks/solana/tokens/${encodeURIComponent(address)}/info`,
  ];

  const results = await Promise.allSettled(paths.map((path) => coinGeckoFetch(path, env.COINGECKO_API_KEY)));
  const tokenDataPayload = results[0].status === "fulfilled" ? results[0].value : null;
  const tokenInfoPayload = results[1].status === "fulfilled" ? results[1].value : null;

  if (!tokenDataPayload && !tokenInfoPayload) {
    const errors = results
      .filter((result) => result.status === "rejected")
      .map((result) => result.reason)
      .filter(Boolean);
    const first = errors[0];
    const status = first?.status === 404 ? 404 : first?.status === 429 ? 429 : 502;
    return json({
      error: first?.message || "CoinGecko data could not be loaded",
      code: "UPSTREAM_ERROR",
    }, status);
  }

  const payload = transform(address, tokenDataPayload, tokenInfoPayload);
  return json(payload, 200, { "cache-control": "public, max-age=30, s-maxage=90" });
}

const page = String.raw`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="Check the evidence behind Solana token claims before you post.">
    <meta name="theme-color" content="#0b1110">
    <title>PostProof · Solana token evidence checker</title>
    <style>
      :root {
        color-scheme: dark;
        --bg: #07100d;
        --surface: #0d1814;
        --surface-2: #12221c;
        --line: #22352c;
        --text: #f1f7f3;
        --muted: #93a99d;
        --lime: #b9f52b;
        --green: #4ce09a;
        --red: #ff806f;
        --amber: #ffc75f;
        --shadow: 0 22px 80px rgba(0, 0, 0, .32);
        font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }

      * { box-sizing: border-box; }
      html { scroll-behavior: smooth; -webkit-font-smoothing: antialiased; }
      body {
        margin: 0;
        min-height: 100vh;
        color: var(--text);
        background:
          radial-gradient(circle at 15% -10%, rgba(185, 245, 43, .18), transparent 32rem),
          radial-gradient(circle at 100% 10%, rgba(76, 224, 154, .12), transparent 28rem),
          var(--bg);
      }

      a { color: inherit; }
      button, input { font: inherit; }
      button { cursor: pointer; }
      .shell { width: min(1120px, calc(100% - 32px)); margin: 0 auto; }
      .nav {
        display: flex;
        align-items: center;
        justify-content: space-between;
        min-height: 76px;
        border-bottom: 1px solid rgba(255,255,255,.07);
      }
      .brand { display: inline-flex; align-items: center; gap: 10px; font-weight: 800; letter-spacing: -.02em; }
      .brand-mark {
        width: 34px;
        height: 34px;
        display: grid;
        place-items: center;
        color: #07100d;
        background: var(--lime);
        border-radius: 11px;
        box-shadow: 0 0 30px rgba(185, 245, 43, .18);
      }
      .brand-mark svg { width: 20px; height: 20px; }
      .nav-status { display: flex; align-items: center; gap: 8px; color: var(--muted); font-size: .88rem; }
      .pulse { width: 8px; height: 8px; border-radius: 50%; background: var(--green); box-shadow: 0 0 0 5px rgba(76, 224, 154, .1); }

      .hero { padding: 82px 0 44px; text-align: center; }
      .eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 8px 12px;
        color: #dfffa0;
        border: 1px solid rgba(185, 245, 43, .25);
        background: rgba(185, 245, 43, .06);
        border-radius: 999px;
        font-size: .82rem;
        font-weight: 700;
        letter-spacing: .02em;
      }
      h1 { max-width: 820px; margin: 22px auto 18px; font-size: clamp(2.55rem, 7vw, 5.35rem); line-height: .98; letter-spacing: -.065em; }
      .hero p { max-width: 650px; margin: 0 auto; color: var(--muted); font-size: clamp(1rem, 2.2vw, 1.2rem); line-height: 1.7; }

      .app-card {
        position: relative;
        overflow: hidden;
        padding: 28px;
        border: 1px solid rgba(255,255,255,.1);
        border-radius: 26px;
        background: linear-gradient(145deg, rgba(18,34,28,.96), rgba(10,20,16,.96));
        box-shadow: var(--shadow);
      }
      .app-card::before {
        content: "";
        position: absolute;
        inset: 0 0 auto;
        height: 1px;
        background: linear-gradient(90deg, transparent, rgba(185,245,43,.7), transparent);
      }
      .input-label { display: block; margin-bottom: 10px; font-size: .9rem; font-weight: 700; }
      .search-row { display: grid; grid-template-columns: 1fr auto; gap: 10px; }
      .address-input {
        width: 100%;
        min-width: 0;
        height: 54px;
        padding: 0 17px;
        color: var(--text);
        background: #09130f;
        border: 1px solid var(--line);
        border-radius: 14px;
        outline: none;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        font-size: .92rem;
      }
      .address-input:focus { border-color: rgba(185,245,43,.7); box-shadow: 0 0 0 4px rgba(185,245,43,.08); }
      .primary {
        min-height: 54px;
        padding: 0 22px;
        color: #07100d;
        background: var(--lime);
        border: 0;
        border-radius: 14px;
        font-weight: 850;
      }
      .primary:hover { filter: brightness(1.05); transform: translateY(-1px); }
      .primary:disabled { opacity: .55; cursor: wait; transform: none; }
      .helper-row { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; margin-top: 13px; color: var(--muted); font-size: .82rem; }
      .text-button { padding: 0; color: #dfffa0; background: none; border: 0; text-decoration: underline; text-underline-offset: 4px; }

      .thresholds { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 24px; }
      .threshold-field { padding: 14px; background: rgba(7,16,13,.6); border: 1px solid var(--line); border-radius: 14px; }
      .threshold-field label { display: block; margin-bottom: 8px; color: var(--muted); font-size: .77rem; line-height: 1.35; }
      .threshold-field input { width: 100%; padding: 0; color: var(--text); background: transparent; border: 0; outline: 0; font-weight: 750; }

      .message { display: none; margin-top: 18px; padding: 14px 16px; border-radius: 13px; font-size: .9rem; line-height: 1.5; }
      .message.show { display: block; }
      .message.error { color: #ffd2cb; background: rgba(255,128,111,.09); border: 1px solid rgba(255,128,111,.3); }
      .message.info { color: #e6ffc0; background: rgba(185,245,43,.07); border: 1px solid rgba(185,245,43,.22); }

      .loading { display: none; padding: 38px 0 10px; text-align: center; color: var(--muted); }
      .loading.show { display: block; }
      .spinner { width: 30px; height: 30px; margin: 0 auto 12px; border: 3px solid var(--line); border-top-color: var(--lime); border-radius: 50%; animation: spin .8s linear infinite; }
      @keyframes spin { to { transform: rotate(360deg); } }

      .results { display: none; margin-top: 24px; }
      .results.show { display: block; }
      .result-head { display: flex; align-items: center; justify-content: space-between; gap: 18px; margin-bottom: 18px; }
      .token-id { display: flex; align-items: center; gap: 13px; min-width: 0; }
      .token-image { width: 48px; height: 48px; flex: 0 0 auto; object-fit: cover; border-radius: 14px; background: var(--surface-2); }
      .token-fallback { display: grid; place-items: center; color: #07100d; background: var(--lime); font-weight: 900; }
      .token-name { margin: 0; font-size: 1.25rem; letter-spacing: -.02em; }
      .token-address { max-width: 500px; margin: 4px 0 0; overflow: hidden; color: var(--muted); font-family: ui-monospace, monospace; font-size: .76rem; text-overflow: ellipsis; white-space: nowrap; }
      .source-meta { display: grid; justify-items: end; gap: 5px; }
      .capture-time { color: var(--muted); font-size: .78rem; text-align: right; }
      .source-credit { color: #dfffa0; font-size: .78rem; font-weight: 750; text-decoration: none; }
      .source-credit:hover { text-decoration: underline; }

      .metric-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
      .metric { min-height: 112px; padding: 17px; background: rgba(7,16,13,.66); border: 1px solid var(--line); border-radius: 16px; }
      .metric-label { color: var(--muted); font-size: .76rem; line-height: 1.35; }
      .metric-value { margin-top: 12px; font-size: clamp(1.05rem, 2.5vw, 1.35rem); font-weight: 850; letter-spacing: -.025em; word-break: break-word; }
      .metric-note { margin-top: 7px; color: var(--muted); font-size: .69rem; line-height: 1.35; }

      .section-title { display: flex; align-items: end; justify-content: space-between; gap: 16px; margin: 30px 0 12px; }
      .section-title h2 { margin: 0; font-size: 1.05rem; letter-spacing: -.02em; }
      .section-title span { color: var(--muted); font-size: .75rem; }
      .checks { display: grid; gap: 9px; }
      .check { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 12px; padding: 15px; background: rgba(7,16,13,.55); border: 1px solid var(--line); border-radius: 14px; }
      .check-icon { width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px; font-weight: 900; }
      .check.supported .check-icon { color: #08150f; background: var(--green); }
      .check.contradicted .check-icon { color: #190a08; background: var(--red); }
      .check.unknown .check-icon { color: #1d1506; background: var(--amber); }
      .check-title { font-size: .9rem; font-weight: 750; }
      .check-detail { margin-top: 3px; color: var(--muted); font-size: .75rem; line-height: 1.4; }
      .check-status { color: var(--muted); font-size: .72rem; text-transform: uppercase; letter-spacing: .05em; }

      .actions { display: flex; flex-wrap: wrap; gap: 9px; margin-top: 20px; }
      .secondary { min-height: 44px; padding: 0 15px; color: var(--text); background: var(--surface-2); border: 1px solid var(--line); border-radius: 12px; font-weight: 700; }
      .secondary:hover { border-color: rgba(185,245,43,.45); }

      .notes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; padding: 54px 0 70px; }
      .note { padding: 20px; border: 1px solid rgba(255,255,255,.08); border-radius: 17px; background: rgba(13,24,20,.55); }
      .note strong { display: block; margin-bottom: 8px; font-size: .92rem; }
      .note p { margin: 0; color: var(--muted); font-size: .82rem; line-height: 1.55; }
      .footer { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; padding: 25px 0 38px; color: var(--muted); border-top: 1px solid rgba(255,255,255,.07); font-size: .8rem; }
      .footer-links { display: flex; flex-wrap: wrap; gap: 16px; }
      .footer a { color: #dfffa0; text-decoration: none; }

      @media (max-width: 780px) {
        .hero { padding-top: 56px; }
        .nav-status span:last-child { display: none; }
        .app-card { padding: 20px; border-radius: 20px; }
        .thresholds, .notes { grid-template-columns: 1fr; }
        .metric-grid { grid-template-columns: repeat(2, 1fr); }
        .result-head { align-items: flex-start; flex-direction: column; }
        .source-meta { justify-items: start; }
        .capture-time { text-align: left; }
      }
      @media (max-width: 520px) {
        .shell { width: min(100% - 20px, 1120px); }
        .search-row { grid-template-columns: 1fr; }
        .primary { width: 100%; }
        .metric-grid { grid-template-columns: 1fr; }
        .metric { min-height: 94px; }
        .check { grid-template-columns: auto 1fr; }
        .check-status { grid-column: 2; }
      }
      @media (prefers-reduced-motion: reduce) {
        *, *::before, *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; }
      }
    </style>
  </head>
  <body>
    <header class="shell nav">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 12.5 9 17l11-11"/><path d="M20 12v7H4V5h10"/></svg>
        </span>
        <span>PostProof</span>
      </div>
      <div class="nav-status"><span class="pulse"></span><span>Live Solana evidence</span></div>
    </header>

    <main class="shell">
      <section class="hero">
        <div class="eyebrow">Built for creators · Powered by onchain data</div>
        <h1>Check the evidence before you post.</h1>
        <p>Paste a Solana token address. PostProof maps common claims to live CoinGecko data and makes missing evidence visible.</p>
      </section>

      <section class="app-card" aria-label="Token evidence checker">
        <form id="analyze-form">
          <label class="input-label" for="token-address">Solana token address</label>
          <div class="search-row">
            <input class="address-input" id="token-address" name="address" autocomplete="off" spellcheck="false" placeholder="Paste a Solana mint address" required>
            <button class="primary" id="analyze-button" type="submit">Check evidence</button>
          </div>
          <div class="helper-row">
            <span>Your address is queried against live Solana onchain data.</span>
            <button class="text-button" id="sample-button" type="button">Use wrapped SOL example</button>
          </div>

          <div class="thresholds" aria-label="Your evidence thresholds">
            <div class="threshold-field">
              <label for="volume-threshold">Minimum 24h volume (USD)</label>
              <input id="volume-threshold" inputmode="decimal" type="number" min="0" value="50000">
            </div>
            <div class="threshold-field">
              <label for="reserve-threshold">Minimum token-side reserve (USD)</label>
              <input id="reserve-threshold" inputmode="decimal" type="number" min="0" value="25000">
            </div>
            <div class="threshold-field">
              <label for="holder-threshold">Maximum top 10 supply share (%)</label>
              <input id="holder-threshold" inputmode="decimal" type="number" min="0" max="100" value="35">
            </div>
          </div>
        </form>

        <div class="message" id="message" role="status"></div>
        <div class="loading" id="loading"><div class="spinner"></div><span>Reading CoinGecko data…</span></div>

        <div class="results" id="results">
          <div class="result-head">
            <div class="token-id">
              <div class="token-image token-fallback" id="token-fallback">?</div>
              <img class="token-image" id="token-image" alt="" hidden>
              <div>
                <h2 class="token-name" id="token-name"></h2>
                <p class="token-address" id="token-address-result"></p>
              </div>
            </div>
            <div class="source-meta">
              <div class="capture-time" id="capture-time"></div>
              <a class="source-credit" href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Powered by CoinGecko API</a>
            </div>
          </div>

          <div class="metric-grid" id="metric-grid"></div>

          <div class="section-title">
            <h2>Claim evidence</h2>
            <span>Based on your thresholds</span>
          </div>
          <div class="checks" id="checks"></div>

          <div class="actions">
            <button class="secondary" id="copy-button" type="button">Copy evidence summary</button>
            <button class="secondary" id="download-button" type="button">Download evidence card</button>
          </div>
        </div>
      </section>

      <section class="notes" aria-label="Data interpretation notes">
        <article class="note"><strong>Facts, not verdicts</strong><p>PostProof tests measurable claims. It does not convert data into a buy, sell, safety, or return recommendation.</p></article>
        <article class="note"><strong>Missing is meaningful</strong><p>Unavailable market cap or holder data stays unavailable. PostProof does not fill gaps with an estimate.</p></article>
        <article class="note"><strong>Context stays attached</strong><p>Every result carries a capture time, network, source, and the caveats needed to interpret each field.</p></article>
      </section>
    </main>

    <footer class="shell footer">
      <span>Built during Long Tail by <a href="https://x.com/vanzdoteth" target="_blank" rel="noreferrer">@vanzdoteth</a></span>
      <div class="footer-links">
        <a href="https://www.coingecko.com/en/api" target="_blank" rel="noreferrer">Powered by CoinGecko API</a>
        <a href="https://superteam.fun/earn/hackathon/long-tail" target="_blank" rel="noreferrer">Long Tail Hackathon</a>
      </div>
    </footer>

    <script>
      const form = document.querySelector("#analyze-form");
      const addressInput = document.querySelector("#token-address");
      const analyzeButton = document.querySelector("#analyze-button");
      const sampleButton = document.querySelector("#sample-button");
      const message = document.querySelector("#message");
      const loading = document.querySelector("#loading");
      const results = document.querySelector("#results");
      const metricGrid = document.querySelector("#metric-grid");
      const checksNode = document.querySelector("#checks");
      const copyButton = document.querySelector("#copy-button");
      const downloadButton = document.querySelector("#download-button");
      const thresholdInputs = ["volume-threshold", "reserve-threshold", "holder-threshold"].map((id) => document.getElementById(id));
      let lastResult = null;
      let lastChecks = [];

      function formatUsd(value) {
        if (value === null || value === undefined) return "Unavailable";
        return new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          notation: Math.abs(value) >= 1000000 ? "compact" : "standard",
          maximumFractionDigits: Math.abs(value) < 1 ? 6 : 2,
        }).format(value);
      }

      function formatNumber(value) {
        if (value === null || value === undefined) return "Unavailable";
        return new Intl.NumberFormat("en-US", { notation: value >= 1000000 ? "compact" : "standard", maximumFractionDigits: 2 }).format(value);
      }

      function formatPct(value) {
        return value === null || value === undefined ? "Unavailable" : Number(value).toFixed(2) + "%";
      }

      function formatTime(value) {
        if (!value) return "Unavailable";
        return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(value)) + " UTC";
      }

      function setMessage(text, type) {
        message.textContent = text;
        message.className = "message show " + type;
      }

      function clearMessage() {
        message.textContent = "";
        message.className = "message";
      }

      function thresholds() {
        return {
          volume: Math.max(0, Number(document.querySelector("#volume-threshold").value) || 0),
          reserve: Math.max(0, Number(document.querySelector("#reserve-threshold").value) || 0),
          holders: Math.min(100, Math.max(0, Number(document.querySelector("#holder-threshold").value) || 0)),
        };
      }

      function check(status, title, detail) {
        return { status, title, detail };
      }

      function compareMinimum(value, target, title, formatter) {
        if (value === null || value === undefined) return check("unknown", title, "Data unavailable");
        return value >= target
          ? check("supported", title, formatter(value) + " meets your threshold of " + formatter(target))
          : check("contradicted", title, formatter(value) + " is below your threshold of " + formatter(target));
      }

      function buildChecks(data) {
        const target = thresholds();
        const holderValue = data.holders.top10Pct;
        const holderCheck = holderValue === null || holderValue === undefined
          ? check("unknown", "Top 10 supply share is within your limit", "Holder distribution is unavailable")
          : holderValue <= target.holders
            ? check("supported", "Top 10 supply share is within your limit", formatPct(holderValue) + " is at or below " + formatPct(target.holders))
            : check("contradicted", "Top 10 supply share is within your limit", formatPct(holderValue) + " is above " + formatPct(target.holders));

        const authorityCheck = (value, label) => {
          if (value === "disabled") return check("supported", label + " is disabled", "CoinGecko token info reports disabled");
          if (value === "enabled") return check("contradicted", label + " is disabled", "CoinGecko token info reports enabled");
          return check("unknown", label + " is disabled", "Authority status is unavailable");
        };

        return [
          compareMinimum(data.market.volume24hUsd, target.volume, "24h volume meets your minimum", formatUsd),
          compareMinimum(data.market.tokenSideReserveUsd, target.reserve, "Token-side reserve meets your minimum", formatUsd),
          holderCheck,
          authorityCheck(data.controls.mintAuthority, "Mint authority"),
          authorityCheck(data.controls.freezeAuthority, "Freeze authority"),
          data.market.marketCapUsd === null || data.market.marketCapUsd === undefined
            ? check("unknown", "Verified market cap is available", "Market cap is unavailable; FDV is not substituted")
            : check("supported", "Verified market cap is available", formatUsd(data.market.marketCapUsd)),
        ];
      }

      function renderMetrics(data) {
        const metrics = [
          ["Price", formatUsd(data.market.priceUsd), "Live token price"],
          ["24h volume", formatUsd(data.market.volume24hUsd), "Across observed token pools"],
          ["Token-side reserve", formatUsd(data.market.tokenSideReserveUsd), "Requested token side across pools"],
          ["Market cap", formatUsd(data.market.marketCapUsd), data.market.marketCapUsd === null ? "Unavailable when unverified" : "CoinGecko verified value"],
          ["Holders", formatNumber(data.holders.count), "Beta coverage"],
          ["Top 10 share", formatPct(data.holders.top10Pct), "Includes all wallet types"],
          ["GT Score", data.token.gtScore === null ? "Unavailable" : Number(data.token.gtScore).toFixed(1), "Displayed as data, not a verdict"],
          ["Last trade", data.market.lastTradeAt ? formatTime(data.market.lastTradeAt) : "Unavailable", "Latest observed token trade"],
        ];

        metricGrid.innerHTML = metrics.map((metric) =>
          '<div class="metric"><div class="metric-label">' + metric[0] + '</div><div class="metric-value">' + metric[1] + '</div><div class="metric-note">' + metric[2] + '</div></div>'
        ).join("");
      }

      function renderChecks(data) {
        lastChecks = buildChecks(data);
        checksNode.innerHTML = lastChecks.map((item) => {
          const icon = item.status === "supported" ? "✓" : item.status === "contradicted" ? "×" : "?";
          const label = item.status === "supported" ? "Supported" : item.status === "contradicted" ? "Contradicted" : "Unavailable";
          return '<div class="check ' + item.status + '"><div class="check-icon">' + icon + '</div><div><div class="check-title">' + item.title + '</div><div class="check-detail">' + item.detail + '</div></div><div class="check-status">' + label + '</div></div>';
        }).join("");
      }

      function render(data) {
        lastResult = data;
        document.querySelector("#token-name").textContent = data.token.name + " (" + data.token.symbol + ")";
        document.querySelector("#token-address-result").textContent = data.token.address;
        document.querySelector("#capture-time").textContent = "Captured " + formatTime(data.evidence.capturedAt);
        const image = document.querySelector("#token-image");
        const fallback = document.querySelector("#token-fallback");
        if (data.token.imageUrl) {
          image.src = data.token.imageUrl;
          image.alt = data.token.name + " token image";
          image.hidden = false;
          fallback.hidden = true;
        } else {
          image.hidden = true;
          fallback.hidden = false;
          fallback.textContent = (data.token.symbol || "?").slice(0, 1);
        }
        renderMetrics(data);
        renderChecks(data);
        results.classList.add("show");
      }

      async function analyze(address) {
        clearMessage();
        results.classList.remove("show");
        loading.classList.add("show");
        analyzeButton.disabled = true;
        analyzeButton.textContent = "Checking…";
        try {
          const response = await fetch("/api/analyze", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ address: address }),
          });
          const payload = await response.json();
          if (!response.ok) throw new Error(payload.error || "Evidence could not be loaded");
          render(payload);
        } catch (error) {
          setMessage(error.message || "Evidence could not be loaded", "error");
        } finally {
          loading.classList.remove("show");
          analyzeButton.disabled = false;
          analyzeButton.textContent = "Check evidence";
        }
      }

      function evidenceSummary() {
        if (!lastResult) return "";
        const lines = [
          "PostProof · " + lastResult.token.name + " (" + lastResult.token.symbol + ")",
          "Solana address: " + lastResult.token.address,
          "Captured: " + formatTime(lastResult.evidence.capturedAt),
          "",
          "Price: " + formatUsd(lastResult.market.priceUsd),
          "24h volume: " + formatUsd(lastResult.market.volume24hUsd),
          "Token-side reserve: " + formatUsd(lastResult.market.tokenSideReserveUsd),
          "Market cap: " + formatUsd(lastResult.market.marketCapUsd),
          "Holders: " + formatNumber(lastResult.holders.count),
          "Top 10 share: " + formatPct(lastResult.holders.top10Pct),
          "Mint authority: " + lastResult.controls.mintAuthority,
          "Freeze authority: " + lastResult.controls.freezeAuthority,
          "",
          "Claim evidence:",
        ];
        lastChecks.forEach((item) => lines.push("- " + item.status.toUpperCase() + ": " + item.title + " — " + item.detail));
        lines.push("", "Powered by CoinGecko API", "PostProof by @vanzdoteth");
        return lines.join("\n");
      }

      function downloadCard() {
        if (!lastResult) return;
        const canvas = document.createElement("canvas");
        canvas.width = 1400;
        canvas.height = 1000;
        const ctx = canvas.getContext("2d");
        const bg = ctx.createLinearGradient(0, 0, 1400, 1000);
        bg.addColorStop(0, "#07100d");
        bg.addColorStop(1, "#12221c");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, 1400, 1000);
        ctx.fillStyle = "#b9f52b";
        ctx.fillRect(70, 60, 70, 70);
        ctx.fillStyle = "#07100d";
        ctx.font = "900 38px system-ui";
        ctx.fillText("✓", 86, 110);
        ctx.fillStyle = "#f1f7f3";
        ctx.font = "800 42px system-ui";
        ctx.fillText("PostProof", 165, 108);
        ctx.fillStyle = "#93a99d";
        ctx.font = "26px system-ui";
        ctx.fillText("Evidence before narrative", 70, 174);
        ctx.fillStyle = "#f1f7f3";
        ctx.font = "850 58px system-ui";
        ctx.fillText(lastResult.token.name + " (" + lastResult.token.symbol + ")", 70, 275);
        ctx.fillStyle = "#93a99d";
        ctx.font = "22px ui-monospace, monospace";
        ctx.fillText(lastResult.token.address.slice(0, 54), 70, 320);

        const metrics = [
          ["24H VOLUME", formatUsd(lastResult.market.volume24hUsd)],
          ["TOKEN-SIDE RESERVE", formatUsd(lastResult.market.tokenSideReserveUsd)],
          ["MARKET CAP", formatUsd(lastResult.market.marketCapUsd)],
          ["TOP 10 SHARE", formatPct(lastResult.holders.top10Pct)],
        ];
        metrics.forEach((metric, index) => {
          const x = 70 + (index % 2) * 640;
          const y = 395 + Math.floor(index / 2) * 150;
          ctx.fillStyle = "#0d1814";
          ctx.strokeStyle = "#22352c";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(x, y, 600, 120, 18);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#93a99d";
          ctx.font = "700 18px system-ui";
          ctx.fillText(metric[0], x + 28, y + 36);
          ctx.fillStyle = "#f1f7f3";
          ctx.font = "850 34px system-ui";
          ctx.fillText(metric[1], x + 28, y + 85);
        });

        let x = 70;
        lastChecks.slice(0, 6).forEach((item) => {
          const color = item.status === "supported" ? "#4ce09a" : item.status === "contradicted" ? "#ff806f" : "#ffc75f";
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(x + 10, 760, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#dbe8e0";
          ctx.font = "700 17px system-ui";
          ctx.fillText(item.status.toUpperCase(), x + 28, 767);
          x += 205;
        });

        ctx.fillStyle = "#93a99d";
        ctx.font = "22px system-ui";
        ctx.fillText("Captured " + formatTime(lastResult.evidence.capturedAt), 70, 890);
        ctx.fillText("Powered by CoinGecko API", 70, 930);
        ctx.textAlign = "right";
        ctx.fillStyle = "#dfffa0";
        ctx.font = "700 22px system-ui";
        ctx.fillText("@vanzdoteth", 1330, 930);
        ctx.textAlign = "left";

        const link = document.createElement("a");
        link.download = "postproof-" + lastResult.token.symbol.toLowerCase() + ".png";
        link.href = canvas.toDataURL("image/png");
        link.click();
      }

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        analyze(addressInput.value.trim());
      });
      sampleButton.addEventListener("click", () => {
        addressInput.value = "So11111111111111111111111111111111111111112";
        addressInput.focus();
      });
      thresholdInputs.forEach((input) => input.addEventListener("input", () => {
        if (lastResult) renderChecks(lastResult);
      }));
      copyButton.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(evidenceSummary());
          setMessage("Evidence summary copied.", "info");
        } catch {
          setMessage("Copy failed. Select the evidence manually.", "error");
        }
      });
      downloadButton.addEventListener("click", downloadCard);
    </script>
  </body>
</html>`;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    if (request.method === "GET" && url.pathname === "/") {
      return new Response(page, {
        headers: {
          "content-type": "text/html; charset=utf-8",
          "cache-control": "public, max-age=300",
          ...securityHeaders,
        },
      });
    }

    if (request.method === "GET" && url.pathname === "/api/health") {
      return json({ ok: true, configured: Boolean(env?.COINGECKO_API_KEY) });
    }

    if (request.method === "POST" && url.pathname === "/api/analyze") {
      try {
        return await analyze(request, env, ctx);
      } catch (error) {
        console.error("PostProof analysis failed", error);
        return json({
          error: "PostProof could not process this token right now",
          code: "INTERNAL_ERROR",
        }, 500);
      }
    }

    return new Response("Not found", { status: 404, headers: securityHeaders });
  },
};

