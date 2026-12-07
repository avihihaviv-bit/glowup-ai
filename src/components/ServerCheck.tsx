"use client";
import { useEffect, useState } from "react";
import { Server, Stethoscope, CheckCircle2, XCircle } from "lucide-react";

type H = { id: string; status: string; lastError: { kind: string; status: number | null } | null; success: number; requests: number };
type S = { aiEnabled: boolean; keysSeen?: string[]; health?: H[]; order?: string[]; deployment?: string | null; environment?: string | null } | "noserver" | null;
const LABEL: Record<string, string> = { anthropic: "Anthropic", gemini: "Gemini", groq: "Groq", openrouter: "OpenRouter" };
const KIND: Record<string, string> = {
  auth: "המפתח לא תקין: צרו מפתח חדש והדביקו אותו בהגדרות (מפתח AI משלך), או ב-Vercel ואז Redeploy",
  rate_limit: "עומס או מגבלת קצב, ייפתח שוב בעוד דקה",
  quota: "המכסה החינמית להיום נגמרה",
  model_unavailable: "המודל לא זמין בחשבון",
  unsupported: "הבקשה גדולה מדי לתוכנית החינמית",
  network: "אין חיבור לספק",
  timeout: "הספק לא ענה בזמן",
  overloaded: "הספק עמוס",
  server: "שגיאה אצל הספק",
  invalid_output: "תשובה לא תקינה מהמודל",
  bad_request: "הבקשה נדחתה",
};

/** Shows what the server actually sees: which provider keys exist (never their values) and which version is deployed. */
export function ServerCheck() {
  const [s, setS] = useState<S>(null);
  useEffect(() => {
    fetch("/api/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : "noserver"))
      .then(setS)
      .catch(() => setS("noserver"));
  }, []);
  if (!s) return null;
  return (
    <div className="rounded-2xl border border-line bg-surface-2 p-3 text-xs text-muted">
      <div className="mb-1 flex items-center gap-1.5 font-semibold text-fg"><Server className="size-3.5" /> בדיקת שרת</div>
      {s === "noserver" ? (
        <p>אין כאן שרת: זו גרסת התצוגה (למשל הקישור של Claude), והיא תמיד במצב דמו. כדי להשתמש ב-AI פותחים את הכתובת של האתר ב-Vercel.</p>
      ) : (
        <ul className="space-y-0.5">
          <li>מפתחות שהשרת רואה: {s.keysSeen?.length ? s.keysSeen.map((k) => LABEL[k] ?? k).join(", ") : <b className="text-danger">אף אחד</b>}</li>
          {s.order && <li dir="ltr" className="text-start">AI_PROVIDERS: {s.order.join(", ")}</li>}
          {s.health?.map((h) => (
            <li key={h.id}>
              {LABEL[h.id] ?? h.id}:{" "}
              {h.lastError && h.success === 0 ? <b className="text-danger">{KIND[h.lastError.kind] ?? h.lastError.kind}</b> : h.success > 0 ? <span className="text-green">עובד ({h.success}/{h.requests} בקשות הצליחו)</span> : "עוד לא נבדק בבקשה אמיתית"}
            </li>
          ))}
          <li>גרסה: <code dir="ltr">{s.deployment ?? "local"}</code>{s.environment ? ` · ${s.environment}` : ""}</li>
          {!s.keysSeen?.length && s.environment && <li>אם הוספת מפתחות: ודא/י ששם המשתנה מדויק (למשל GEMINI_API_KEY), שהוא מסומן ל-{s.environment === "production" ? "Production" : s.environment}, ושעשית Redeploy אחרי השמירה.</li>}
        </ul>
      )}
      {s !== "noserver" && s.keysSeen && s.keysSeen.length > 0 && <Diagnose />}
    </div>
  );
}

type KeyR = { keyId: string; ok: boolean; models?: number; kind?: string; status?: number; detail?: string; hint?: string | null };
type TestR = { ok: boolean; ms: number; model?: string | null; kind?: string; hint?: string; detail?: string | null } | null;
type DiagR = { summary: string; deployment: string | null; providers: { id: string; label: string; keys: KeyR[]; planned: { listed: number | null; text: string[]; vision: string[] } | null; text: TestR; vision: TestR }[] };

function Line({ label, t }: { label: string; t: TestR }) {
  if (!t) return null;
  return (
    <li className="flex items-start gap-1.5">
      {t.ok ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-green" /> : <XCircle className="mt-0.5 size-3.5 shrink-0 text-danger" />}
      <span className="min-w-0">
        {label}: {t.ok ? <>עובד ({(t.ms / 1000).toFixed(1)} שנ׳{t.model ? <> · <code dir="ltr">{t.model}</code></> : null})</> : <b className="text-danger">{t.hint}</b>}
        {!t.ok && t.detail && <span dir="ltr" className="block break-words text-start text-[10px] text-dim">{t.detail}</span>}
      </span>
    </li>
  );
}

/** Runs a real end-to-end check on the server and explains each failure in plain words. */
function Diagnose() {
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState<DiagR | { error: string } | null>(null);
  async function run() {
    setBusy(true);
    setR(null);
    try {
      let token = "";
      try {
        token = sessionStorage.getItem("glowup-ai-admin-token") ?? "";
      } catch {}
      const res = await fetch("/api/ai/diagnose", { method: "POST", headers: { "x-admin-token": token } });
      setR(await res.json());
    } catch {
      setR({ error: "הבדיקה לא הגיעה לשרת." });
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-2 space-y-2 border-t border-line pt-2">
      <button type="button" onClick={run} disabled={busy} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-accent px-3 text-xs font-semibold text-white disabled:opacity-60">
        <Stethoscope className="size-3.5" /> {busy ? "בודק את כל הספקים… (עד דקה)" : "בדיקת AI מלאה"}
      </button>
      {r && "error" in r && <p className="text-danger">{r.error}</p>}
      {r && "providers" in r && (
        <div className="space-y-2">
          <p className="font-semibold text-fg">{r.summary}</p>
          {r.providers.map((p) => (
            <div key={p.id} className="rounded-xl bg-surface p-2">
              <div className="font-semibold text-fg">{LABEL[p.id] ?? p.label}</div>
              <ul className="space-y-1">
                {p.keys.map((k, i) => (
                  <li key={k.keyId} className="flex items-start gap-1.5">
                    {k.ok ? <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-green" /> : <XCircle className="mt-0.5 size-3.5 shrink-0 text-danger" />}
                    <span className="min-w-0">
                      מפתח {i + 1} <code dir="ltr">({k.keyId})</code>: {k.ok ? `תקין${k.models ? ` · ${k.models} מודלים בחשבון` : ""}` : <b className="text-danger">{k.hint ?? k.kind}</b>}
                      {!k.ok && k.detail && <span dir="ltr" className="block break-words text-start text-[10px] text-dim">{k.detail}</span>}
                    </span>
                  </li>
                ))}
                {p.planned && (
                  <li className="text-dim">
                    מודלים: <code dir="ltr">{p.planned.text.slice(0, 2).join(", ") || "—"}</code>
                    {" · "}תמונות: <code dir="ltr">{p.planned.vision.slice(0, 2).join(", ") || "אין"}</code>
                  </li>
                )}
                <Line label="בקשת טקסט" t={p.text} />
                <Line label="ניתוח תמונה" t={p.vision} />
              </ul>
            </div>
          ))}
          <p className="text-[10px] text-dim">אפשר לצלם את המסך הזה ולשלוח לי. לא מוצגים כאן מפתחות, רק טביעת אצבע קצרה שלהם.</p>
        </div>
      )}
    </div>
  );
}
