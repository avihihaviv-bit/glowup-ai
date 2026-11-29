"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Play, Square, Heart, Phone, Trash2, Lock, Coffee } from "lucide-react";
import { useStore } from "@/lib/store";
import type { MoodEntry } from "@/lib/life";
import { cn, dateKey, heDate, heDayShort, lastNDays, uid } from "@/lib/utils";
import { Badge, Button, Card, Chip, Field, SectionTitle, Textarea } from "@/components/ui";
import { ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, ProgressChart, Scale, Stat, TodayActions } from "@/components/life/ModuleKit";

const TAGS = ["לימודים/עבודה", "שינה", "חברים", "משפחה", "בריאות", "כסף", "מראה", "עומס", "שקט", "הצלחה"];

const PATTERNS = [
  { id: "belly", name: "נשימת בטן", phases: [["שאיפה מהאף", 4], ["נשיפה מהפה", 6]] as [string, number][], cycles: 6, note: "יד על הבטן, הבטן עולה בשאיפה." },
  { id: "box", name: "נשימת קופסה 4-4-4-4", phases: [["שאיפה", 4], ["החזקה", 4], ["נשיפה", 4], ["החזקה", 4]] as [string, number][], cycles: 4, note: "אם ההחזקה לא נוחה, אפשר לקצר אותה." },
  { id: "long-out", name: "נשיפה ארוכה 4-8", phases: [["שאיפה", 4], ["נשיפה ארוכה", 8]] as [string, number][], cycles: 5, note: "נשיפה ארוכה מהשאיפה מרגיעה את רוב האנשים." },
];

const RELAX = [
  { id: "pmr", name: "הרפיית שרירים הדרגתית", minutes: 8, steps: ["כפות רגליים: לכווץ 5 שניות ולשחרר", "שוקיים וירכיים: לכווץ ולשחרר", "בטן: לכווץ ולשחרר", "ידיים ואגרופים: לכווץ ולשחרר", "כתפיים לאוזניים ולשחרר", "פנים: לכווץ ולשחרר", "לנשום ולהרגיש את ההבדל"] },
  { id: "54321", name: "5-4-3-2-1 קרקוע", minutes: 3, steps: ["5 דברים שרואים", "4 דברים שמרגישים במגע", "3 דברים ששומעים", "2 דברים שמריחים", "דבר אחד שטועמים"] },
  { id: "scan", name: "סריקת גוף קצרה", minutes: 5, steps: ["לשבת או לשכב בנוחות", "לשים לב לנשימה", "לעבור בתשומת לב מהראש ועד כפות הרגליים", "בכל אזור: לשחרר מתח בנשיפה"] },
];

const BREAKS = ["5 דקות הליכה בחוץ", "כוס מים ומבט מהחלון", "מתיחה של דקה", "שיר אחד שאוהבים", "הודעה לחבר/ה", "לשטוף פנים במים קרירים"];

const PROMPTS = ["מה מטריד אותי עכשיו?", "מה כן הלך טוב היום?", "מה דבר אחד קטן שאני יכול/ה לעשות מחר?", "על מה אני מודה היום?"];

export default function StressPage() {
  const moods = useStore((s) => s.moods);
  const today = dateKey();
  const days = lastNDays(14);
  const week = lastNDays(7).map((d) => moods[d]).filter(Boolean) as MoodEntry[];
  const avg = (k: "mood" | "stress") => (week.length ? (week.reduce((a, m) => a + m[k], 0) / week.length).toFixed(1) : "—");
  return (
    <div className="space-y-5">
      <ModuleHero id="stress" stat={<div className="grid grid-cols-3 gap-2"><Stat label="מצב רוח היום" value={moods[today] ? `${moods[today].mood}/5` : "—"} /><Stat label="מצב רוח (שבוע)" value={avg("mood")} /><Stat label="סטרס (שבוע)" value={avg("stress")} /></div>} />
      <ModuleTabs
        tabs={[
          { id: "today", label: "היום", content: <div className="grid gap-4 lg:grid-cols-2"><MoodCheckin /><div className="space-y-4"><TodayActions id="stress" /><Breaks /></div></div> },
          { id: "breathe", label: "נשימה", content: <Breathing /> },
          { id: "relax", label: "רגיעה", content: <Relax /> },
          { id: "journal", label: "יומן", content: <JournalPage /> },
          { id: "progress", label: "התקדמות", content: <div className="space-y-4"><ProgressChart title="מצב רוח (1-5)" unit="" data={days.map((d) => ({ label: heDayShort(d), value: moods[d]?.mood ?? 0 }))} /><ProgressChart title="סטרס (1-5)" unit="" data={days.map((d) => ({ label: heDayShort(d), value: moods[d]?.stress ?? 0 }))} /></div> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="stress" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="stress" /> },
          { id: "ai", label: "המלצה אישית", content: <ModuleAI id="stress" prompts={["יש לי מבחן מחר ואני לחוץ", "איך להירגע לפני שינה", "הפסקה קצרה באמצע יום עמוס"]} /> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="stress" /> },
        ]}
      />
    </div>
  );
}

function SupportCard() {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-accent/30 bg-accent-soft p-3 text-sm">
      <Heart className="mt-0.5 size-5 shrink-0 text-accent" />
      <div>
        <p className="font-semibold">נשמע שזה יום קשה.</p>
        <p className="text-muted">זה בסדר לא להיות בסדר. כדאי לשתף מישהו קרוב. אם זה כבד מדי, אפשר לדבר עם ער״ן, עזרה ראשונה נפשית, 24/7.</p>
        <a href="tel:1201" className="mt-2 inline-flex min-h-10 items-center gap-2 rounded-xl bg-accent px-3 font-semibold text-white"><Phone className="size-4" /> ער״ן 1201</a>
        <p className="mt-1 text-xs text-dim">במצב חירום: 101.</p>
      </div>
    </div>
  );
}

function MoodCheckin() {
  const today = dateKey();
  const cur = useStore((s) => s.moods[today]);
  const patch = useStore((s) => s.patch);
  const [mood, setMood] = useState(cur?.mood ?? 3);
  const [stress, setStress] = useState(cur?.stress ?? 3);
  const [energy, setEnergy] = useState(cur?.energy ?? 3);
  const [tags, setTags] = useState<string[]>(cur?.tags ?? []);
  const [saved, setSaved] = useState(false);
  return (
    <Card className="space-y-4">
      <SectionTitle>צ׳ק-אין יומי</SectionTitle>
      <Scale label="מצב רוח" value={mood} onChange={setMood} low="נמוך" high="מצוין" />
      <Scale label="רמת סטרס" value={stress} onChange={setStress} low="רגוע/ה" high="לחוץ/ה מאוד" />
      <Scale label="אנרגיה" value={energy} onChange={setEnergy} low="נמוכה" high="גבוהה" />
      <div role="group" aria-label="מה משפיע היום">
        <div className="mb-1.5 text-sm font-medium">מה משפיע היום?</div>
        <div className="flex flex-wrap gap-1.5">{TAGS.map((t) => <Chip key={t} active={tags.includes(t)} onClick={() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : [...tags, t])}>{t}</Chip>)}</div>
      </div>
      <Button className="w-full" icon={saved ? <Check className="size-4" /> : undefined} onClick={() => {
        patch((s) => ({
          moods: { ...s.moods, [today]: { date: today, mood, stress, energy, tags } },
          moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "stress:checkin"])] },
          checkins: s.checkins[today] ? { ...s.checkins, [today]: { ...s.checkins[today], mood, energy } } : s.checkins,
        }));
        setSaved(true);
      }}>{saved ? "נשמר" : "שמירה"}</Button>
      {saved && (mood <= 2 || stress >= 5) && <SupportCard />}
      <p className="text-xs text-dim">הצ׳ק-אין לא מאבחן. הוא עוזר לך לשים לב לדפוסים.</p>
    </Card>
  );
}

function Breathing() {
  const [pid, setPid] = useState(PATTERNS[0].id);
  const p = PATTERNS.find((x) => x.id === pid)!;
  const [run, setRun] = useState(false);
  const [phase, setPhase] = useState(0);
  const [left, setLeft] = useState(p.phases[0][1]);
  const [cycle, setCycle] = useState(1);
  const started = useRef(0);

  useEffect(() => {
    if (!run) return;
    const t = setTimeout(() => {
      if (left > 1) return setLeft(left - 1);
      const next = (phase + 1) % p.phases.length;
      if (next === 0) {
        if (cycle >= p.cycles) {
          setRun(false);
          const today = dateKey();
          useStore.getState().patch((s) => ({ moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "stress:breathe"])] } }));
          return;
        }
        setCycle(cycle + 1);
      }
      setPhase(next);
      setLeft(p.phases[next][1]);
    }, 1000);
    return () => clearTimeout(t);
  }, [run, left, phase, cycle, p]);

  const label = p.phases[phase][0];
  const expanding = /שאיפה/.test(label);
  const holding = /החזקה/.test(label);
  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap gap-2">{PATTERNS.map((x) => <Chip key={x.id} active={pid === x.id} onClick={() => { setPid(x.id); setRun(false); setPhase(0); setLeft(x.phases[0][1]); setCycle(1); }}>{x.name}</Chip>)}</div>
      <div className="grid place-items-center py-6">
        <div
          className={cn("grid size-56 place-items-center rounded-full bg-gradient-to-br from-[#8dd8ff] via-accent to-[#1847b8] text-white shadow-[0_24px_60px_-24px_rgba(40,120,240,0.9),inset_0_2px_0_rgba(255,255,255,0.4)] transition-transform ease-in-out")}
          style={{ transform: `scale(${run ? (expanding ? 1 : holding ? (phase === 1 ? 1 : 0.62) : 0.62) : 0.8})`, transitionDuration: `${p.phases[phase][1]}s` }}
          aria-live="polite"
        >
          <div className="text-center">
            <div className="text-lg font-bold">{run ? label : "מוכנים?"}</div>
            {run && <div className="text-4xl font-extrabold tabular-nums">{left}</div>}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between text-sm text-muted"><span>{p.note}</span><Badge>{run ? `סבב ${cycle}/${p.cycles}` : `${p.cycles} סבבים`}</Badge></div>
      <Button className="w-full" icon={run ? <Square className="size-4" /> : <Play className="size-4" />} onClick={() => { if (!run) started.current = Date.now(); setRun(!run); setPhase(0); setLeft(p.phases[0][1]); setCycle(1); }}>{run ? "עצירה" : "התחלה"}</Button>
      <p className="text-xs text-dim">אם מרגישים סחרחורת, לחזור לנשימה רגילה.</p>
    </Card>
  );
}

function Relax() {
  const [open, setOpen] = useState<string | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {RELAX.map((r) => (
        <Card key={r.id} className="space-y-2">
          <div className="flex items-center justify-between"><span className="font-semibold">{r.name}</span><Badge>{r.minutes} דק׳</Badge></div>
          {open === r.id ? (
            <ol className="space-y-1.5">
              {r.steps.map((st) => {
                const k = r.id + st;
                const on = checked.includes(k);
                return <li key={st}><button onClick={() => setChecked(on ? checked.filter((x) => x !== k) : [...checked, k])} className={cn("flex min-h-10 w-full items-center gap-2 rounded-xl border px-2 text-start text-sm", on ? "border-green/40 bg-green-soft" : "border-line bg-white")}><span className={cn("grid size-5 shrink-0 place-items-center rounded border", on ? "border-green bg-green text-white" : "border-line")}>{on && <Check className="size-3" />}</span>{st}</button></li>;
              })}
            </ol>
          ) : null}
          <Button size="sm" variant={open === r.id ? "ghost" : "secondary"} onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? "סגירה" : "התחלה"}</Button>
        </Card>
      ))}
    </div>
  );
}

function Breaks() {
  return (
    <Card className="space-y-2">
      <SectionTitle><span className="flex items-center gap-2"><Coffee className="size-4 text-accent" /> הפסקות קצרות</span></SectionTitle>
      <div className="flex flex-wrap gap-1.5">{BREAKS.map((b) => <Badge key={b}>{b}</Badge>)}</div>
    </Card>
  );
}

function JournalPage() {
  const all = useStore((s) => s.journal);
  const patch = useStore((s) => s.patch);
  const entries = all.filter((j) => j.module === "stress");
  const [prompt, setPrompt] = useState(PROMPTS[0]);
  const [text, setText] = useState("");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <SectionTitle>כתיבה</SectionTitle>
        <div className="flex flex-wrap gap-1.5">{PROMPTS.map((p) => <Chip key={p} active={prompt === p} onClick={() => setPrompt(p)}>{p}</Chip>)}</div>
        <Field label={prompt}><Textarea id="journal-text" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="כמה שורות מספיקות" /></Field>
        <Button disabled={!text.trim()} onClick={() => { const today = dateKey(); patch((s) => ({ journal: [{ id: uid("jr"), date: today, module: "stress" as const, prompt, text: text.trim() }, ...s.journal].slice(0, 1000), moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "stress:journal"])] } })); setText(""); }}>שמירה</Button>
        <p className="flex items-center gap-1.5 text-xs text-dim"><Lock className="size-3.5" /> היומן נשמר רק במכשיר ולא נשלח ל-AI.</p>
      </Card>
      <Card>
        <SectionTitle>רשומות</SectionTitle>
        {entries.length ? (
          <ul className="space-y-2">
            {entries.slice(0, 30).map((j) => (
              <li key={j.id} className="rounded-2xl border border-line bg-white p-3 text-sm">
                <div className="flex items-center justify-between gap-2"><span className="text-xs text-dim">{heDate(j.date)} · {j.prompt}</span><button aria-label="מחיקה" onClick={() => patch((s) => ({ journal: s.journal.filter((x) => x.id !== j.id) }))} className="grid size-8 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button></div>
                <p className="mt-1 whitespace-pre-wrap">{j.text}</p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">עוד אין רשומות.</p>}
      </Card>
    </div>
  );
}

