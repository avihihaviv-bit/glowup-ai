"use client";
import { useMemo, useState } from "react";
import { Check, Plus, Trash2, Flame, Target, Trophy, CalendarDays, Clock, Archive, Award } from "lucide-react";
import { useStore, computeXP, computeStreak } from "@/lib/store";
import { levelFor } from "@/lib/plan";
import { MODULE_BY_ID } from "@/data/modules";
import { MODULE_IDS, weekKey, type Habit, type ModuleId } from "@/lib/life";
import { streakOf } from "@/lib/moduleContext";
import { addDays, cn, dateKey, heDate, parseKey, uid } from "@/lib/utils";
import { Badge, Button, Card, Chip, Field, Input, ProgressBar, SectionTitle, Select } from "@/components/ui";
import { ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, Stat } from "@/components/life/ModuleKit";

const DAYS = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];
const todayIdx = () => parseKey(dateKey()).getDay();

function habitStreak(id: string, log: Record<string, string[]>) {
  return streakOf(new Set(Object.entries(log).filter(([, ids]) => ids.includes(id)).map(([d]) => d)));
}

export default function HabitsPage() {
  const habits = useStore((s) => s.habits);
  const log = useStore((s) => s.habitLog);
  const state = useStore();
  const today = dateKey();
  const active = habits.filter((h) => !h.archived);
  const due = active.filter((h) => h.days.includes(todayIdx()));
  const doneToday = (log[today] ?? []).filter((id) => due.some((h) => h.id === id)).length;
  const lvl = levelFor(computeXP(state));
  return (
    <div className="space-y-5">
      <ModuleHero id="habits" stat={<div className="grid grid-cols-3 gap-2"><Stat label="היום" value={`${doneToday}/${due.length}`} /><Stat label="רצף פעילות" value={computeStreak(state).current} sub="ימים" /><Stat label="רמה" value={lvl.level} sub={lvl.name} /></div>} />
      <ModuleTabs
        tabs={[
          { id: "today", label: "היום", content: <div className="grid gap-4 lg:grid-cols-2"><TodayHabits /><Schedule /></div> },
          { id: "habits", label: "ההרגלים שלי", content: <HabitEditor /> },
          { id: "goals", label: "יעדים שבועיים", content: <WeeklyGoals /> },
          { id: "challenges", label: "אתגרים", content: <Challenges /> },
          { id: "calendar", label: "לוח התקדמות", content: <ProgressCalendar /> },
          { id: "achievements", label: "הישגים", content: <Achievements /> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="habits" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="habits" /> },
          { id: "ai", label: "המלצה אישית", content: <ModuleAI id="habits" prompts={["איזה 3 הרגלים כדאי לי להתחיל?", "איך לא לוותר אחרי שבוע?"]} /> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="habits" /> },
        ]}
      />
    </div>
  );
}

function toggleHabit(id: string, date = dateKey()) {
  useStore.getState().patch((s) => {
    const cur = s.habitLog[date] ?? [];
    return { habitLog: { ...s.habitLog, [date]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } };
  });
}

function TodayHabits() {
  const habits = useStore((s) => s.habits);
  const log = useStore((s) => s.habitLog);
  const today = dateKey();
  const due = habits.filter((h) => !h.archived && h.days.includes(todayIdx())).sort((a, b) => (a.time ?? "99").localeCompare(b.time ?? "99"));
  const done = log[today] ?? [];
  return (
    <Card className="space-y-2">
      <SectionTitle action={<Badge tone={due.length && done.filter((d) => due.some((h) => h.id === d)).length === due.length ? "green" : "default"}>{done.filter((d) => due.some((h) => h.id === d)).length}/{due.length}</Badge>}>ההרגלים של היום</SectionTitle>
      {due.length ? due.map((h) => {
        const on = done.includes(h.id);
        const st = habitStreak(h.id, log);
        return (
          <button key={h.id} onClick={() => toggleHabit(h.id)} aria-pressed={on} className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl border px-3 text-start text-sm", on ? "border-green/40 bg-green-soft" : "border-line bg-white")}>
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg border-2", on ? "border-green bg-green text-white" : "border-line")}>{on && <Check className="size-4" />}</span>
            <span className="flex-1">{h.title}{h.module && <span className="ms-1 text-xs text-dim">· {MODULE_BY_ID[h.module].title}</span>}</span>
            {h.time && <span className="text-xs text-dim">{h.time}</span>}
            {st > 0 && <span className="inline-flex items-center gap-0.5 text-xs text-warn"><Flame className="size-3.5" />{st}</span>}
          </button>
        );
      }) : <p className="text-sm text-muted">אין הרגלים להיום. אפשר להוסיף בלשונית ״ההרגלים שלי״, או בכפתור ההרגל בכל מודול.</p>}
    </Card>
  );
}

function HabitEditor() {
  const habits = useStore((s) => s.habits);
  const patch = useStore((s) => s.patch);
  const [title, setTitle] = useState("");
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [time, setTime] = useState("");
  const [mod, setMod] = useState<ModuleId | "">("");
  const [showArchived, setShowArchived] = useState(false);
  const list = habits.filter((h) => !!h.archived === showArchived);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <SectionTitle>הרגל חדש</SectionTitle>
        <Field label="מה ההרגל?"><Input id="habit-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="למשל: 10 דקות קריאה" maxLength={80} /></Field>
        <div role="group" aria-label="ימים"><div className="mb-1.5 text-sm font-medium">ימים</div><div className="flex flex-wrap gap-1.5">{DAYS.map((d, i) => <button key={d} onClick={() => setDays(days.includes(i) ? days.filter((x) => x !== i) : [...days, i].sort())} aria-pressed={days.includes(i)} className={cn("grid size-10 place-items-center rounded-full border text-sm", days.includes(i) ? "border-accent bg-accent text-white" : "border-line text-muted")}>{d}</button>)}</div></div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="שעה (אופציונלי)"><Input type="time" value={time} onChange={(e) => setTime(e.target.value)} /></Field>
          <Field label="תחום"><Select value={mod} onChange={(e) => setMod(e.target.value as ModuleId | "")}><option value="">כללי</option>{MODULE_IDS.map((m) => <option key={m} value={m}>{MODULE_BY_ID[m].title}</option>)}</Select></Field>
        </div>
        <Button disabled={!title.trim() || !days.length} icon={<Plus className="size-4" />} onClick={() => { patch((s) => ({ habits: [...s.habits, { id: uid("hb"), title: title.trim(), days, time: time || undefined, module: mod || undefined, createdAt: dateKey() }] })); setTitle(""); }}>הוספה</Button>
      </Card>
      <Card className="space-y-2">
        <SectionTitle action={<Chip active={showArchived} onClick={() => setShowArchived(!showArchived)}>בארכיון</Chip>}>הרשימה</SectionTitle>
        {list.length ? list.map((h) => <HabitRow key={h.id} h={h} />) : <p className="text-sm text-muted">{showArchived ? "אין הרגלים בארכיון." : "עוד אין הרגלים."}</p>}
      </Card>
    </div>
  );
}

function HabitRow({ h }: { h: Habit }) {
  const patch = useStore((s) => s.patch);
  const log = useStore((s) => s.habitLog);
  const total = Object.values(log).filter((ids) => ids.includes(h.id)).length;
  return (
    <div className="flex items-center gap-2 rounded-2xl border border-line bg-white p-3 text-sm">
      <div className="min-w-0 flex-1">
        <div className="font-semibold">{h.title}</div>
        <div className="text-xs text-dim">{h.days.length === 7 ? "כל יום" : h.days.map((d) => DAYS[d]).join(" ")}{h.time ? ` · ${h.time}` : ""} · {total} פעמים · רצף {habitStreak(h.id, log)}</div>
      </div>
      <button aria-label={h.archived ? "החזרה" : "העברה לארכיון"} onClick={() => patch((s) => ({ habits: s.habits.map((x) => (x.id === h.id ? { ...x, archived: !x.archived } : x)) }))} className="grid size-9 place-items-center text-dim hover:text-accent"><Archive className="size-4" /></button>
      <button aria-label="מחיקה" onClick={() => patch((s) => ({ habits: s.habits.filter((x) => x.id !== h.id) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
    </div>
  );
}

function Schedule() {
  const blocks = useStore((s) => s.schedule);
  const patch = useStore((s) => s.patch);
  const idx = todayIdx();
  const today = blocks.filter((b) => b.days.includes(idx)).sort((a, b) => a.time.localeCompare(b.time));
  const [time, setTime] = useState("08:00");
  const [title, setTitle] = useState("");
  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><Clock className="size-4 text-accent" /> הלו״ז של היום</span></SectionTitle>
      {today.length ? (
        <ol className="space-y-1.5">{today.map((b) => <li key={b.id} className="flex items-center gap-3 text-sm"><span className="w-12 font-semibold tabular-nums text-accent-strong">{b.time}</span><span className="flex-1">{b.title}</span><button aria-label="מחיקה" onClick={() => patch((s) => ({ schedule: s.schedule.filter((x) => x.id !== b.id) }))} className="grid size-8 place-items-center text-dim"><Trash2 className="size-3.5" /></button></li>)}</ol>
      ) : <p className="text-sm text-muted">אין עדיין לו״ז קבוע.</p>}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; patch((s) => ({ schedule: [...s.schedule, { id: uid("sb"), time, title: title.trim(), days: [0, 1, 2, 3, 4] }] })); setTitle(""); }}>
        <Input aria-label="שעה" type="time" value={time} onChange={(e) => setTime(e.target.value)} className="w-28 shrink-0" />
        <Input aria-label="פעילות" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="פעילות קבועה (א׳-ה׳)" />
        <Button type="submit" icon={<Plus className="size-4" />} aria-label="הוספה" />
      </form>
    </Card>
  );
}

function WeeklyGoals() {
  const goals = useStore((s) => s.weeklyGoals);
  const patch = useStore((s) => s.patch);
  const wk = weekKey(dateKey());
  const list = goals.filter((g) => g.week === wk);
  const prev = goals.filter((g) => g.week === addDays(wk, -7));
  const [title, setTitle] = useState("");
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <SectionTitle action={<Badge>{list.filter((g) => g.done).length}/{list.length}</Badge>}><span className="flex items-center gap-2"><Target className="size-4 text-accent" /> השבוע ({heDate(wk)})</span></SectionTitle>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!title.trim()) return; patch((s) => ({ weeklyGoals: [...s.weeklyGoals, { id: uid("wg"), week: wk, title: title.trim(), done: false }] })); setTitle(""); }}>
          <Input aria-label="יעד" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="יעד לשבוע (עד 3 מומלץ)" />
          <Button type="submit" icon={<Plus className="size-4" />}>הוספה</Button>
        </form>
        {list.map((g) => (
          <div key={g.id} className="flex items-center gap-2">
            <button onClick={() => patch((s) => ({ weeklyGoals: s.weeklyGoals.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)) }))} aria-pressed={g.done} className={cn("flex min-h-12 flex-1 items-center gap-3 rounded-2xl border px-3 text-start text-sm", g.done ? "border-green/40 bg-green-soft" : "border-line bg-white")}>
              <span className={cn("grid size-7 place-items-center rounded-lg border-2", g.done ? "border-green bg-green text-white" : "border-line")}>{g.done && <Check className="size-4" />}</span>{g.title}
            </button>
            <button aria-label="מחיקה" onClick={() => patch((s) => ({ weeklyGoals: s.weeklyGoals.filter((x) => x.id !== g.id) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
          </div>
        ))}
      </Card>
      <Card>
        <SectionTitle>שבוע שעבר</SectionTitle>
        {prev.length ? <ul className="space-y-1 text-sm">{prev.map((g) => <li key={g.id} className={g.done ? "text-green" : "text-muted"}>{g.done ? "✓" : "○"} {g.title}</li>)}</ul> : <p className="text-sm text-muted">אין יעדים מהשבוע שעבר.</p>}
      </Card>
    </div>
  );
}

function Challenges() {
  const list = useStore((s) => s.challenges);
  const patch = useStore((s) => s.patch);
  const [title, setTitle] = useState("");
  const [days, setDays] = useState(14);
  const today = dateKey();
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <SectionTitle>אתגר חדש</SectionTitle>
        <Input aria-label="שם האתגר" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="למשל: 14 ימים בלי טלפון במיטה" />
        <div className="flex flex-wrap gap-1.5">{[7, 14, 21, 30].map((n) => <Chip key={n} active={days === n} onClick={() => setDays(n)}>{n} ימים</Chip>)}</div>
        <Button disabled={!title.trim()} icon={<Plus className="size-4" />} onClick={() => { patch((s) => ({ challenges: [{ id: uid("ch"), title: title.trim(), days, start: today, log: [] }, ...s.challenges] })); setTitle(""); }}>התחלת אתגר</Button>
      </Card>
      <div className="space-y-3">
        {list.map((c) => {
          const end = addDays(c.start, c.days - 1);
          const doneToday = c.log.includes(today);
          const over = today > end;
          return (
            <Card key={c.id} className="space-y-2 p-4">
              <div className="flex items-center justify-between gap-2"><span className="font-semibold">{c.title}</span><button aria-label="מחיקה" onClick={() => patch((s) => ({ challenges: s.challenges.filter((x) => x.id !== c.id) }))} className="grid size-8 place-items-center text-dim"><Trash2 className="size-4" /></button></div>
              <ProgressBar value={(c.log.length / c.days) * 100} />
              <div className="flex flex-wrap gap-1">{Array.from({ length: c.days }, (_, i) => { const d = addDays(c.start, i); return <span key={d} title={heDate(d)} className={cn("size-4 rounded", c.log.includes(d) ? "bg-green" : d < today ? "bg-surface-3" : "border border-line")} />; })}</div>
              <div className="flex items-center justify-between text-xs text-dim"><span>{c.log.length}/{c.days} ימים · עד {heDate(end)}</span>
                {!over && <Button size="sm" variant={doneToday ? "green" : "secondary"} icon={<Check className="size-4" />} onClick={() => patch((s) => ({ challenges: s.challenges.map((x) => (x.id === c.id ? { ...x, log: doneToday ? x.log.filter((d) => d !== today) : [...x.log, today] } : x)) }))}>{doneToday ? "סומן היום" : "סימון היום"}</Button>}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function ProgressCalendar() {
  const habits = useStore((s) => s.habits);
  const log = useStore((s) => s.habitLog);
  const moduleDone = useStore((s) => s.moduleDone);
  const today = dateKey();
  const start = addDays(today, -parseKey(today).getDay() - 7 * 5);
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const pct = (d: string) => {
    const due = habits.filter((h) => !h.archived && h.days.includes(parseKey(d).getDay()) && h.createdAt <= d);
    if (!due.length) return (moduleDone[d]?.length ?? 0) > 0 ? 0.5 : null;
    return (log[d] ?? []).filter((id) => due.some((h) => h.id === id)).length / due.length;
  };
  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><CalendarDays className="size-4 text-accent" /> 6 השבועות האחרונים</span></SectionTitle>
      <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-dim">{DAYS.map((d) => <span key={d}>{d}</span>)}</div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((d) => {
          const v = d > today ? null : pct(d);
          return <span key={d} title={`${heDate(d)}${v !== null ? `: ${Math.round(v * 100)}%` : ""}`} className={cn("grid aspect-square place-items-center rounded-lg text-[11px]", d === today && "ring-2 ring-accent")} style={{ background: v === null ? "var(--surface-2)" : `color-mix(in srgb, var(--accent) ${Math.round(15 + v * 85)}%, var(--surface-3))`, color: v !== null && v > 0.5 ? "white" : undefined }}>{parseKey(d).getDate()}</span>;
        })}
      </div>
      <p className="text-xs text-dim">הצבע מראה כמה מההרגלים של אותו יום בוצעו.</p>
    </Card>
  );
}

function Achievements() {
  const s = useStore();
  const xp = computeXP(s);
  const lvl = levelFor(xp);
  const totalHabitChecks = Object.values(s.habitLog).reduce((a, b) => a + b.length, 0);
  const longest = useMemo(() => Math.max(0, ...s.habits.map((h) => habitStreak(h.id, s.habitLog))), [s.habits, s.habitLog]);
  const list = [
    { id: "first-habit", title: "הרגל ראשון", ok: s.habits.length > 0 },
    { id: "ten-checks", title: "10 סימוני הרגלים", ok: totalHabitChecks >= 10 },
    { id: "fifty-checks", title: "50 סימוני הרגלים", ok: totalHabitChecks >= 50 },
    { id: "streak-7", title: "רצף של 7 ימים בהרגל", ok: longest >= 7 },
    { id: "streak-21", title: "רצף של 21 ימים בהרגל", ok: longest >= 21 },
    { id: "challenge", title: "סיום אתגר", ok: s.challenges.some((c) => c.log.length >= c.days) },
    { id: "goals", title: "כל יעדי השבוע הושלמו", ok: (() => { const g = s.weeklyGoals.filter((x) => x.week === weekKey(dateKey())); return g.length > 0 && g.every((x) => x.done); })() },
    { id: "sleep-week", title: "שבוע של תיעוד שינה", ok: Object.keys(s.sleepLog).length >= 7 },
    { id: "water-week", title: "שבוע של תיעוד שתייה", ok: Object.keys(s.water).length >= 7 },
    { id: "workouts-10", title: "10 אימונים", ok: s.workouts.length >= 10 },
    { id: "mood-week", title: "שבוע של צ׳ק-אין מצב רוח", ok: Object.keys(s.moods).length >= 7 },
    { id: "all-modules", title: "פעולה בכל 12 המודולים", ok: MODULE_IDS.every((m) => Object.values(s.moduleDone).some((ks) => ks.some((k) => k.startsWith(`${m}:`)))) },
  ];
  return (
    <div className="space-y-4">
      <Card className="space-y-2">
        <SectionTitle><span className="flex items-center gap-2"><Trophy className="size-4 text-accent" /> XP ורמה</span></SectionTitle>
        <div className="flex items-end justify-between"><div><div className="text-3xl font-extrabold">{xp} XP</div><div className="text-sm text-muted">רמה {lvl.level}: {lvl.name}</div></div>{lvl.next && <span className="text-xs text-dim">עוד {lvl.toNext} XP לרמה הבאה</span>}</div>
        <ProgressBar value={lvl.progress * 100} />
        <p className="text-xs text-dim">XP מגיע ממשימות, צ׳ק-אינים, אימונים, פעולות במודולים, הרגלים וימי אתגר.</p>
      </Card>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {list.map((a) => (
          <Card key={a.id} className={cn("flex items-center gap-3 p-4", !a.ok && "opacity-60")}>
            <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", a.ok ? "bg-gradient-to-br from-[#ffd36e] to-[#f0a52a] text-white" : "bg-surface-2 text-dim")}><Award className="size-5" /></span>
            <span className="text-sm font-semibold">{a.title}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}
