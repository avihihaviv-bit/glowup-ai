"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Sun, Camera, Check, TrendingDown, TrendingUp, Minus, Info, Play, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { postJSON, profileContext, useAIStatus } from "@/lib/api";
import { blobToBase64, deleteImage, saveImage } from "@/lib/images";
import type { FaceCheck } from "@/lib/life";
import type { FaceCheckResult } from "@/lib/schemas";
import { facePatterns, selfScore, yesterdayMealFactors } from "@/lib/faceCheck";
import { suggestRoutine } from "@/data/routines";
import { addDays, cn, dateKey, heDate, lastNDays, uid } from "@/lib/utils";
import { Badge, Button, Card, ErrorBox, PageHeader, SectionTitle, Spinner } from "@/components/ui";
import { ImageUploader } from "@/components/ImageUploader";
import { StoredImage } from "@/components/StoredImage";
import { TrendArea } from "@/components/charts";
import { SourceLinks } from "@/components/SourceLinks";

const LEVELS = ["בכלל לא", "קצת", "בינוני", "די הרבה", "הרבה"];
const nowTime = () => new Date().toTimeString().slice(0, 5);

function Scale({ label, value, onChange, testid }: { label: string; value: number; onChange: (n: number) => void; testid: string }) {
  return (
    <div className="space-y-1.5">
      <div className="text-sm font-semibold">{label}</div>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={label} data-testid={testid}>
        {LEVELS.map((l, i) => (
          <button key={l} type="button" role="radio" aria-checked={value === i} onClick={() => onChange(i)} className={cn("min-h-11 rounded-xl border px-1 text-xs", value === i ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line text-muted")}>
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}

export default function FaceCheckPage() {
  const today = dateKey();
  const checks = useStore((s) => s.faceChecks);
  const todayCheck = checks.find((c) => c.date === today);
  const sorted = useMemo(() => [...checks].sort((a, b) => a.date.localeCompare(b.date)), [checks]);
  const baseline = sorted[0];
  const [editing, setEditing] = useState(false);
  const showForm = !todayCheck || editing;

  const trend = lastNDays(30).map((d) => {
    const c = checks.find((x) => x.date === d);
    return { label: d.slice(8, 10) + "/" + d.slice(5, 7), value: c ? selfScore(c) : null };
  });
  const patterns = facePatterns(checks);
  const suggestion = suggestRoutine(todayCheck, new Date().getHours());
  const photos = sorted.filter((c) => c.photoId);

  return (
    <div className="space-y-6">
      <PageHeader title="בדיקת בוקר לנפיחות" subtitle="דקה בבוקר: איך הפנים מרגישות, מה היה אתמול, ומה עוזר לך. מעקב אחרי נפיחות זמנית בלבד, בלי ציוני מראה." icon={<Sun className="size-5" />} />

      {showForm ? (
        <CheckForm existing={todayCheck} onSaved={() => setEditing(false)} />
      ) : (
        <Card className="space-y-3 bg-gradient-to-br from-white to-accent-soft" data-testid="today-check">
          <SectionTitle action={<Button size="sm" variant="secondary" onClick={() => setEditing(true)}>עדכון</Button>}>הבדיקה של היום</SectionTitle>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge tone="accent">נפיחות {selfScore(todayCheck)}/10</Badge>
            <Badge>פנים: {LEVELS[todayCheck.face]}</Badge>
            <Badge>מתחת לעיניים: {LEVELS[todayCheck.underEye]}</Badge>
            {todayCheck.ai?.source === "ai" && todayCheck.ai.photoUsable && <Badge tone="warn">הערכת AI מהתמונה: {todayCheck.ai.puffiness}/10</Badge>}
          </div>
          {baseline && baseline.id !== todayCheck.id && <Compare base={baseline} now={todayCheck} />}
          {todayCheck.ai?.note && <p className="text-sm text-muted">{todayCheck.ai.note}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white/70 p-3">
            <div className="min-w-0 text-sm">
              <div className="font-semibold">מומלץ: {suggestion.title}</div>
              <div className="text-xs text-muted">{todayCheck.routineDone ? "בוצעה שגרה היום ✓" : suggestion.goal}</div>
            </div>
            <Link href="/face-routines" className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-white"><Play className="size-4" /> לשגרות</Link>
          </div>
        </Card>
      )}

      <Card className="space-y-2">
        <SectionTitle>מגמה, 30 יום</SectionTitle>
        {checks.length ? <TrendArea data={trend} unit="/10" /> : <p className="text-sm text-muted">עוד אין בדיקות. אחרי כמה בקרים תראו כאן מגמה.</p>}
        <p className="text-[11px] text-dim">ציון 0-10 מהדירוג העצמי שלך, כדי שכל הבקרים יהיו באותו סולם. הערכת ה-AI מהתמונה מוצגת בנפרד; תאורה, זווית ושעה משפיעות עליה, אז כדאי לצלם באותו מקום ובאותה שעה.</p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>דפוסים אצלך</SectionTitle>
        {patterns.length ? (
          <ul className="space-y-2" data-testid="patterns">
            {patterns.map((p) => {
              const diff = Math.round((p.withAvg - p.withoutAvg) * 10) / 10;
              return (
                <li key={p.key} className="flex items-center justify-between gap-2 rounded-2xl bg-surface-2 p-3 text-sm">
                  <span className="min-w-0">{p.label}</span>
                  <span className={cn("shrink-0 font-semibold tabular-nums", diff > 0.4 ? "text-warn" : "text-muted")}>{p.withAvg} מול {p.withoutAvg} ({p.nWith}/{p.nWithout} בקרים)</span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted">צריך לפחות 3 בקרים עם הגורם ו-3 בלעדיו כדי להשוות. ממשיכים לתעד.</p>
        )}
        <p className="flex items-start gap-1.5 text-xs text-dim"><Info className="mt-0.5 size-3.5 shrink-0" />זה דפוס ביומן שלך, לא הוכחה לסיבה. נפיחות בוקר נובעת לרוב משינה, מלח, אלכוהול ושכיבה, ובדרך כלל יורדת תוך כמה שעות. נפיחות חד-צדדית, עם כאב, אדמומיות או שלא עוברת: לפנות לרופא.</p>
        <SourceLinks keys={["mayoBagsCauses", "nhsSalt"]} />
      </Card>

      {photos.length >= 2 && (
        <Card className="space-y-3">
          <SectionTitle>תמונה ראשונה מול אחרונה</SectionTitle>
          <div className="grid grid-cols-2 gap-3">
            {[photos[0], photos[photos.length - 1]].map((c) => (
              <figure key={c.id} className="space-y-1">
                <StoredImage imageId={c.photoId} alt={`בדיקה ${c.date}`} className="aspect-[4/5] w-full rounded-2xl object-cover" />
                <figcaption className="text-center text-xs text-muted">{heDate(c.date)} · {selfScore(c)}/10</figcaption>
              </figure>
            ))}
          </div>
        </Card>
      )}

      {sorted.length > 0 && (
        <Card className="space-y-2">
          <SectionTitle>היסטוריה</SectionTitle>
          <ul className="divide-y divide-line">
            {[...sorted].reverse().slice(0, 30).map((c) => (
              <li key={c.id} className="flex items-center gap-3 py-2 text-sm">
                {c.photoId ? <StoredImage imageId={c.photoId} alt="" className="size-10 shrink-0 rounded-xl object-cover" /> : <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-xs text-dim">—</div>}
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{heDate(c.date)}</div>
                  <div className="truncate text-xs text-muted">
                    {[typeof c.factors.sleepH === "number" && `${c.factors.sleepH} ש׳ שינה`, c.factors.salty && "מלוח", c.factors.alcohol && "אלכוהול", c.factors.lateMeal && "אוכל מאוחר", c.factors.workout && "אימון", c.factors.cried && "בכי", c.routineDone && "שגרה ✓"].filter(Boolean).join(" · ") || "בלי גורמים מסומנים"}
                  </div>
                </div>
                <Badge>{selfScore(c)}/10</Badge>
                <button type="button" aria-label="מחיקת בדיקה" className="grid size-9 place-items-center rounded-xl text-dim hover:bg-surface-2" onClick={() => { deleteImage(c.photoId); useStore.getState().patch((s) => ({ faceChecks: s.faceChecks.filter((x) => x.id !== c.id) })); }}><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

function Compare({ base, now }: { base: FaceCheck; now: FaceCheck }) {
  const d = Math.round((selfScore(now) - selfScore(base)) * 10) / 10;
  const Icon = d < -0.4 ? TrendingDown : d > 0.4 ? TrendingUp : Minus;
  return (
    <p className="flex items-center gap-1.5 text-sm" data-testid="baseline-compare">
      <Icon className={cn("size-4", d < -0.4 ? "text-green" : d > 0.4 ? "text-warn" : "text-muted")} />
      לעומת הבדיקה הראשונה ({heDate(base.date)}): {d === 0 ? "אותו דבר" : d < 0 ? `${Math.abs(d)} פחות` : `${d} יותר`}
    </p>
  );
}

function CheckForm({ existing, onSaved }: { existing?: FaceCheck; onSaved: () => void }) {
  const ai = useAIStatus();
  const today = dateKey();
  const s = useStore.getState();
  const fromMeals = yesterdayMealFactors(s.meals, addDays(today, -1));
  const sleepAuto = s.sleepLog[today]?.hours ?? s.checkins[today]?.sleepHours;
  const workedOut = s.workouts.some((w) => w.date === addDays(today, -1));
  const [face, setFace] = useState(existing?.face ?? 1);
  const [underEye, setUnderEye] = useState(existing?.underEye ?? 1);
  const [sleepH, setSleepH] = useState<string>(String(existing?.factors.sleepH ?? sleepAuto ?? ""));
  const [f, setF] = useState(existing?.factors ?? { salty: fromMeals.salty, alcohol: false, lateMeal: fromMeals.lateMeal, workout: workedOut, cried: false });
  const [img, setImg] = useState<Blob | null>(null);
  const [est, setEst] = useState<FaceCheckResult | null>(existing?.ai?.source === "ai" ? existing.ai : null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function analyze() {
    if (!img) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await postJSON<{ result: FaceCheckResult }>("/api/face-check", { image: { mediaType: "image/jpeg", data: await blobToBase64(img) }, profile: profileContext(useStore.getState().profile) });
      setEst(res.result);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    const photoId = img ? await saveImage(img) : existing?.photoId;
    if (img && existing?.photoId) deleteImage(existing.photoId);
    const h = parseFloat(sleepH);
    const rec: FaceCheck = {
      id: existing?.id ?? uid("fc"),
      date: today,
      time: existing?.time ?? nowTime(),
      face,
      underEye,
      photoId,
      ai: est ? { ...est, source: "ai" } : undefined,
      factors: { ...f, sleepH: Number.isFinite(h) && h > 0 && h < 24 ? h : undefined },
      routineDone: existing?.routineDone,
    };
    useStore.getState().patch((st) => ({ faceChecks: [...st.faceChecks.filter((c) => c.date !== today), rec] }));
    onSaved();
  }

  const toggles: { k: keyof typeof f; label: string; auto?: boolean }[] = [
    { k: "salty", label: "אכלתי מלוח אתמול", auto: fromMeals.salty },
    { k: "lateMeal", label: "ארוחה אחרי 21:00", auto: fromMeals.lateMeal },
    { k: "alcohol", label: "אלכוהול אתמול" },
    { k: "workout", label: "התאמנתי אתמול", auto: workedOut },
    { k: "cried", label: "בכיתי / עיניים עייפות" },
  ];

  return (
    <Card className="space-y-4" data-testid="face-check-form">
      <SectionTitle>{existing ? "עדכון הבדיקה של היום" : "איך הפנים הבוקר?"}</SectionTitle>
      <Scale label="נפיחות בפנים ובלחיים" value={face} onChange={setFace} testid="scale-face" />
      <Scale label="נפיחות מתחת לעיניים" value={underEye} onChange={setUnderEye} testid="scale-eyes" />

      <div className="space-y-2">
        <div className="text-sm font-semibold">מה היה אתמול?</div>
        <label className="flex items-center gap-2 text-sm">
          שעות שינה
          <input id="fc-sleep" inputMode="decimal" value={sleepH} onChange={(e) => setSleepH(e.target.value)} className="h-10 w-20 rounded-xl border border-line bg-surface px-2 text-center" placeholder="7" />
          {sleepAuto !== undefined && <span className="text-xs text-dim">(מיומן השינה)</span>}
        </label>
        <div className="flex flex-wrap gap-2">
          {toggles.map((t) => (
            <button key={t.k} type="button" aria-pressed={Boolean(f[t.k])} onClick={() => setF((x) => ({ ...x, [t.k]: !x[t.k] }))} className={cn("min-h-10 rounded-full border px-3 text-sm", f[t.k] ? "border-accent bg-accent-soft text-accent" : "border-line text-muted")}>
              {f[t.k] && <Check className="me-1 inline size-3.5" />}{t.label}{t.auto ? " ·מהיומן" : ""}
            </button>
          ))}
        </div>
      </div>

      <details className="rounded-2xl border border-line p-3">
        <summary className="flex cursor-pointer items-center gap-2 text-sm font-semibold"><Camera className="size-4 text-accent" /> תמונת בוקר (לא חובה)</summary>
        <div className="mt-3 space-y-3">
          <ImageUploader value={img} onChange={(b) => { setImg(b); setEst(null); }} hint="פנים ישר למצלמה, באותו מקום ואור כל בוקר" />
          <p className="text-[11px] text-dim">התמונה נשמרת רק במכשיר. הערכת AI (אם מחובר) נשלחת לשרת לניתוח ולא נשמרת שם.</p>
          {img && ai.aiEnabled && <Button variant="secondary" className="w-full" loading={busy} onClick={analyze}>הערכת נפיחות מהתמונה</Button>}
          {img && !ai.loading && !ai.aiEnabled && <p className="rounded-2xl bg-warn-bg p-3 text-xs text-warn">הערכה מתמונה דורשת AI מחובר. התמונה עדיין תישמר להשוואה.</p>}
          {busy && <Spinner label="מעריכים…" />}
          {err && <ErrorBox message={err} />}
          {est && (
            <div className="space-y-1 rounded-2xl border border-warn/30 bg-warn/5 p-3 text-sm" data-testid="ai-estimate">
              <Badge tone="warn">הערכה בלבד</Badge>
              {est.photoUsable ? (
                <>
                  <p className="font-semibold">נפיחות נראית: {est.puffiness}/10 · עיניים {est.underEye}/3 · לחיים {est.cheeks}/3 · קו לסת {est.jaw}/3</p>
                  <p className="text-muted">{est.note}</p>
                </>
              ) : (
                <p className="text-muted">התמונה לא מספיק ברורה להערכה. {est.note}</p>
              )}
              {est.lighting && <p className="text-xs text-dim">{est.lighting}</p>}
            </div>
          )}
        </div>
      </details>

      <Button className="w-full" icon={<Check className="size-4" />} onClick={save}>שמירת הבדיקה</Button>
    </Card>
  );
}
