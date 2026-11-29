"use client";
import { useEffect, useRef, useState } from "react";
import { MessageCircleHeart, Mic, Trophy, Eye, Send, Check, Shuffle, Play, Square, Trash2, Star } from "lucide-react";
import { useStore } from "@/lib/store";
import { streamCoach, useAIStatus } from "@/lib/api";
import { cn, dateKey, heDate, heDayShort, lastNDays, parseKey, uid } from "@/lib/utils";
import { Badge, Button, Card, Chip, Field, Input, SectionTitle, Textarea } from "@/components/ui";
import { ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, ProgressChart, Scale, Stat, TodayActions } from "@/components/life/ModuleKit";

const CHALLENGES = [
  { id: "c1", level: 1, title: "לומר ״בוקר טוב״ למישהו שלא מדבר איתו בדרך כלל" },
  { id: "c2", level: 1, title: "לשאול מוכר/ת שאלה על מוצר" },
  { id: "c3", level: 1, title: "לתת מחמאה כנה לחבר/ה" },
  { id: "c4", level: 1, title: "ללכת 5 דקות בהליכה זקופה, כתפיים לאחור" },
  { id: "c5", level: 1, title: "לשמור קשר עין בזמן שמזמינים משהו" },
  { id: "c6", level: 2, title: "לשאול שאלה בכיתה או בפגישה" },
  { id: "c7", level: 2, title: "להתחיל שיחה קצרה עם מישהו חדש" },
  { id: "c8", level: 2, title: "לומר ״לא״ בנימוס לבקשה שלא מתאימה לך" },
  { id: "c9", level: 2, title: "להציע רעיון בקבוצה" },
  { id: "c10", level: 2, title: "להתקשר במקום לשלוח הודעה" },
  { id: "c11", level: 3, title: "להציג משהו מול קבוצה קטנה (2-3 דקות)" },
  { id: "c12", level: 3, title: "להצטרף לפעילות או חוג חדש" },
  { id: "c13", level: 3, title: "לבקש משוב ממישהו ולהקשיב בלי להתגונן" },
  { id: "c14", level: 3, title: "להזמין מישהו לפעילות משותפת" },
  { id: "c15", level: 3, title: "לדבר דקה על נושא שאוהבים מול חברים" },
];

const SCENARIOS = [
  { id: "new", title: "פתיחת שיחה עם מישהו חדש", openers: ["היי, אני ___. אתה/את גם ב___?", "איך הגעת לכאן?", "ראיתי ש___, איך זה?"], follow: ["מה הכי אהבת בזה?", "איך התחלת עם זה?"] },
  { id: "ask", title: "לבקש משהו ממורה או ממנהל/ת", openers: ["יש לך רגע? רציתי לשאול לגבי ___", "אשמח לעזרה עם ___, כי ___"], follow: ["מה הדרך הכי טובה להתקדם?", "תודה, אחזור אליך עד ___"] },
  { id: "interview", title: "להציג את עצמי בראיון", openers: ["אני ___, ואני ___", "מה שמעניין אותי בתפקיד הוא ___"], follow: ["דוגמה מהניסיון שלי: ___", "מה הצעד הבא בתהליך?"] },
  { id: "no", title: "לומר ״לא״ בנימוס", openers: ["תודה שחשבת עליי, אבל הפעם אני לא יכול/ה", "אני לא אצליח, אולי ___ במקום?"], follow: ["משפט קצר, בלי התנצלויות ארוכות"] },
  { id: "date", title: "שיחה בפגישה ראשונה", openers: ["מה עשית השבוע שנהנית ממנו?", "מה הדבר האחרון שגרם לך לצחוק?"], follow: ["להקשיב ולשאול על מה שהם אמרו", "לשתף משהו קטן על עצמך"] },
];

const TOPICS = ["המקום הכי יפה שהייתי בו", "תחביב שאני אוהב/ת", "סרט או סדרה שהמלצתי עליהם", "משהו שלמדתי השנה", "אוכל שהייתי אוכל/ת כל יום", "מה הייתי עושה עם יום חופש", "אדם שמעורר בי השראה", "כישרון שהייתי רוצה ללמוד"];

const BODY = [
  { title: "יציבה", text: "כתפיים לאחור וראש מעל הכתפיים. יציבה פתוחה משדרת ביטחון ומשנה גם את התחושה." },
  { title: "קשר עין", text: "מסתכלים בעיניים 3-5 שניות, מסיטים לרגע וחוזרים. בשיחה עם כמה אנשים: לעבור ביניהם." },
  { title: "קצב דיבור", text: "לדבר מעט לאט מהרגיל ולהשאיר הפסקות קצרות. הפסקה נשמעת בטוחה יותר מ״אממ״." },
  { title: "ידיים", text: "ידיים גלויות ותנועות רגועות. לא חייבים לדעת מה לעשות איתן כל הזמן." },
  { title: "חיוך", text: "חיוך אמיתי בפתיחה ובסיום. לא צריך לחייך כל הזמן." },
];

export default function ConfidencePage() {
  const practice = useStore((s) => s.practice);
  const done = useStore((s) => s.confidenceDone);
  const days = lastNDays(14);
  return (
    <div className="space-y-5">
      <ModuleHero id="confidence" stat={<div className="grid grid-cols-3 gap-2"><Stat label="אתגרים שהושלמו" value={Object.keys(done).length} sub={`מתוך ${CHALLENGES.length}`} /><Stat label="תרגולים השבוע" value={practice.filter((p) => lastNDays(7).includes(p.date)).length} /><Stat label="רמה" value={Object.keys(done).length >= 10 ? 3 : Object.keys(done).length >= 5 ? 2 : 1} /></div>} />
      <ModuleTabs
        tabs={[
          { id: "today", label: "היום", content: <div className="grid gap-4 lg:grid-cols-2"><DailyActivity /><div className="space-y-4"><TodayActions id="confidence" /><Wins /></div></div> },
          { id: "challenges", label: "אתגרים", content: <Challenges /> },
          { id: "talk", label: "תרגול שיחה", content: <Conversation /> },
          { id: "speak", label: "דיבור מול קהל", content: <Speaking /> },
          { id: "body", label: "שפת גוף וקשר עין", content: <Body /> },
          { id: "progress", label: "התקדמות", content: <ProgressChart title="תרגולים ביום" unit="" data={days.map((d) => ({ label: heDayShort(d), value: practice.filter((p) => p.date === d).length + Object.values(done).filter((x) => x === d).length }))} /> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="confidence" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="confidence" /> },
          { id: "ai", label: "המלצה אישית", content: <ModuleAI id="confidence" prompts={["אני מתבייש/ת לדבר בכיתה", "איך להתחיל שיחה בלי להיות מביך?"]} /> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="confidence" /> },
        ]}
      />
    </div>
  );
}

function logPractice(kind: "conversation" | "speaking" | "eye-contact" | "challenge", minutes: number, rating?: number, note?: string) {
  const today = dateKey();
  useStore.getState().patch((s) => ({ practice: [{ id: uid("pr"), date: today, kind, minutes, rating, note }, ...s.practice].slice(0, 1000), moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), kind === "speaking" ? "confidence:practice" : "confidence:challenge"])] } }));
}

function DailyActivity() {
  const done = useStore((s) => s.confidenceDone);
  const patch = useStore((s) => s.patch);
  const today = dateKey();
  const level = Object.keys(done).length >= 10 ? 3 : Object.keys(done).length >= 5 ? 2 : 1;
  const pool = CHALLENGES.filter((c) => c.level <= level && !done[c.id]);
  const idx = Math.floor(parseKey(today).getTime() / 86400000) % Math.max(1, pool.length);
  const c = pool[idx] ?? CHALLENGES[0];
  const did = done[c.id] === today;
  return (
    <Card className="space-y-3 bg-gradient-to-br from-white to-accent-soft">
      <SectionTitle><span className="flex items-center gap-2"><Star className="size-4 text-accent" /> האתגר של היום</span></SectionTitle>
      <p className="text-lg font-bold">{c.title}</p>
      <Badge>רמה {c.level}</Badge>
      <Button variant={did ? "green" : "primary"} icon={<Check className="size-4" />} disabled={did} onClick={() => patch((s) => ({ confidenceDone: { ...s.confidenceDone, [c.id]: today }, moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "confidence:challenge"])] } }))}>{did ? "כל הכבוד!" : "עשיתי את זה"}</Button>
      <p className="text-xs text-dim">לא הצלחת היום? זה בסדר. אפשר לנסות מחר, או לבחור אתגר קל יותר מהרשימה.</p>
    </Card>
  );
}

function Wins() {
  const all = useStore((s) => s.journal);
  const patch = useStore((s) => s.patch);
  const wins = all.filter((j) => j.module === "confidence");
  const [text, setText] = useState("");
  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><Trophy className="size-4 text-accent" /> יומן הצלחות</span></SectionTitle>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; const today = dateKey(); patch((s) => ({ journal: [{ id: uid("win"), date: today, module: "confidence" as const, text: text.trim() }, ...s.journal], moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "confidence:win"])] } })); setText(""); }}>
        <Input aria-label="הצלחה" value={text} onChange={(e) => setText(e.target.value)} placeholder="משהו קטן שהצליח היום" />
        <Button type="submit">שמירה</Button>
      </form>
      <ul className="space-y-1.5">{wins.slice(0, 8).map((w) => <li key={w.id} className="flex items-center gap-2 text-sm"><span className="text-xs text-dim">{heDate(w.date)}</span><span className="flex-1">{w.text}</span><button aria-label="מחיקה" onClick={() => patch((s) => ({ journal: s.journal.filter((x) => x.id !== w.id) }))} className="grid size-8 place-items-center text-dim"><Trash2 className="size-3.5" /></button></li>)}</ul>
    </Card>
  );
}

function Challenges() {
  const done = useStore((s) => s.confidenceDone);
  const patch = useStore((s) => s.patch);
  return (
    <div className="space-y-4">
      {[1, 2, 3].map((lv) => (
        <Card key={lv}>
          <SectionTitle>{{ 1: "רמה 1: קל", 2: "רמה 2: בינוני", 3: "רמה 3: מאתגר" }[lv]}</SectionTitle>
          <ul className="space-y-2">
            {CHALLENGES.filter((c) => c.level === lv).map((c) => {
              const d = done[c.id];
              return (
                <li key={c.id}>
                  <button onClick={() => patch((s) => { const x = { ...s.confidenceDone }; if (x[c.id]) delete x[c.id]; else x[c.id] = dateKey(); return { confidenceDone: x }; })} aria-pressed={!!d} className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl border px-3 text-start text-sm", d ? "border-green/40 bg-green-soft" : "border-line bg-white")}>
                    <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg border-2", d ? "border-green bg-green text-white" : "border-line")}>{d && <Check className="size-4" />}</span>
                    <span className="flex-1">{c.title}</span>
                    {d && <span className="text-xs text-dim">{heDate(d)}</span>}
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>
      ))}
    </div>
  );
}

function Conversation() {
  const ai = useAIStatus();
  const [sid, setSid] = useState(SCENARIOS[0].id);
  const sc = SCENARIOS.find((s) => s.id === sid)!;
  const [msgs, setMsgs] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const started = useRef(0);
  const focus = `תרגול שיחה: "${sc.title}". שחק/י את הצד השני בשיחה בקצרה (1-3 משפטים), בצורה טבעית ומעודדת. אחרי כל 3 תגובות של המשתמש, תן/י משוב קצר וחיובי: מה עבד טוב ודבר אחד לשפר. בלי שיפוט על אישיות או מראה.`;
  async function send() {
    if (!text.trim()) return;
    if (!msgs.length) started.current = Date.now();
    const next = [...msgs, { role: "user" as const, content: text.trim() }];
    setMsgs([...next, { role: "assistant", content: "" }]);
    setText("");
    setBusy(true);
    try {
      await streamCoach(next, (d) => setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: m[m.length - 1].content + d }]), undefined, focus);
    } catch (e) {
      setMsgs((m) => [...m.slice(0, -1), { role: "assistant", content: `⚠️ ${(e as Error).message}` }]);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="space-y-2 lg:col-span-2">
        <SectionTitle>בחירת מצב</SectionTitle>
        <div className="flex flex-wrap gap-1.5">{SCENARIOS.map((s) => <Chip key={s.id} active={sid === s.id} onClick={() => { setSid(s.id); setMsgs([]); }}>{s.title}</Chip>)}</div>
        <div className="rounded-2xl bg-surface-2 p-3 text-sm">
          <div className="text-xs font-semibold text-muted">משפטי פתיחה</div>
          <ul className="text-muted">{sc.openers.map((o) => <li key={o}>• {o}</li>)}</ul>
          <div className="mt-2 text-xs font-semibold text-muted">להמשך</div>
          <ul className="text-muted">{sc.follow.map((o) => <li key={o}>• {o}</li>)}</ul>
        </div>
      </Card>
      <Card className="space-y-3 lg:col-span-3">
        <SectionTitle action={msgs.length > 1 ? <Button size="sm" variant="ghost" onClick={() => { logPractice("conversation", Math.max(1, Math.round((Date.now() - started.current) / 60000)), undefined, sc.title); setMsgs([]); }}>סיום ושמירה</Button> : undefined}>
          <span className="flex items-center gap-2"><MessageCircleHeart className="size-4 text-accent" /> משחק תפקידים</span>
        </SectionTitle>
        {ai.aiEnabled ? (
          <>
            <div className="max-h-80 space-y-2 overflow-y-auto">
              {msgs.length === 0 && <p className="text-sm text-muted">כתבו את משפט הפתיחה שלכם, וה-AI ישחק את הצד השני.</p>}
              {msgs.map((m, i) => <div key={i} className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm", m.role === "user" ? "ms-auto bg-accent text-white" : "bg-surface-2")}>{m.content || "…"}</div>)}
            </div>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
              <Input aria-label="הודעה" value={text} onChange={(e) => setText(e.target.value)} placeholder="מה הייתם אומרים?" disabled={busy} />
              <Button type="submit" loading={busy} icon={<Send className="size-4" />}>שליחה</Button>
            </form>
          </>
        ) : (
          <div className="space-y-2 text-sm text-muted">
            <p>תרגול עם AI זמין כשה-AI מחובר. בינתיים: לתרגל בקול את משפטי הפתיחה מול מראה, ולדמיין תשובה.</p>
            <Button size="sm" variant="secondary" onClick={() => logPractice("conversation", 3, undefined, sc.title)}>תרגלתי 3 דקות בקול</Button>
          </div>
        )}
      </Card>
    </div>
  );
}

function Speaking() {
  const [topic, setTopic] = useState(TOPICS[0]);
  const [left, setLeft] = useState(60);
  const [run, setRun] = useState(false);
  const [clarity, setClarity] = useState(3);
  const [calm, setCalm] = useState(3);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    if (!run || left <= 0) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [run, left]);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3 text-center">
        <SectionTitle><span className="flex items-center gap-2"><Mic className="size-4 text-accent" /> דקה אחת על…</span></SectionTitle>
        <p className="text-xl font-extrabold">{topic}</p>
        <div className="text-6xl font-extrabold tabular-nums text-accent-strong" aria-live="polite">{left}</div>
        <div className="flex justify-center gap-2">
          <Button icon={run ? <Square className="size-4" /> : <Play className="size-4" />} onClick={() => { if (left <= 0) setLeft(60); setRun(!run); setSaved(false); }}>{run ? "עצירה" : "התחלה"}</Button>
          <Button variant="secondary" icon={<Shuffle className="size-4" />} onClick={() => { setTopic(TOPICS[(TOPICS.indexOf(topic) + 1) % TOPICS.length]); setLeft(60); setRun(false); }}>נושא אחר</Button>
        </div>
        <p className="text-xs text-dim">לדבר בקול, בעמידה. מבנה פשוט: פתיחה, שתי נקודות, סיום.</p>
      </Card>
      <Card className="space-y-3">
        <SectionTitle>איך היה?</SectionTitle>
        <Scale label="בהירות" value={clarity} onChange={setClarity} low="מבולבל" high="ברור" />
        <Scale label="רוגע" value={calm} onChange={setCalm} low="לחוץ/ה" high="רגוע/ה" />
        <Button className="w-full" variant={saved ? "green" : "primary"} disabled={saved} onClick={() => { logPractice("speaking", 1, Math.round((clarity + calm) / 2), topic); setSaved(true); }}>{saved ? "נשמר" : "שמירת התרגול"}</Button>
      </Card>
    </div>
  );
}

function Body() {
  const [note, setNote] = useState("");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        {BODY.map((b) => <Card key={b.title} className="p-4"><div className="font-semibold">{b.title}</div><p className="text-sm text-muted">{b.text}</p></Card>)}
      </div>
      <Card className="space-y-3">
        <SectionTitle><span className="flex items-center gap-2"><Eye className="size-4 text-accent" /> תרגיל קשר עין</span></SectionTitle>
        <ol className="space-y-1 text-sm text-muted">
          <li>1. בשיחה הבאה: לשמור קשר עין 3-5 שניות לפני שמסיטים.</li>
          <li>2. בהזמנה בקופה: להסתכל בעיניים ולומר תודה.</li>
          <li>3. בסרטון: לדבר למצלמה 30 שניות.</li>
        </ol>
        <Field label="איך הרגיש?"><Textarea value={note} onChange={(e) => setNote(e.target.value)} className="min-h-16" maxLength={300} /></Field>
        <Button onClick={() => { logPractice("eye-contact", 2, undefined, note.trim() || undefined); setNote(""); }}>שמירה</Button>
      </Card>
    </div>
  );
}
