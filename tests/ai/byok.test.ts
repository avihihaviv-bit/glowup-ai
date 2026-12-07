/** Bring-your-own-key: cookie sealing, scope isolation, and that server keys are never mixed in. */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { aiScope, getRouter, userEnv } from "../../src/lib/ai/router";
import { store, resetStore } from "../../src/lib/ai/router/state";
import { KEY_COOKIE, keyCookie, openKeys, readUserKeys, scopeOf, sealKeys, withUserAI, fingerprint } from "../../src/lib/ai/userKeys";

const GEM = "AIza" + "A".repeat(35);
const GROQ = "gsk_" + "b".repeat(40);

describe("key cookie", () => {
  test("seal/open round trip, value is not readable", () => {
    const sealed = sealKeys({ gemini: GEM });
    assert.ok(!sealed.includes(GEM) && !Buffer.from(sealed, "base64url").toString("utf8").includes(GEM));
    assert.deepEqual(openKeys(sealed), { gemini: GEM });
  });
  test("tampered or garbage cookie is ignored", () => {
    const s = sealKeys({ gemini: GEM });
    const bad = s.slice(0, -3) + (s.endsWith("A") ? "BBB" : "AAA");
    assert.equal(openKeys(bad), null);
    assert.equal(openKeys("nonsense"), null);
    assert.equal(openKeys(undefined), null);
  });
  test("keys with the wrong format are dropped", () => {
    assert.equal(openKeys(sealKeys({ gemini: "not-a-key" })), null);
  });
  test("cookie attributes: httpOnly, strict, /api only, secure on https", () => {
    const c = keyCookie(new Request("https://x.test/api/ai/keys"), { groq: GROQ });
    assert.match(c, new RegExp(`^${KEY_COOKIE}=`));
    for (const a of ["HttpOnly", "SameSite=Strict", "Path=/api", "Secure"]) assert.ok(c.includes(a), a);
    assert.match(keyCookie(new Request("http://localhost/api"), null), /Max-Age=0/);
  });
  test("fingerprint never contains the key", () => {
    assert.ok(!fingerprint(GEM).includes(GEM.slice(4, 20)));
  });
});

describe("scope isolation", () => {
  test("userEnv removes every server key and orders the user's providers", () => {
    const env = userEnv({ groq: GROQ, gemini: GEM }, { GEMINI_API_KEY: "server", GROQ_API_KEYS: "s1,s2", ANTHROPIC_API_KEY: "srv", OPENAI_API_KEY: "img", AI_PROVIDERS: "groq,gemini", GEMINI_BASE_URL: "http://mock" });
    assert.equal(env.GEMINI_API_KEY, GEM);
    assert.equal(env.GROQ_API_KEY, GROQ);
    assert.equal(env.GROQ_API_KEYS, undefined);
    assert.equal(env.ANTHROPIC_API_KEY, undefined);
    assert.equal(env.OPENAI_API_KEY, undefined);
    assert.equal(env.AI_PROVIDERS, "groq,gemini");
    assert.equal(env.GEMINI_BASE_URL, "http://mock");
  });
  test("user scope gets its own state and its own router", () => {
    resetStore();
    process.env.GROQ_API_KEY = "gsk_" + "s".repeat(40);
    const server = store();
    const keys = { gemini: GEM };
    aiScope.run({ scope: scopeOf(keys), keys }, () => {
      assert.notEqual(store(), server);
      const ids = getRouter().configured().map((p) => p.id);
      assert.deepEqual(ids, ["gemini"]);
    });
    assert.equal(store(), server);
    assert.ok(getRouter().configured().some((p) => p.id === "groq"));
  });
  test("withUserAI runs the handler in the user's scope only when the cookie is valid", async () => {
    const seen: (string | undefined)[] = [];
    const h = withUserAI(async () => { seen.push(aiScope.getStore()?.scope); return new Response("ok"); });
    await h(new Request("http://x/api", { headers: { cookie: `a=1; ${KEY_COOKIE}=${sealKeys({ gemini: GEM })}` } }));
    await h(new Request("http://x/api", { headers: { cookie: `${KEY_COOKIE}=forged` } }));
    await h(new Request("http://x/api"));
    assert.match(seen[0]!, /^user:/);
    assert.deepEqual(seen.slice(1), [undefined, undefined]);
    assert.deepEqual(readUserKeys(new Request("http://x", { headers: { cookie: `${KEY_COOKIE}=${sealKeys({ groq: GROQ })}` } })), { groq: GROQ });
  });
});

describe("real key check", () => {
  test("OpenRouter key is checked on the authenticated endpoint, not the public model list", async () => {
    const http = await import("node:http");
    const srv = http.createServer((req, res) => {
      if (req.url === "/or/models") { res.writeHead(200, { "content-type": "application/json" }); return res.end('{"data":[{"id":"m"}]}'); }
      const good = req.headers.authorization === "Bearer sk-or-v1-" + "g".repeat(64);
      res.writeHead(good ? 200 : 401, { "content-type": "application/json" });
      res.end(good ? '{"data":{"label":"x"}}' : '{"error":{"message":"No auth credentials found"}}');
    });
    await new Promise<void>((r) => srv.listen(0, r));
    const port = (srv.address() as { port: number }).port;
    process.env.OPENROUTER_BASE_URL = `http://127.0.0.1:${port}/or`;
    try {
      const check = (key: string) => aiScope.run({ scope: "t:" + key.slice(-3), keys: { openrouter: key } }, () => getRouter().checkKeys("openrouter"));
      const [bad] = await check("sk-or-v1-" + "b".repeat(64));
      const [good] = await check("sk-or-v1-" + "g".repeat(64));
      assert.equal(bad.ok, false);
      assert.equal(bad.kind, "auth");
      assert.equal(good.ok, true);
    } finally {
      delete process.env.OPENROUTER_BASE_URL;
      srv.close();
    }
  });
});
