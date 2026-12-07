import "server-only";
import { loadConfig } from "./config";
import { ADAPTERS } from "./providers/registry";
import { AIRouter } from "./router";
import type { ProviderAdapter } from "./types";
import { aiScope, type UserKeyProvider, type UserKeys } from "./context";

export { RouterError, ProviderError } from "./errors";
export type { Part, Tier, Effort } from "./types";

export { aiScope, USER_KEY_PROVIDERS, type UserKeys, type UserKeyProvider } from "./context";

const G = globalThis as unknown as { __glowupRouter?: AIRouter; __glowupUserRouters?: Map<string, AIRouter> };
const DEFAULT_ORDER = ["anthropic", "gemini", "openrouter", "groq"];

function build(env: Record<string, string | undefined>) {
  const cfg = loadConfig(env);
  const adapters: Record<string, ProviderAdapter> = {};
  for (const p of cfg.providers) if (ADAPTERS[p.id]) adapters[p.id] = ADAPTERS[p.id](p);
  return new AIRouter(cfg, adapters);
}

/** Server env with every provider key removed and the user's own keys put in their place. */
export function userEnv(keys: UserKeys, env: Record<string, string | undefined> = process.env) {
  const out: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) if (!/_API_KEYS?$/.test(k)) out[k] = v;
  for (const [id, key] of Object.entries(keys)) if (key) out[`${id.toUpperCase()}_API_KEY`] = key;
  const base = (env.AI_PROVIDERS ?? "").split(/[\s,]+/).filter(Boolean);
  out.AI_PROVIDERS = [...new Set([...base, ...DEFAULT_ORDER])].filter((id) => keys[id as UserKeyProvider]).join(",");
  return out;
}

/**
 * The router for this request: the user's own-key router when the request carries user keys
 * (see withUserAI), otherwise the process-wide router built from server environment variables.
 */
export function getRouter(): AIRouter {
  const ctx = aiScope.getStore();
  if (ctx && Object.values(ctx.keys).some(Boolean)) {
    const m = (G.__glowupUserRouters ??= new Map());
    let r = m.get(ctx.scope);
    if (!r) {
      r = build(userEnv(ctx.keys));
      if (m.size >= 100) m.delete(m.keys().next().value!);
      m.set(ctx.scope, r);
    }
    return r;
  }
  if (!G.__glowupRouter) G.__glowupRouter = build(process.env);
  return G.__glowupRouter;
}
