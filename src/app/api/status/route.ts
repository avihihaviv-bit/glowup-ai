import { connection } from "next/server";
import { aiEnabled } from "@/lib/ai/server";
import { aiScope, getRouter } from "@/lib/ai/router";
import { withUserAI } from "@/lib/ai/userKeys";

async function handleGET(_req: Request) {
  await connection();
  const enabled = aiEnabled();
  let model: string | null = null;
  const router = getRouter();
  if (enabled) {
    const snap = router.snapshot();
    const p = snap.providers.find((x) => x.id === (snap.active ?? snap.primary));
    model = p ? `${p.label}${p.models?.balanced[0] ? ` · ${p.models.balanced[0]}` : ""}` : null;
  }
  return Response.json(
    {
      aiEnabled: enabled,
      // True when this device sent its own key(s): AI runs on the user's key, not the server's.
      ownKeys: Boolean(aiScope.getStore()),
      model,
      imageGen: Boolean(process.env.OPENAI_API_KEY),
      // Diagnostics: only WHICH providers have a key (never the key), the provider order and the deployed commit.
      keysSeen: router.cfg.providers.filter((p) => p.keys.length > 0).map((p) => p.id),
      health: router
        .snapshot()
        .providers.filter((p) => p.status !== "not_configured")
        .map((p) => ({ id: p.id, status: p.status, lastError: p.lastError ? { kind: p.lastError.kind, status: p.lastError.status ?? null } : null, success: p.success, requests: p.requests })),
      order: router.cfg.order,
      deployment: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? null,
      environment: process.env.VERCEL_ENV ?? null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const GET = withUserAI(handleGET);
