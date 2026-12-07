import { AsyncLocalStorage } from "node:async_hooks";

/** Providers a user can bring their own key for. */
export const USER_KEY_PROVIDERS = ["gemini", "groq", "openrouter", "anthropic"] as const;
export type UserKeyProvider = (typeof USER_KEY_PROVIDERS)[number];
export type UserKeys = Partial<Record<UserKeyProvider, string>>;

/**
 * Per-request AI scope. When a request carries the user's own keys, the router and its health/usage
 * state live under that user's scope, so a bad user key never trips the server's providers (and the
 * server's keys are never used for that user).
 */
export const aiScope = new AsyncLocalStorage<{ scope: string; keys: UserKeys }>();
