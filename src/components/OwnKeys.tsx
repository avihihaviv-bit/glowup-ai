"use client";
import { useEffect, useState } from "react";
import { KeyRound, Trash2, ExternalLink, ShieldCheck, Check } from "lucide-react";
import { refreshAIStatus } from "@/lib/api";
import { Badge, Button, ErrorBox, Field, Select } from "@/components/ui";

type Provider = "gemini" | "groq" | "openrouter" | "anthropic";
const PROVIDERS: { id: Provider; label: string; note: string; url: string; placeholder: string }[] = [
  { id: "gemini", label: "Google Gemini", note: "מומלץ: יש מסלול חינמי, וכולל ניתוח תמונות", url: "https://aistudio.google.com/apikey", placeholder: "AIza…" },
  { id: "groq", label: "Groq", note: "חינמי ומהיר לטקסט (מאמן, תוכניות). תמונות: מוגבל", url: "https://console.groq.com/keys", placeholder: "gsk_…" },
  { id: "openrouter", label: "OpenRouter", note: "גישה לכמה מודלים עם מפתח אחד", url: "https://openrouter.ai/keys", placeholder: "sk-or-…" },
  { id: "anthropic", label: "Anthropic Claude", note: "בתשלום לפי שימוש", url: "https://console.anthropic.com/settings/keys", placeholder: "sk-ant-…" },
];
const LABEL = Object.fromEntries(PROVIDERS.map((p) => [p.id, p.label])) as Record<Provider, string>;

type Saved = { id: Provider; fingerprint: string };

/**
 * Bring your own AI key. The key goes once to this app's server, which checks it with the provider and
 * stores it in an httpOnly cookie on this device. Page scripts (and this component) never read it back.
 */
export function OwnKeys() {
  const [saved, setSaved] = useState<Saved[] | null>(null);
  const [provider, setProvider] = useState<Provider>("gemini");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [noServer, setNoServer] = useState(false);
  const meta = PROVIDERS.find((p) => p.id === provider)!;

  useEffect(() => {
    fetch("/api/ai/keys", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setSaved(Array.isArray(d.keys) ? d.keys : []))
      .catch(() => {
        setSaved([]);
        setNoServer(true); // static preview (no app server): keys can't be used here
      });
  }, []);

  async function save() {
    setBusy(true);
    setErr(null);
    setOk(null);
    try {
      const r = await fetch("/api/ai/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, key: key.trim() }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `שגיאה (${r.status})`);
      setSaved(d.keys);
      setKey("");
      setOk(d.note ?? `המפתח של ${meta.label} נבדק ונשמר. ה-AI פועל עכשיו על המפתח שלך.`);
      refreshAIStatus();
    } catch (e) {
      setErr((e as Error).message === "Failed to fetch" ? "אין חיבור לשרת של האפליקציה." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(p?: Provider) {
    setErr(null);
    setOk(null);
    const r = await fetch(`/api/ai/keys${p ? `?provider=${p}` : ""}`, { method: "DELETE" }).catch(() => null);
    const d = await r?.json().catch(() => ({}));
    if (!r?.ok) return setErr("המחיקה נכשלה. נסו שוב.");
    setSaved(d.keys ?? []);
    refreshAIStatus();
  }

  return (
    <div className="space-y-3 rounded-2xl border border-line p-3" data-testid="own-keys">
      <div className="flex items-center gap-2 text-sm font-semibold"><KeyRound className="size-4 text-accent" /> מפתח AI משלך</div>
      <p className="text-xs text-muted">אפשר להפעיל AI בלי Vercel: יוצרים מפתח אצל אחד הספקים ומדביקים כאן. כשיש מפתח משלך, האפליקציה משתמשת רק בו.</p>

      {saved && saved.length > 0 && (
        <ul className="space-y-1.5" data-testid="saved-keys">
          {saved.map((k) => (
            <li key={k.id} className="flex items-center justify-between gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm">
              <span className="min-w-0"><Badge tone="green"><Check className="me-1 inline size-3" />פעיל</Badge> <b>{LABEL[k.id]}</b> <code dir="ltr" className="text-xs text-dim">{k.fingerprint}</code></span>
              <button type="button" aria-label={`מחיקת המפתח של ${LABEL[k.id]}`} onClick={() => remove(k.id)} className="grid size-9 shrink-0 place-items-center rounded-xl text-dim hover:bg-surface-3"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      )}

      {noServer && <p className="rounded-xl bg-warn-bg p-2.5 text-xs text-warn">בגרסת התצוגה הזו אין שרת, לכן אי אפשר להוסיף מפתח. פתחו את האתר עצמו (למשל בכתובת של Vercel) והוסיפו את המפתח שם.</p>}
      <div className="grid gap-2 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]">
        <Field label="ספק">
          <Select value={provider} onChange={(e) => { setProvider(e.target.value as Provider); setErr(null); }}>
            {PROVIDERS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
          </Select>
        </Field>
        <Field label="מפתח API" hint={meta.note}>
          <input id="own-key" type="password" dir="ltr" autoComplete="off" autoCapitalize="off" spellCheck={false} value={key} onChange={(e) => setKey(e.target.value)} placeholder={meta.placeholder} className="h-11 w-full rounded-xl border border-line bg-surface px-3 text-sm" />
        </Field>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button loading={busy} disabled={noServer || key.trim().length < 10} onClick={save}>בדיקה ושמירה</Button>
        <a href={meta.url} target="_blank" rel="noreferrer noopener" className="inline-flex min-h-10 items-center gap-1 text-sm text-accent underline-offset-2 hover:underline">איך מקבלים מפתח ל-{meta.label}<ExternalLink className="size-3.5" /></a>
      </div>
      {err && <ErrorBox message={err} />}
      {ok && <p className="rounded-xl bg-green-soft p-2.5 text-sm text-green" role="status">{ok}</p>}
      <p className="flex items-start gap-1.5 text-[11px] text-dim">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-green" />
        המפתח נשמר רק במכשיר הזה, בעוגייה מאובטחת שקוד הדף לא יכול לקרוא. הוא נשלח רק לשרת של האפליקציה כדי לפנות לספק, לא נשמר בשרת ולא נרשם ביומנים. התמונות והנתונים נשלחים לספק שבחרת לפי תנאי הפרטיות שלו. השימוש נספר במכסה של המפתח שלך.
      </p>
      {saved && saved.length > 1 && <Button size="sm" variant="secondary" onClick={() => remove()}>מחיקת כל המפתחות</Button>}
    </div>
  );
}
