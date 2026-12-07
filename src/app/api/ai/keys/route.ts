import { connection } from "next/server";
import { z } from "zod";
import { aiScope, getRouter, USER_KEY_PROVIDERS, type UserKeys } from "@/lib/ai/router";
import { fingerprint, keyCookie, KEY_FORMAT, readUserKeys, scopeOf } from "@/lib/ai/userKeys";

/**
 * The user's own AI keys (bring your own key).
 *  GET    -> which providers have a saved key, with a fingerprint only (never the key)
 *  POST   -> {provider, key}: format check + one free model-list call to the provider, then saved in an
 *            httpOnly cookie on this device
 *  DELETE -> ?provider=gemini removes one key, no parameter removes all
 */
const noStore = { "Cache-Control": "no-store" };
const list = (keys: UserKeys | null) => USER_KEY_PROVIDERS.filter((p) => keys?.[p]).map((p) => ({ id: p, fingerprint: fingerprint(keys![p]!) }));

/** Only this site's own pages may change keys (blocks cross-site form posts). */
function sameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return true;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  await connection();
  return Response.json({ keys: list(readUserKeys(req)) }, { headers: noStore });
}

const Body = z.object({ provider: z.enum(USER_KEY_PROVIDERS), key: z.string().trim().min(10).max(300) });
const tries = new Map<string, number[]>();
let allTries: number[] = [];

export async function POST(req: Request) {
  await connection();
  if (!sameOrigin(req)) return Response.json({ error: "בקשה לא מורשית" }, { status: 403 });
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return Response.json({ error: "בקשה לא תקינה" }, { status: 400 });
  }
  const key = body.key.replace(/^["']|["']$/g, "");
  if (!KEY_FORMAT[body.provider].test(key)) return Response.json({ error: "המפתח לא נראה כמו מפתח של הספק שבחרתם. בדקו שהעתקתם אותו במלואו, בלי רווחים." }, { status: 400 });

  // A check is a real (free) request to the provider: at most 6 per minute per client and 60 per minute
  // per server instance. The client is the platform-set IP (x-real-ip on Vercel), else the last proxy hop,
  // never the client-controlled first X-Forwarded-For entry.
  const xff = (req.headers.get("x-forwarded-for") ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  const who = req.headers.get("x-real-ip") ?? xff[xff.length - 1] ?? "local";
  const now = Date.now();
  const recent = (tries.get(who) ?? []).filter((t) => now - t < 60_000);
  allTries = allTries.filter((t) => now - t < 60_000);
  if (recent.length >= 6 || allTries.length >= 60) return Response.json({ error: "יותר מדי ניסיונות. נסו שוב בעוד דקה." }, { status: 429 });
  tries.set(who, [...recent, now]);
  allTries.push(now);
  if (tries.size > 1000) tries.delete(tries.keys().next().value!);

  const one: UserKeys = { [body.provider]: key };
  const [check] = await aiScope.run({ scope: scopeOf(one), keys: one }, () => getRouter().checkKeys(body.provider));
  // A rate limit / quota answer still proves the key itself is valid.
  const valid = check?.ok || (check && (check.kind === "rate_limit" || check.kind === "quota"));
  if (!valid) {
    const msg = check?.kind === "auth" ? "הספק דחה את המפתח. צרו מפתח חדש והדביקו אותו שוב." : check?.kind === "network" || check?.kind === "timeout" ? "לא הצלחנו להגיע לספק כדי לבדוק את המפתח. נסו שוב." : "המפתח לא עבר בדיקה אצל הספק.";
    return Response.json({ error: msg, kind: check?.kind ?? null }, { status: 400 });
  }
  const keys: UserKeys = { ...(readUserKeys(req) ?? {}), [body.provider]: key };
  return Response.json(
    { ok: true, keys: list(keys), models: check?.models ?? null, note: check?.ok ? null : "המפתח תקין, אבל המכסה שלו כרגע מלאה." },
    { headers: { ...noStore, "Set-Cookie": keyCookie(req, keys) } },
  );
}

export async function DELETE(req: Request) {
  await connection();
  if (!sameOrigin(req)) return Response.json({ error: "בקשה לא מורשית" }, { status: 403 });
  const p = new URL(req.url).searchParams.get("provider");
  const keys = { ...(readUserKeys(req) ?? {}) };
  if (p && (USER_KEY_PROVIDERS as readonly string[]).includes(p)) delete keys[p as keyof UserKeys];
  const left = p ? keys : null;
  return Response.json({ ok: true, keys: list(left) }, { headers: { ...noStore, "Set-Cookie": keyCookie(req, left) } });
}
