"use client";
import { useState } from "react";
import { Moon, Sun, Plus, Trash2, Check, Play, BedDouble } from "lucide-react";
import { useStore } from "@/lib/store";
import { hoursBetween, timeToMinutes, type EveningRoutine, type RoutineStep } from "@/lib/life";
import { ageOf } from "@/lib/moduleContext";
import { cn, dateKey, heDate, heDayShort, lastNDays, uid } from "@/lib/utils";
import { Badge, Button, Card, Field, Input, SectionTitle, Segmented, Textarea } from "@/components/ui";
import { ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, ProgressChart, Scale, Stat, TodayActions } from "@/components/life/ModuleKit";

const STEP_LIBRARY: RoutineStep[] = [
  { id: "screens", title: "מסכים כבויים / מצב לילה", minutes: 1 },
  { id: "clothes", title: "הכנת בגדים ותיק למחר", minutes: 3 },
  { id: "teeth", title: "צחצוח וחוט דנטלי", minutes: 3 },
  { id: "face", title: "שטיפת פנים ולחות", minutes: 3 },
  { id: "shower", title: "מקלחת חמימה", minutes: 10 },
  { id: "room", title: "חדר חשוך, שקט וקריר", minutes: 1 },
  { id: "plan", title: "3 משימות למחר על דף", minutes: 2 },
  { id: "journal", title: "3 דברים טובים מהיום", minutes: 3 },
  { id: "stretch", title: "מתיחות עדינות", minutes: 5 },
  { id: "breathe", title: "נשימה איטית (נשיפה ארוכה)", minutes: 3 },
  { id: "read", title: "קריאה בספר", minutes: 10 },
];

const ENV = [
  { id: "dark", title: "חדר חשוך (וילון או מסכת עיניים)" },
  { id: "cool", title: "טמפרטורה נוחה וקרירה" },
  { id: "quiet", title: "שקט, או אטמי אוזניים" },
  { id: "phone", title: "טלפון מחוץ להישג יד" },
  { id: "bed", title: "המיטה משמשת לשינה, לא לעבודה" },
  { id: "caffeine", title: "בלי קפאין אחרי הצהריים" },
  { id: "meal", title: "בלי ארוחה כבדה ממש לפני השינה" },
  { id: "light", title: "אור יום בבוקר" },
];

function buildRoutine(minutes: 5 | 10 | 20): RoutineStep[] {
  const order = minutes === 5 ? ["screens", "teeth", "room"] : minutes === 10 ? ["screens", "clothes", "teeth", "face"] : ["screens", "clothes", "shower", "teeth", "plan"];
  return order.map((id) => STEP_LIBRARY.find((s) => s.id === id)!);
}

export default function SleepPage() {
  const log = useStore((s) => s.sleepLog);
  const goal = useStore((s) => s.sleepGoal);
  const age = ageOf(useStore.getState());
  const need = age !== null && age < 18 ? 8 : 7;
  const today = dateKey();
  const days = lastNDays(14);
  const nights = days.map((d) => log[d]).filter(Boolean);
  const avg = nights.length ? Math.round((nights.reduce((a, n) => a + n!.hours, 0) / nights.length) * 10) / 10 : null;
  const devs = nights.map((n) => {
    let d = timeToMinutes(n!.bed) - timeToMinutes(goal.bed);
    if (d > 720) d -= 1440;
    if (d < -720) d += 1440;
    return Math.abs(d);
  });
  const consistency = nights.length >= 3 ? Math.round(devs.reduce((a, b) => a + b, 0) / devs.length) : null;

  return (
    <div className="space-y-5">
      <ModuleHero
        id="sleep"
        stat={
          <div className="grid grid-cols-3 gap-2">
            <Stat label="הלילה" value={log[today] ? `${log[today].hours}ש׳` : "—"} />
            <Stat label="ממוצע 14 יום" value={avg ? `${avg}ש׳` : "—"} sub={`מומלץ ${need}+`} />
            <Stat label="סטייה מהיעד" value={consistency !== null ? `${consistency} דק׳` : "—"} sub="שעת שינה" />
          </div>
        }
      />
      <ModuleTabs
        tabs={[
          { id: "today", label: "היום", content: <div className="grid gap-4 lg:grid-cols-2"><SleepLogForm /><div className="space-y-4"><TodayActions id="sleep" /><ScheduleCard /></div></div> },
          { id: "routine", label: "שגרת ערב", content: <EveningRoutines /> },
          { id: "env", label: "סביבת שינה", content: <EnvChecklist /> },
          {
            id: "progress",
            label: "התקדמות",
            content: (
              <div className="space-y-4">
                <ProgressChart title="שעות שינה, 14 ימים" unit="שעות" target={need} data={days.map((d) => ({ label: heDayShort(d), value: log[d]?.hours ?? 0 }))} />
                <ProgressChart title="סטייה משעת השינה המתוכננת (דקות)" unit="דק׳" data={days.map((d) => {
                  const n = log[d];
                  if (!n) return { label: heDayShort(d), value: 0 };
                  let dev = timeToMinutes(n.bed) - timeToMinutes(goal.bed);
                  if (dev > 720) dev -= 1440;
                  if (dev < -720) dev += 1440;
                  return { label: heDayShort(d), value: Math.abs(dev) };
                })} />
                <ProgressChart title="אנרגיה בבוקר (1-5)" unit="" data={days.map((d) => ({ label: heDayShort(d), value: log[d]?.energy ?? 0 }))} />
                <SleepHistory />
              </div>
            ),
          },
          { id: "tips", label: "טיפים", content: <ModuleTips id="sleep" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="sleep" /> },
          { id: "ai", label: "המלצה אישית", content: <ModuleAI id="sleep" prompts={["איך להירדם מהר יותר?", "שגרת ערב של 10 דקות בשבילי", "קשה לי לקום בבוקר"]} /> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="sleep" /> },
        ]}
      />
    </div>
  );
}

function SleepLogForm() {
  const today = dateKey();
  const existing = useStore((s) => s.sleepLog[today]);
  const goal = useStore((s) => s.sleepGoal);
  const patch = useStore((s) => s.patch);
  const [bed, setBed] = useState(existing?.bed ?? goal.bed);
  const [wake, setWake] = useState(existing?.wake ?? goal.wake);
  const [quality, setQuality] = useState(existing?.quality ?? 3);
  const [energy, setEnergy] = useState(existing?.energy ?? 3);
  const [note, setNote] = useState(existing?.note ?? "");
  const [saved, setSaved] = useState(false);
  const hours = hoursBetween(bed, wake);
  function save() {
    patch((s) => ({
      sleepLog: { ...s.sleepLog, [today]: { date: today, bed, wake, hours, quality, energy, note: note.trim() || undefined } },
      moduleDone: { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "sleep:log"])] },
      checkins: s.checkins[today] ? { ...s.checkins, [today]: { ...s.checkins[today], sleepHours: hours } } : s.checkins,
    }));
    setSaved(true);
  }
  return (
    <Card className="space-y-4">
      <SectionTitle><span className="flex items-center gap-2"><BedDouble className="size-4 text-accent" /> הלילה שעבר</span></SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <Field label="הלכתי לישון"><Input id="sleep-bed" type="time" value={bed} onChange={(e) => setBed(e.target.value)} /></Field>
        <Field label="קמתי"><Input id="sleep-wake" type="time" value={wake} onChange={(e) => setWake(e.target.value)} /></Field>
      </div>
      <div className="rounded-2xl bg-accent-soft p-3 text-center"><span className="text-3xl font-extrabold text-accent-strong">{hours}</span> <span className="text-sm text-muted">שעות</span></div>
      <Scale label="איכות השינה" value={quality} onChange={setQuality} low="גרועה" high="מצוינת" />
      <Scale label="יומן אנרגיה בבוקר" value={energy} onChange={setEnergy} low="עייף/ה" high="מלא/ת אנרגיה" />
      <Field label="הערה (אופציונלי)"><Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="למשל: התעוררתי באמצע הלילה, קפה מאוחר" maxLength={300} className="min-h-16" /></Field>
      <Button className="w-full" onClick={save} icon={saved ? <Check className="size-4" /> : undefined}>{saved ? "נשמר" : existing ? "עדכון" : "שמירה"}</Button>
    </Card>
  );
}

function ScheduleCard() {
  const goal = useStore((s) => s.sleepGoal);
  const patch = useStore((s) => s.patch);
  const hours = hoursBetween(goal.bed, goal.wake);
  return (
    <Card className="space-y-3">
      <SectionTitle>לוח שינה קבוע</SectionTitle>
      <div className="grid grid-cols-2 gap-3">
        <Field label="שעת שינה"><Input id="goal-bed" type="time" value={goal.bed} onChange={(e) => patch((s) => ({ sleepGoal: { ...s.sleepGoal, bed: e.target.value } }))} /></Field>
        <Field label="שעת קימה"><Input id="goal-wake" type="time" value={goal.wake} onChange={(e) => patch((s) => ({ sleepGoal: { ...s.sleepGoal, wake: e.target.value } }))} /></Field>
      </div>
      <p className="text-sm text-muted">לוח הזמנים נותן <b className="text-fg">{hours}</b> שעות במיטה. אותה שעת קימה גם בסופי שבוע עוזרת לשעון הביולוגי.</p>
    </Card>
  );
}

function EveningRoutines() {
  const routines = useStore((s) => s.eveningRoutines);
  const patch = useStore((s) => s.patch);
  const [mins, setMins] = useState<"5" | "10" | "20">("10");
  const [steps, setSteps] = useState<RoutineStep[]>(buildRoutine(10));
  const [name, setName] = useState("");
  const [running, setRunning] = useState<EveningRoutine | null>(null);
  const [checked, setChecked] = useState<string[]>([]);
  const total = steps.reduce((a, s) => a + s.minutes, 0);
  const limit = Number(mins);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <SectionTitle>בניית שגרת ערב</SectionTitle>
        <Segmented<"5" | "10" | "20"> value={mins} onChange={(v) => { setMins(v); setSteps(buildRoutine(Number(v) as 5 | 10 | 20)); }} options={[{ value: "5", label: "5 דקות" }, { value: "10", label: "10 דקות" }, { value: "20", label: "20 דקות" }]} />
        <div className="flex flex-wrap gap-1.5">
          {STEP_LIBRARY.map((st) => {
            const on = steps.some((x) => x.id === st.id);
            return (
              <button key={st.id} onClick={() => setSteps(on ? steps.filter((x) => x.id !== st.id) : [...steps, st])} aria-pressed={on} className={cn("min-h-9 rounded-full border px-3 text-xs", on ? "border-accent bg-accent-soft text-accent-strong" : "border-line bg-white text-muted")}>
                {st.title} · {st.minutes}׳
              </button>
            );
          })}
        </div>
        <p className={cn("text-sm", total > limit ? "text-warn" : "text-muted")}>סה״כ {total} דקות{total > limit ? ` (יותר מ-${limit}, אפשר להוריד שלב)` : ""}</p>
        <div className="flex gap-2">
          <Input aria-label="שם השגרה" value={name} onChange={(e) => setName(e.target.value)} placeholder={`שגרת ${mins} דקות`} />
          <Button disabled={!steps.length} icon={<Plus className="size-4" />} onClick={() => { patch((s) => ({ eveningRoutines: [...s.eveningRoutines, { id: uid("ev"), name: name.trim() || `שגרת ${mins} דקות`, minutes: Number(mins) as 5 | 10 | 20, steps }] })); setName(""); }}>שמירה</Button>
        </div>
      </Card>
      <div className="space-y-3">
        {running ? (
          <Card className="space-y-3">
            <SectionTitle action={<Badge tone="accent">{checked.length}/{running.steps.length}</Badge>}><span className="flex items-center gap-2"><Moon className="size-4 text-accent" /> {running.name}</span></SectionTitle>
            <ol className="space-y-2">
              {running.steps.map((st) => {
                const on = checked.includes(st.id);
                return (
                  <li key={st.id}>
                    <button onClick={() => setChecked(on ? checked.filter((x) => x !== st.id) : [...checked, st.id])} className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl border px-3 text-start text-sm", on ? "border-green/40 bg-green-soft" : "border-line bg-white")}>
                      <span className={cn("grid size-7 place-items-center rounded-lg border-2", on ? "border-green bg-green text-white" : "border-line")}>{on && <Check className="size-4" />}</span>
                      <span className="flex-1">{st.title}</span><span className="text-xs text-dim">{st.minutes}׳</span>
                    </button>
                  </li>
                );
              })}
            </ol>
            <Button variant={checked.length === running.steps.length ? "green" : "secondary"} className="w-full" onClick={() => {
              if (checked.length === running.steps.length) useStore.getState().patch((s) => ({ moduleDone: { ...s.moduleDone, [dateKey()]: [...new Set([...(s.moduleDone[dateKey()] ?? []), "sleep:routine"])] } }));
              setRunning(null);
              setChecked([]);
            }}>{checked.length === running.steps.length ? "סיימתי, לילה טוב" : "סגירה"}</Button>
          </Card>
        ) : null}
        <Card>
          <SectionTitle>השגרות שלי</SectionTitle>
          {routines.length ? (
            <ul className="space-y-2">
              {routines.map((r) => (
                <li key={r.id} className="flex items-center gap-2 rounded-2xl border border-line bg-white p-3">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{r.name}</div>
                    <div className="truncate text-xs text-muted">{r.steps.map((x) => x.title).join(" · ")}</div>
                  </div>
                  <Button size="sm" icon={<Play className="size-4" />} onClick={() => { setRunning(r); setChecked([]); }}>התחלה</Button>
                  <button aria-label="מחיקה" onClick={() => patch((s) => ({ eveningRoutines: s.eveningRoutines.filter((x) => x.id !== r.id) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">עוד אין שגרות. בנה/י אחת של 5, 10 או 20 דקות.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

function EnvChecklist() {
  const env = useStore((s) => s.sleepEnv);
  const patch = useStore((s) => s.patch);
  return (
    <Card className="space-y-3">
      <SectionTitle action={<Badge tone={env.length === ENV.length ? "green" : "default"}>{env.length}/{ENV.length}</Badge>}>סביבת השינה שלי</SectionTitle>
      <ul className="grid gap-2 sm:grid-cols-2">
        {ENV.map((e) => {
          const on = env.includes(e.id);
          return (
            <li key={e.id}>
              <button onClick={() => patch((s) => ({ sleepEnv: on ? s.sleepEnv.filter((x) => x !== e.id) : [...s.sleepEnv, e.id] }))} aria-pressed={on} className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl border px-3 text-start text-sm", on ? "border-green/40 bg-green-soft" : "border-line bg-white")}>
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg border-2", on ? "border-green bg-green text-white" : "border-line")}>{on && <Check className="size-4" />}</span>
                {e.title}
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-dim">מוצרים שיכולים לעזור: מסכת שינה, אטמי אוזניים, וילון האפלה. אפשר לשמור אותם במרכז המוצרים.</p>
    </Card>
  );
}

function SleepHistory() {
  const log = useStore((s) => s.sleepLog);
  const patch = useStore((s) => s.patch);
  const list = Object.values(log).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 21);
  return (
    <Card>
      <SectionTitle>היסטוריה</SectionTitle>
      {list.length ? (
        <ul className="divide-y divide-line">
          {list.map((n) => (
            <li key={n.date} className="flex items-center gap-3 py-2.5 text-sm">
              <span className="w-20 shrink-0 font-semibold">{heDate(n.date)}</span>
              <span className="flex-1 text-muted"><Moon className="inline size-3.5" /> {n.bed} · <Sun className="inline size-3.5" /> {n.wake} · {n.hours}ש׳ · איכות {n.quality}/5{n.energy ? ` · אנרגיה ${n.energy}/5` : ""}</span>
              <button aria-label="מחיקה" onClick={() => patch((s) => { const x = { ...s.sleepLog }; delete x[n.date]; return { sleepLog: x }; })} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">עוד לא תועדו לילות.</p>
      )}
    </Card>
  );
}
