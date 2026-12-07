import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { aiScope, USER_KEY_PROVIDERS, type UserKeyProvider, type UserKeys } from "./router";

/**
 * Bring-your-own-key: the user's AI keys live in an httpOnly cookie on their device (page scripts
 * cannot read it). The server decrypts it per request and uses it only for that request. It is never
 * written to server storage, never logged, and never returned to the browser (only a short fingerprint).
 */
export const KEY_COOKIE = "glowup_ai_keys";
const MAX_AGE = 60 * 60 * 24 * 365;

/** Format checks only (the real check is a free model-list call to the provider). */
export const KEY_FORMAT: Record<UserKeyProvider, RegExp> = {
  gemini: /^AIza[0-9A-Za-z_-]{30,60}$/,
  groq: /^gsk_[0-9A-Za-z]{20,80}$/,
  openrouter: /^sk-or-[0-9A-Za-z_-]{20,120}$/,
  anthropic: /^sk-ant-[0-9A-Za-z_-]{20,200}$/,
};

// With BYOK_SECRET set the cookie is real AES-256-GCM encryption; without it, it still is httpOnly but the
// encryption key is a fixed app constant (obfuscation only). Set BYOK_SECRET on any public deployment.
const secret = () => createHash("sha256").update(process.env.BYOK_SECRET || "glowup-ai-byok-v1").digest();

export function sealKeys(keys: UserKeys): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", secret(), iv);
  const body = Buffer.concat([c.update(JSON.stringify(keys), "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}

export function openKeys(sealed: string | undefined): UserKeys | null {
  if (!sealed) return null;
  try {
    const raw = Buffer.from(sealed, "base64url");
    const d = createDecipheriv("aes-256-gcm", secret(), raw.subarray(0, 12));
    d.setAuthTag(raw.subarray(12, 28));
    const obj = JSON.parse(Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8")) as Record<string, unknown>;
    const out: UserKeys = {};
    for (const p of USER_KEY_PROVIDERS) if (typeof obj[p] === "string" && KEY_FORMAT[p].test(obj[p] as string)) out[p] = obj[p] as string;
    return Object.keys(out).length ? out : null;
  } catch {
    return null; // tampered, old secret, or garbage: behave as if no keys
  }
}

function cookieValue(req: Request, name: string) {
  const header = req.headers.get("cookie") ?? "";
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim();
  }
  return undefined;
}

export const readUserKeys = (req: Request) => openKeys(cookieValue(req, KEY_COOKIE));

/** Short, non-reversible id for showing which key is saved. */
export const fingerprint = (key: string) => `${key.slice(0, 4)}…${createHash("sha256").update(key).digest("hex").slice(0, 6)}`;

export function scopeOf(keys: UserKeys) {
  return "user:" + createHash("sha256").update(JSON.stringify(USER_KEY_PROVIDERS.map((p) => keys[p] ?? ""))).digest("hex").slice(0, 16);
}

export function keyCookie(req: Request, keys: UserKeys | null) {
  const secure = new URL(req.url).protocol === "https:" || req.headers.get("x-forwarded-proto") === "https";
  const attrs = `Path=/api; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}`;
  return keys && Object.keys(keys).length ? `${KEY_COOKIE}=${sealKeys(keys)}; ${attrs}; Max-Age=${MAX_AGE}` : `${KEY_COOKIE}=; ${attrs}; Max-Age=0`;
}

/** Run a route handler with the caller's own keys (if any) as the AI scope. */
export function withUserAI<A extends unknown[]>(handler: (req: Request, ...rest: A) => Promise<Response>) {
  return (req: Request, ...rest: A): Promise<Response> => {
    const keys = readUserKeys(req);
    if (!keys) return handler(req, ...rest);
    return aiScope.run({ scope: scopeOf(keys), keys }, () => handler(req, ...rest));
  };
}
