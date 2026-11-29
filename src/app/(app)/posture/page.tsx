"use client";
import { useEffect, useState } from "react";
import { PersonStanding, Check, ChevronDown, Timer, Monitor, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { MOBILITY, MOBILITY_ROUTINES, EXERCISE_BY_ID } from "@/data/exercises";
import { cn, dateKey, heDate, heDayShort, lastNDays, uid } from "@/lib/utils";
import { Badge, Button, Card, Chip, Field, SectionTitle, Textarea } from "@/components/ui";
import { Fav, ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, ProgressChart, Scale, Stat, TodayActions } from "@/components/life/ModuleKit";

const DESK = ["מסך בגובה העיניים", "כתפיים רפויות, לא מורמות", "גב נשען על המשענת", "כפות רגליים על הרצפה", "מרפקים בערך ב-90°", "מקלדת ועכבר קרובים לגוף", "לקום כל 30-60 דקות"];

export default function PosturePage() {
  const log = useStore((s) => s.postureLog);
  const days = lastNDays(14);
  const week = lastNDays(7).map((d) => log[d]).filter(Boolean);
  return (
    <div className="space-y-5">
      <ModuleHero
        id="posture"
        stat={
          <div className="grid grid-cols-2 gap-2">
            <Stat label="סשנים השבוע" value={week.length} />
            <Stat label="נוקשות ממוצעת" value={week.length ? `${(week.reduce((a, p) => a + p!.stiffness, 0) / week.length).toFixed(1)}/5` : "—"} sub="דיווח עצמי" />
          </div>
        }
      />
      <ModuleTabs
        tabs={[
          { id: "today", label: "השגרה של היום", content: <div className="grid gap-4 lg:grid-cols-2"><RoutinePlayer /><div className="space-y-4"><TodayActions id="posture" /><Journal /></div></div> },
          { id: "library", label: "תרגילים ומתיחות", content: <Library /> },
          { id: "desk", label: "ישיבה ליד שולחן", content: <Desk /> },
          { id: "progress", label: "התקדמות", content: <div className="space-y-4"><ProgressChart title="נוקשות גב/צוואר (1 נמוך, 5 גבוה)" unit="" data={days.map((d) => ({ label: heDayShort(d), value: log[d]?.stiffness ?? 0 }))} /><ProgressChart title="דקות ניידות ביום" unit="דק׳" data={days.map((d) => ({ label: heDayShort(d), value: log[d]?.minutes ?? 0 }))} /><JournalList /></div> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="posture" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="posture" /> },
          { id: "ai", label: "המלצה אישית", content: <ModuleAI id="posture" prompts={["הצוואר שלי נוקשה אחרי יום מול מחשב", "שגרה של 5 דקות בבוקר"]} /> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="posture" /> },
        ]}
      />
    </div>
  );
}

function RoutinePlayer() {
  const [rid, setRid] = useState(MOBILITY_ROUTINES[1].id);
  const [i, setI] = useState(-1);
  const [left, setLeft] = useState(0);
  const routine = MOBILITY_ROUTINES.find((r) => r.id === rid)!;
  const cur = i >= 0 ? EXERCISE_BY_ID[routine.items[i]] : null;

  useEffect(() => {
    if (i < 0 || left <= 0) return;
    const t = setTimeout(() => setLeft((x) => x - 1), 1000);
    return () => clearTimeout(t);
  }, [i, left]);

  function start(idx: number) {
    setI(idx);
    setLeft(EXERCISE_BY_ID[routine.items[idx]].seconds ?? 45);
  }
  function finish() {
    const today = dateKey();
    useStore.getState().patch((s) => ({
      postureLog: { ...s.postureLog, [today]: { date: today, stiffness: s.postureLog[today]?.stiffness ?? 3, minutes: (s.postureLog[today]?.minutes ?? 0) + routine.minutes, note: s.postureLog[today]?.note } },
      moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "posture:routine"])] },
    }));
    setI(-1);
  }
  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><PersonStanding className="size-4 text-accent" /> שגרת ניידות</span></SectionTitle>
      <div className="flex flex-wrap gap-2">{MOBILITY_ROUTINES.map((r) => <Chip key={r.id} active={rid === r.id} onClick={() => { setRid(r.id); setI(-1); }}>{r.name}</Chip>)}</div>
      {cur ? (
        <div className="space-y-3 rounded-2xl bg-gradient-to-br from-white to-accent-soft p-4 text-center">
          <Badge tone="accent">{i + 1}/{routine.items.length}</Badge>
          <div className="text-xl font-extrabold">{cur.name}</div>
          <div className="text-5xl font-extrabold tabular-nums text-accent-strong" aria-live="polite">{left}</div>
          <ol className="text-start text-sm text-muted">{cur.steps.map((st, k) => <li key={k}>{k + 1}. {st}</li>)}</ol>
          <div className="flex gap-2">
            {i < routine.items.length - 1 ? <Button className="flex-1" onClick={() => start(i + 1)}>הבא</Button> : <Button className="flex-1" variant="green" icon={<Check className="size-4" />} onClick={finish}>סיימתי</Button>}
            <Button variant="ghost" onClick={() => setI(-1)}>עצירה</Button>
          </div>
        </div>
      ) : (
        <>
          <ol className="space-y-1 text-sm text-muted">{routine.items.map((id, k) => <li key={id}>{k + 1}. {EXERCISE_BY_ID[id].name} · {EXERCISE_BY_ID[id].defaultReps}</li>)}</ol>
          <Button className="w-full" icon={<Timer className="size-4" />} onClick={() => start(0)}>התחלה ({routine.minutes} דק׳)</Button>
        </>
      )}
      <p className="text-xs text-dim">תנועה עדינה בטווח נוח. כאב חד או נימול: לעצור.</p>
    </Card>
  );
}

function Library() {
  const [open, setOpen] = useState<string | null>(null);
  const [kind, setKind] = useState<"all" | "mobility" | "stretch">("all");
  return (
    <div className="space-y-3">
      <div className="flex gap-2"><Chip active={kind === "all"} onClick={() => setKind("all")}>הכל</Chip><Chip active={kind === "mobility"} onClick={() => setKind("mobility")}>ניידות</Chip><Chip active={kind === "stretch"} onClick={() => setKind("stretch")}>מתיחות</Chip></div>
      <div className="grid gap-3 md:grid-cols-2">
        {MOBILITY.filter((m) => kind === "all" || m.kind === kind).map((m) => (
          <Card key={m.id} className="min-w-0 p-0">
            <div className="flex items-center gap-2 p-3">
              <button onClick={() => setOpen(open === m.id ? null : m.id)} aria-expanded={open === m.id} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-start">
                <div className="min-w-0 flex-1"><div className="font-semibold">{m.name}</div><div className="text-xs text-muted">{m.muscles} · {m.defaultReps}</div></div>
                <ChevronDown className={cn("size-4 text-dim transition", open === m.id && "rotate-180")} />
              </button>
              <Fav k={`mobility:${m.id}`} />
            </div>
            {open === m.id && <div className="border-t border-line p-3 text-sm text-muted"><ol>{m.steps.map((s, k) => <li key={k}>{k + 1}. {s}</li>)}</ol>{m.mistakes.length > 0 && <p className="mt-1 text-xs text-warn">לשים לב: {m.mistakes.join(", ")}</p>}</div>}
          </Card>
        ))}
      </div>
    </div>
  );
}

function Desk() {
  const all = useStore((s) => s.reminders);
  const patch = useStore((s) => s.patch);
  const deskReminders = all.filter((r) => r.module === "posture");
  const [checked, setChecked] = useState<string[]>([]);
  function addHourly() {
    const times = ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];
    patch((s) => ({ reminders: [...s.reminders, ...times.filter((t) => !s.reminders.some((r) => r.module === "posture" && r.time === t)).map((time) => ({ id: uid("rm"), module: "posture" as const, title: "הפסקת יציבה: לקום ולהתמתח", time, days: [0, 1, 2, 3, 4], enabled: true, href: "/posture" }))] }));
  }
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <SectionTitle action={<Badge tone={checked.length === DESK.length ? "green" : "default"}>{checked.length}/{DESK.length}</Badge>}><span className="flex items-center gap-2"><Monitor className="size-4 text-accent" /> בדיקת עמדת ישיבה</span></SectionTitle>
        <ul className="space-y-2">
          {DESK.map((d) => {
            const on = checked.includes(d);
            return <li key={d}><button onClick={() => setChecked(on ? checked.filter((x) => x !== d) : [...checked, d])} aria-pressed={on} className={cn("flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-start text-sm", on ? "border-green/40 bg-green-soft" : "border-line bg-white")}><span className={cn("grid size-6 place-items-center rounded-md border-2", on ? "border-green bg-green text-white" : "border-line")}>{on && <Check className="size-3.5" />}</span>{d}</button></li>;
          })}
        </ul>
      </Card>
      <Card className="space-y-3">
        <SectionTitle>תזכורות לישיבה</SectionTitle>
        <p className="text-sm text-muted">תזכורת כל שעה בימי עבודה (10:00-17:00): לקום, ללכת ולהתמתח דקה.</p>
        <Button icon={<Plus className="size-4" />} onClick={addHourly}>הוספת תזכורת כל שעה</Button>
        {deskReminders.length > 0 && <p className="text-xs text-dim">יש {deskReminders.length} תזכורות יציבה פעילות. אפשר לערוך בלשונית ״תזכורות״.</p>}
      </Card>
    </div>
  );
}

function Journal() {
  const today = dateKey();
  const cur = useStore((s) => s.postureLog[today]);
  const patch = useStore((s) => s.patch);
  const [stiff, setStiff] = useState(cur?.stiffness ?? 3);
  const [note, setNote] = useState(cur?.note ?? "");
  const [saved, setSaved] = useState(false);
  return (
    <Card className="space-y-3">
      <SectionTitle>יומן: איך הגב והצוואר מרגישים</SectionTitle>
      <Scale label="נוקשות היום" value={stiff} onChange={setStiff} low="משוחרר" high="נוקשה מאוד" />
      <Field label="הערה"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="למשל: אחרי יום ארוך מול מחשב" className="min-h-16" maxLength={300} /></Field>
      <Button className="w-full" icon={saved ? <Check className="size-4" /> : undefined} onClick={() => { patch((s) => ({ postureLog: { ...s.postureLog, [today]: { date: today, stiffness: stiff, minutes: s.postureLog[today]?.minutes ?? 0, note: note.trim() || undefined } }, moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "posture:journal"])] } })); setSaved(true); }}>{saved ? "נשמר" : "שמירה"}</Button>
      <p className="text-xs text-dim">כאב מתמשך, נימול או חולשה: לפנות לרופא/ה או לפיזיותרפיסט/ית.</p>
    </Card>
  );
}

function JournalList() {
  const log = useStore((s) => s.postureLog);
  const patch = useStore((s) => s.patch);
  const list = Object.values(log).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 20);
  return (
    <Card>
      <SectionTitle>יומן התקדמות</SectionTitle>
      {list.length ? (
        <ul className="divide-y divide-line">
          {list.map((p) => (
            <li key={p.date} className="flex items-center gap-2 py-2 text-sm">
              <span className="w-20 shrink-0 font-semibold">{heDate(p.date)}</span>
              <span className="min-w-0 flex-1 truncate text-muted">נוקשות {p.stiffness}/5 · {p.minutes} דק׳{p.note ? ` · ${p.note}` : ""}</span>
              <button aria-label="מחיקה" onClick={() => patch((s) => { const x = { ...s.postureLog }; delete x[p.date]; return { postureLog: x }; })} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">עוד אין רשומות.</p>}
    </Card>
  );
}
