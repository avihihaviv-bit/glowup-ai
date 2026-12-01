/** Mock providers for checking /api/ai/diagnose: Gemini works, Groq rejects the key. Port from MOCK_PORT. */
import http from "node:http";
import { startMock } from "./mockProviders";

async function main() {
  const m = await startMock();
  m.setAnswer(() => ({ ok: true }));
  m.models.gemini = [{ id: "gemini-flash-latest" }, { id: "gemini-flash-lite-latest" }];
  const port = Number(process.env.MOCK_PORT || 4011);
  const target = new URL(m.url);
  http
    .createServer((req, res) => {
      if (req.url?.startsWith("/groq")) {
        res.writeHead(401, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ error: { message: "Invalid API Key", code: "invalid_api_key" } }));
      }
      const up = http.request({ host: target.hostname, port: target.port, path: req.url, method: req.method, headers: req.headers }, (r) => {
        res.writeHead(r.statusCode ?? 500, r.headers);
        r.pipe(res);
      });
      req.pipe(up);
    })
    .listen(port, () => console.log(`mock on ${port}`));
  setInterval(() => {}, 1 << 30);
}
main();
