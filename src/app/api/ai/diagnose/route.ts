import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { z } from "zod";
import { aiScope, getRouter, RouterError } from "@/lib/ai/router";
import type { ErrorKind } from "@/lib/ai/router/errors";
import { withUserAI } from "@/lib/ai/userKeys";

export const maxDuration = 120;

/**
 * Full AI self-test: for every configured provider, checks each key (free model-list call), the models
 * that would be used, one tiny text request and one tiny image request. Providers are tested one after
 * another, never in parallel. The answer contains key fingerprints and scrubbed errors only — never keys.
 */
function authorized(req: Request) {
  const token = process.env.AI_ADMIN_TOKEN;
  if (!token) return true;
  const a = Buffer.from(req.headers.get("x-admin-token") ?? "");
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

// 1×1 PNG: enough to tell whether the model accepts images at all.
const PIXEL = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const OWN_AUTH_HINT = "המפתח נדחה. צרו מפתח חדש אצל הספק והדביקו אותו שוב בהגדרות (בלי רווחים).";
const HINT: Partial<Record<ErrorKind, string>> = {
  auth: "המפתח נדחה. צרו מפתח חדש אצל הספק, הדביקו אותו ב-Vercel (בלי רווחים או מרכאות), ועשו Redeploy.",
  quota: "המכסה (בדרך כלל היומית) נגמרה. היא מתאפסת למחרת, או שאפשר להוסיף ספק נוסף.",
  rate_limit: "יותר מדי בקשות בדקה. זה עובר לבד תוך דקה.",
  model_unavailable: "המודל לא קיים בחשבון הזה. האפליקציה תנסה מודל אחר אוטומטית.",
  unsupported: "הבקשה גדולה מדי לתוכנית הזו.",
  network: "השרת לא הצליח להגיע לספק.",
  timeout: "הספק לא ענה בזמן.",
  overloaded: "הספק עמוס כרגע. נסו שוב בעוד כמה דקות.",
  server: "תקלה זמנית אצל הספק.",
  bad_request: "הספק דחה את מבנה הבקשה.",
  invalid_output: "המודל החזיר תשובה לא תקינה.",
  capability: "אין לספק הזה מודל שמתאים לבקשה.",
};

const lastRun = new Map<string, number>();

async function handlePOST(req: Request) {
  await connection();
  // Users may always test their own keys; testing the server's keys needs the admin token when one is set.
  const own = aiScope.getStore()?.scope;
  if (!own && !authorized(req)) return Response.json({ error: "נדרש קוד מנהל (AI_ADMIN_TOKEN)." }, { status: 401 });
  const scope = own ?? "server";
  if (Date.now() - (lastRun.get(scope) ?? 0) < 30_000) return Response.json({ error: "אפשר להריץ בדיקה מלאה פעם ב-30 שניות." }, { status: 429 });
  lastRun.set(scope, Date.now());
  if (lastRun.size > 500) lastRun.delete(lastRun.keys().next().value!);

  const router = getRouter();
  const configured = router.configured();
  const results = [];
  for (const p of configured) {
    router.reset(p.id); // a diagnosis should reach the provider, not a cached cooldown
    const keys = await router.checkKeys(p.id);
    const planned = keys.some((k) => k.ok) ? await router.plannedModels(p.id) : null;
    const test = async (vision: boolean) => {
      const start = Date.now();
      try {
        await router.generateObject({
          task: vision ? "diagnose-vision" : "diagnose-text",
          only: p.id,
          tier: "fast",
          effort: "low",
          system: 'Health check. Reply with the JSON object {"ok": true}.',
          parts: vision ? [{ type: "text", text: "ping (image attached)" }, { type: "image", mediaType: "image/png", data: PIXEL }] : [{ type: "text", text: "ping" }],
          schema: z.object({ ok: z.boolean() }),
        });
        return { ok: true, ms: Date.now() - start, model: router.snapshot().lastServed?.model ?? null };
      } catch (err) {
        const e = err as RouterError;
        const snap = router.snapshot().providers.find((x) => x.id === p.id);
        const fromProvider = e.attempts > 0 && snap?.lastError;
        const kind = (fromProvider ? snap.lastError!.kind : e.kind) as ErrorKind;
        return { ok: false, ms: Date.now() - start, kind, hint: (own && kind === "auth" ? OWN_AUTH_HINT : HINT[kind]) ?? e.message, detail: fromProvider ? snap.lastError!.message : e.message };
      }
    };
    const text = keys.some((k) => k.ok) ? await test(false) : null;
    const vision = keys.some((k) => k.ok) && planned?.vision.length ? await test(true) : null;
    results.push({
      id: p.id,
      label: p.label,
      keys: keys.map((k) => ({ ...k, hint: k.ok ? null : (own && k.kind === "auth" ? OWN_AUTH_HINT : HINT[k.kind!]) ?? null })),
      planned,
      text,
      vision,
    });
  }
  return Response.json(
    {
      at: new Date().toISOString(),
      deployment: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
      providers: results,
      summary: !configured.length
        ? "השרת לא רואה אף מפתח AI."
        : results.some((r) => r.text?.ok)
          ? results.some((r) => r.vision?.ok)
            ? "AI עובד, כולל ניתוח תמונות."
            : "AI עובד לטקסט, אבל אף ספק לא הצליח לנתח תמונה (סריקות פנים, מוצרים וארוחות יחזרו לדמו)."
          : "אף ספק לא עבד. ראו את ההסבר ליד כל ספק.",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const POST = withUserAI(handlePOST);
