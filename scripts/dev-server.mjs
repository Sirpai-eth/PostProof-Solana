import http from "node:http";
import worker from "../worker/index.js";

const portFlag = process.argv.indexOf("--port");
const hostFlag = process.argv.indexOf("--host");
const port = Number(portFlag >= 0 ? process.argv[portFlag + 1] : process.env.PORT || 8787);
const host = hostFlag >= 0 ? process.argv[hostFlag + 1] : "0.0.0.0";

const server = http.createServer(async (incoming, outgoing) => {
  const chunks = [];
  for await (const chunk of incoming) chunks.push(chunk);

  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request(`http://127.0.0.1:${port}${incoming.url}`, {
    method: incoming.method,
    headers: incoming.headers,
    body: incoming.method === "GET" || incoming.method === "HEAD" ? undefined : body,
  });

  try {
    const response = await worker.fetch(request, {
      COINGECKO_API_KEY: process.env.COINGECKO_API_KEY,
    }, {});
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    outgoing.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
    outgoing.end(error instanceof Error ? error.message : "Unknown error");
  }
});

server.listen(port, host, () => {
  console.log(`PostProof preview listening on http://${host}:${port}`);
});

