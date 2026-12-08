import assert from "node:assert/strict";
import worker from "../worker/index.js";

const home = await worker.fetch(new Request("https://postproof.test/"), {}, {});
assert.equal(home.status, 200);
assert.match(await home.text(), /Check the evidence before you post/);

const health = await worker.fetch(new Request("https://postproof.test/api/health"), {}, {});
assert.equal(health.status, 200);
assert.deepEqual(await health.json(), { ok: true, configured: false });

const invalid = await worker.fetch(new Request("https://postproof.test/api/analyze", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ address: "not-a-solana-address" }),
}), {}, {});
assert.equal(invalid.status, 400);

const noKey = await worker.fetch(new Request("https://postproof.test/api/analyze", {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ address: "So11111111111111111111111111111111111111112" }),
}), {}, {});
assert.equal(noKey.status, 503);

console.log("Worker routes and validation passed");

