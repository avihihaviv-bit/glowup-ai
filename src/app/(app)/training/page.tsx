"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Dumbbell, Search, Plus, Trash2, Check, CalendarDays, HeartPulse, ChevronDown, Play } from "lucide-react";
import { useStore } from "@/lib/store";
import { EXERCISES, EXERCISE_BY_ID, STARTER_TEMPLATES, type ExerciseDef } from "@/data/exercises";
import type { WorkoutTemplate } from "@/lib/life";
import { ageOf, lifeSummary } from "@/lib/moduleContext";
import { addDays, cn, dateKey, heDate, heDayShort, lastNDays, uid } from "@/lib/utils";
import { Badge, Button, Card, Chip, EmptyState, Input, SectionTitle, Select } from "@/components/ui";
import { Fav, ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, ProgressChart, Stat, TodayActions } from "@/components/life/ModuleKit";

function allTemplates(user: WorkoutTemplate[]): WorkoutTemplate[] {
  return [...STARTER_TEMPLATES, ...user];
}

export default function TrainingPage() {
  const workouts = useStore((s) => s.workouts);
  const week = lastNDays(7);
  const wk = workouts.filter((w) => week.includes(w.date));
  return (
    <div className="space-y-5">
      <ModuleHero
        id="fitness"
        stat={
          <div className="grid grid-cols-3 gap-2">
            <Stat label="אימונים השבוע" value={wk.length} />
            <Stat label="דקות השבוע" value={wk.reduce((a, w) => a + w.durationMin, 0)} sub="יעד כללי 150" />
            <Stat label="אחרון" value={workouts[0] ? heDate(workouts[0].date) : "—"} />
          </div>
        }
      />
      <ModuleTabs
        tabs={[
          { id: "today", label: "היום", content: <div className="grid gap-4 lg:grid-cols-2"><TodayWorkout /><div className="space-y-4"><Recovery /><TodayActions id="fitness" /></div></div> },
          { id: "library", label: "ספריית תרגילים", content: <Library /> },
          { id: "planner", label: "תוכניות", content: <Planner /> },
          { id: "calendar", label: "לוח אימונים", content: <Calendar /> },
          { id: "history", label: "היסטוריה", content: <History /> },
          { id: "ai", label: "מאמן AI", content: <ModuleAI id="fitness" prompts={["תוכנית שבועית למתחילים", "אימון של 20 דקות בבית", "איך להתקדם בשכיבות סמיכה?"]} /> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="fitness" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="fitness"><p className="text-sm text-muted">מדדי גוף ודירוגים נמצאים בעמוד <Link href="/fitness" className="text-accent">כושר ומדדים</Link>.</p></ModuleEducation> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="fitness" /> },
        ]}
      />
    </div>
  );
}

function TodayWorkout() {
  const today = dateKey();
  const user = useStore((s) => s.workoutTemplates);
  const cal = useStore((s) => s.trainingCalendar);
  const patch = useStore((s) => s.patch);
  const templates = allTemplates(user);
  const [pick, setPick] = useState(cal[today] ?? "");
  const tpl = templates.find((t) => t.id === (pick || cal[today]));
  const [done, setDone] = useState<Record<string, number>>({});
  const [minutes, setMinutes] = useState(30);
  const finished = useStore((s) => s.workouts.some((w) => w.date === today && w.notes.includes("[מתוכנית]")));

  function finish() {
    if (!tpl) return;
    const isCardio = tpl.exercises.every((e) => EXERCISE_BY_ID[e.exerciseId]?.kind === "cardio");
    patch((s) => ({
      workouts: [
        { id: uid("w"), date: today, type: isCardio ? "cardio" : "strength", durationMin: minutes, exercises: tpl.exercises.map((e) => ({ name: EXERCISE_BY_ID[e.exerciseId]?.name ?? e.exerciseId, sets: done[e.exerciseId] ?? e.sets, reps: parseInt(e.reps) || 0, weight: 0 })), notes: `${tpl.name} [מתוכנית]` },
        ...s.workouts,
      ],
      moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "fitness:train", "fitness:log"])] },
    }));
    setDone({});
  }

  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><Dumbbell className="size-4 text-accent" /> האימון של היום</span></SectionTitle>
      <Select aria-label="בחירת אימון" value={pick || cal[today] || ""} onChange={(e) => setPick(e.target.value)}>
        <option value="">בחירת אימון…</option>
        {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </Select>
      {tpl ? (
        <>
          <ul className="space-y-2">
            {tpl.exercises.map((e) => {
              const ex = EXERCISE_BY_ID[e.exerciseId];
              const n = done[e.exerciseId] ?? 0;
              return (
                <li key={e.exerciseId} className="rounded-2xl border border-line bg-white p-3">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold">{ex?.name}</span>
                    <span className="text-xs text-dim">{e.sets}×{e.reps}{e.restSec ? ` · מנוחה ${e.restSec}ש׳` : ""}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {Array.from({ length: e.sets }, (_, i) => (
                      <button key={i} onClick={() => setDone({ ...done, [e.exerciseId]: n > i ? i : i + 1 })} aria-pressed={n > i} aria-label={`סט ${i + 1}`} className={cn("grid size-10 place-items-center rounded-xl border text-sm font-semibold", n > i ? "border-green bg-green text-white" : "border-line text-muted")}>{n > i ? <Check className="size-4" /> : i + 1}</button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
          <label className="flex items-center gap-2 text-sm">משך בדקות <Input type="number" inputMode="numeric" value={minutes} onChange={(e) => setMinutes(Math.max(1, Number(e.target.value)))} className="h-10 w-24" /></label>
          <Button className="w-full" variant={finished ? "green" : "primary"} icon={<Check className="size-4" />} onClick={finish}>{finished ? "נשמר, אפשר לשמור עוד אימון" : "סיימתי את האימון"}</Button>
        </>
      ) : (
        <p className="text-sm text-muted">בחר/י אימון, או קבע/י אימונים בלוח.</p>
      )}
    </Card>
  );
}

function Recovery() {
  const L = lifeSummary(useStore.getState());
  const lastStrength = useStore((s) => s.workouts.find((w) => w.type === "strength"));
  const hard = L.fitness.workouts7 >= 4;
  const lowSleep = (L.sleep.avg7 ?? 8) < 7;
  const yesterday = lastStrength?.date === addDays(dateKey(), -1);
  const recs = [
    yesterday && "אימון כוח אתמול: היום עדיף אימון קל, הליכה או קבוצת שריר אחרת.",
    hard && `${L.fitness.workouts7} אימונים השבוע: לשלב יום מנוחה או יום קל.`,
    lowSleep && `השינה השבוע נמוכה (${L.sleep.avg7} שעות): עצימות נמוכה יותר היום, ולהקדים שינה.`,
    (L.posture.avgStiffness ?? 0) >= 3.5 && "דיווחת על נוקשות: 8 דקות ניידות לפני האימון.",
    "ארוחה עם חלבון ושתייה אחרי האימון עוזרים להתאוששות.",
  ].filter(Boolean) as string[];
  return (
    <Card className="space-y-2">
      <SectionTitle><span className="flex items-center gap-2"><HeartPulse className="size-4 text-accent" /> התאוששות</span></SectionTitle>
      <ul className="space-y-1.5 text-sm text-muted">{recs.map((r) => <li key={r}>• {r}</li>)}</ul>
      <p className="text-xs text-dim">מבוסס על האימונים, השינה ויומן היציבה שלך.</p>
    </Card>
  );
}

function ExerciseCard({ ex }: { ex: ExerciseDef }) {
  const [open, setOpen] = useState(false);
  return (
    <Card className="min-w-0 p-0">
      <div className="flex items-center gap-2 p-3">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-start">
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{ex.name}</div>
            <div className="truncate text-xs text-muted">{ex.muscles} · {ex.equipment} · {ex.defaultReps}</div>
          </div>
          <ChevronDown className={cn("size-4 shrink-0 text-dim transition", open && "rotate-180")} />
        </button>
        <Fav k={`exercise:${ex.id}`} />
      </div>
      {open && (
        <div className="space-y-2 border-t border-line p-3 text-sm">
          <div><div className="text-xs font-semibold text-muted">טכניקה</div><ol className="text-muted">{ex.steps.map((s, i) => <li key={i}>{i + 1}. {s}</li>)}</ol></div>
          {ex.mistakes.length > 0 && <div><div className="text-xs font-semibold text-warn">טעויות נפוצות</div><ul className="text-muted">{ex.mistakes.map((m) => <li key={m}>• {m}</li>)}</ul></div>}
          <p className="text-xs text-muted">קל יותר: {ex.easier} · קשה יותר: {ex.harder}</p>
        </div>
      )}
    </Card>
  );
}

function Library() {
  const favs = useStore((s) => s.favs);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | "strength" | "cardio">("all");
  const [onlyFav, setOnlyFav] = useState(false);
  const list = EXERCISES.filter((e) => (kind === "all" || e.kind === kind) && (!onlyFav || favs.includes(`exercise:${e.id}`)) && (!q.trim() || `${e.name} ${e.muscles} ${e.equipment}`.includes(q.trim())));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
          <Input aria-label="חיפוש תרגיל" value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש: גב, רגליים, משקולת…" className="ps-9" />
        </div>
        <Chip active={kind === "all"} onClick={() => setKind("all")}>הכל</Chip>
        <Chip active={kind === "strength"} onClick={() => setKind("strength")}>כוח</Chip>
        <Chip active={kind === "cardio"} onClick={() => setKind("cardio")}>קרדיו</Chip>
        <Chip active={onlyFav} onClick={() => setOnlyFav(!onlyFav)}>★</Chip>
      </div>
      <div className="grid gap-3 md:grid-cols-2">{list.map((e) => <ExerciseCard key={e.id} ex={e} />)}</div>
      <p className="text-xs text-dim">תרגילי יציבה ומתיחות נמצאים במודול <Link href="/posture" className="text-accent">יציבה וניידות</Link>.</p>
    </div>
  );
}

function Planner() {
  const user = useStore((s) => s.workoutTemplates);
  const patch = useStore((s) => s.patch);
  const minor = (ageOf(useStore.getState()) ?? 30) < 18;
  const [name, setName] = useState("");
  const [rows, setRows] = useState<WorkoutTemplate["exercises"]>([]);
  const [ex, setEx] = useState("squat");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <SectionTitle>תוכנית חדשה</SectionTitle>
        <Input aria-label="שם התוכנית" value={name} onChange={(e) => setName(e.target.value)} placeholder="למשל: רגליים וגב" />
        <div className="flex gap-2">
          <Select aria-label="תרגיל" value={ex} onChange={(e) => setEx(e.target.value)}>{EXERCISES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>
          <Button variant="secondary" icon={<Plus className="size-4" />} onClick={() => setRows([...rows, { exerciseId: ex, sets: 3, reps: EXERCISE_BY_ID[ex].defaultReps, restSec: 60 }])}>הוספה</Button>
        </div>
        <ul className="space-y-2">
          {rows.map((r, i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-white p-2 text-sm">
              <span className="min-w-0 flex-1 font-medium">{EXERCISE_BY_ID[r.exerciseId].name}</span>
              <Input aria-label="סטים" type="number" value={r.sets} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, sets: Math.max(1, Math.min(6, Number(e.target.value))) } : x)))} className="h-9 w-16" />
              <Input aria-label="חזרות" value={r.reps} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, reps: e.target.value } : x)))} className="h-9 w-24" />
              <button aria-label="הסרה" onClick={() => setRows(rows.filter((_, j) => j !== i))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
        <Button disabled={!rows.length} onClick={() => { patch((s) => ({ workoutTemplates: [...s.workoutTemplates, { id: uid("wt"), name: name.trim() || "תוכנית שלי", focus: "כוח", exercises: rows }] })); setRows([]); setName(""); }}>שמירת התוכנית</Button>
        {minor && <p className="text-xs text-dim">בגילך: טכניקה ובטיחות לפני משקל, בלי ניסיונות משקל מקסימלי.</p>}
      </Card>
      <Card>
        <SectionTitle>התוכניות שלי</SectionTitle>
        <ul className="space-y-2">
          {allTemplates(user).map((t) => (
            <li key={t.id} className="flex items-center gap-2 rounded-2xl border border-line bg-white p-3 text-sm">
              <div className="min-w-0 flex-1">
                <div className="font-semibold">{t.name}</div>
                <div className="truncate text-xs text-muted">{t.exercises.map((e) => EXERCISE_BY_ID[e.exerciseId]?.name).join(" · ")}</div>
              </div>
              {user.some((u) => u.id === t.id) ? <button aria-label="מחיקה" onClick={() => patch((s) => ({ workoutTemplates: s.workoutTemplates.filter((x) => x.id !== t.id) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button> : <Badge>מוכן</Badge>}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

function Calendar() {
  const cal = useStore((s) => s.trainingCalendar);
  const user = useStore((s) => s.workoutTemplates);
  const workouts = useStore((s) => s.workouts);
  const patch = useStore((s) => s.patch);
  const templates = allTemplates(user);
  const days = Array.from({ length: 14 }, (_, i) => addDays(dateKey(), i));
  function autoPlan() {
    patch((s) => {
      const c = { ...s.trainingCalendar };
      days.forEach((d, i) => {
        if (c[d]) return;
        const k = i % 7;
        c[d] = k === 0 ? "full-a" : k === 2 ? "full-b" : k === 4 ? "full-a" : k === 5 ? "cardio-easy" : "";
        if (!c[d]) delete c[d];
      });
      return { trainingCalendar: c };
    });
  }
  return (
    <div className="space-y-3">
      <Button size="sm" variant="secondary" icon={<CalendarDays className="size-4" />} onClick={autoPlan}>תכנון אוטומטי: 3 כוח + קרדיו קל</Button>
      <div className="grid gap-2 sm:grid-cols-2">
        {days.map((d) => {
          const did = workouts.some((w) => w.date === d);
          return (
            <div key={d} className={cn("flex items-center gap-2 rounded-2xl border bg-white p-2.5", did ? "border-green/40" : "border-line")}>
              <span className="w-20 shrink-0 text-sm font-semibold">{d === dateKey() ? "היום" : `${heDayShort(d)} ${heDate(d)}`}</span>
              <Select aria-label={`אימון ${d}`} value={cal[d] ?? ""} onChange={(e) => patch((s) => { const c = { ...s.trainingCalendar }; if (e.target.value) c[d] = e.target.value; else delete c[d]; return { trainingCalendar: c }; })} className="h-10">
                <option value="">מנוחה</option>
                {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </Select>
              {did && <Check className="size-4 shrink-0 text-green" />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function History() {
  const workouts = useStore((s) => s.workouts);
  const patch = useStore((s) => s.patch);
  const weeks = useMemo(() => Array.from({ length: 8 }, (_, i) => addDays(dateKey(), -7 * (7 - i))), []);
  return (
    <div className="space-y-4">
      <ProgressChart title="דקות אימון בשבוע" unit="דק׳" target={150} data={weeks.map((start) => ({ label: heDate(start), value: workouts.filter((w) => w.date >= start && w.date < addDays(start, 7)).reduce((a, w) => a + w.durationMin, 0) }))} />
      <Card>
        <SectionTitle>היסטוריית אימונים</SectionTitle>
        {workouts.length ? (
          <ul className="divide-y divide-line">
            {workouts.slice(0, 30).map((w) => (
              <li key={w.id} className="flex items-center gap-2 py-2 text-sm">
                <span className="w-20 shrink-0 font-semibold">{heDate(w.date)}</span>
                <span className="min-w-0 flex-1 truncate text-muted">{w.notes || w.type} · {w.durationMin} דק׳{w.exercises.length ? ` · ${w.exercises.map((e) => e.name).join(", ")}` : ""}</span>
                <button aria-label="מחיקה" onClick={() => patch((s) => ({ workouts: s.workouts.filter((x) => x.id !== w.id) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={<Play className="size-5" />} title="עוד אין אימונים" text="סיימו אימון בלשונית ״היום״ והוא יופיע כאן." />
        )}
      </Card>
    </div>
  );
}
