"use client";
import { GlassWater, Undo2, Info, Dumbbell, Sun } from "lucide-react";
import { useStore } from "@/lib/store";
import { ageOf, hydrationRange } from "@/lib/moduleContext";
import { cn, dateKey, heDate, heDayShort, lastNDays } from "@/lib/utils";
import { Button, Card, SectionTitle, Segmented } from "@/components/ui";
import { useWeather } from "@/components/WeatherCard";
import { ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, ProgressChart, Stat, TodayActions } from "@/components/life/ModuleKit";

function useRange() {
  const s = useStore.getState();
  const workouts7 = useStore((st) => st.workouts.filter((w) => lastNDays(7).includes(w.date)).length);
  const trainedToday = useStore((st) => st.workouts.some((w) => w.date === dateKey()));
  const { weather } = useWeather();
  const base = hydrationRange(ageOf(s), workouts7);
  const hot = weather?.kind === "hot";
  return { low: base.low + (hot ? 300 : 0) + (trainedToday ? 400 : 0), high: base.high + (hot ? 600 : 0) + (trainedToday ? 600 : 0), hot, trainedToday, temp: weather?.temp };
}

export default function HydrationPage() {
  const water = useStore((s) => s.water);
  const today = dateKey();
  const total = (water[today] ?? []).reduce((a, b) => a + b, 0);
  const r = useRange();
  const days = lastNDays(14);
  return (
    <div className="space-y-5">
      <ModuleHero
        id="hydration"
        stat={
          <div className="grid grid-cols-2 gap-2">
            <Stat label="היום" value={`${total} מ״ל`} />
            <Stat label="טווח מותאם" value={`${(r.low / 1000).toFixed(1)}-${(r.high / 1000).toFixed(1)} ל׳`} sub="לא יעד קשיח" />
          </div>
        }
      />
      <ModuleTabs
        tabs={[
          { id: "today", label: "היום", content: <div className="grid gap-4 lg:grid-cols-2"><WaterTracker /><div className="space-y-4"><Guidance /><TodayActions id="hydration" /></div></div> },
          {
            id: "history",
            label: "היסטוריה",
            content: (
              <div className="space-y-4">
                <ProgressChart title="שתייה ביום (מ״ל)" unit="מ״ל" target={r.low} data={days.map((d) => ({ label: heDayShort(d), value: (water[d] ?? []).reduce((a, b) => a + b, 0) }))} />
                <Card>
                  <SectionTitle>יומן שתייה</SectionTitle>
                  <ul className="divide-y divide-line">
                    {[...days].reverse().filter((d) => water[d]?.length).map((d) => (
                      <li key={d} className="flex justify-between py-2 text-sm"><span className="font-semibold">{d === today ? "היום" : heDate(d)}</span><span className="text-muted">{(water[d] ?? []).reduce((a, b) => a + b, 0)} מ״ל · {water[d].length} פעמים</span></li>
                    ))}
                  </ul>
                </Card>
              </div>
            ),
          },
          { id: "tips", label: "טיפים", content: <ModuleTips id="hydration" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="hydration" /> },
          { id: "ai", label: "המלצה אישית", content: <ModuleAI id="hydration" prompts={["כמה לשתות ביום אימון?", "קשה לי לזכור לשתות"]} /> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="hydration" /> },
        ]}
      />
    </div>
  );
}

function WaterTracker() {
  const today = dateKey();
  const entries = useStore((s) => s.water[today]);
  const cup = useStore((s) => s.cupMl);
  const patch = useStore((s) => s.patch);
  const r = useRange();
  const total = (entries ?? []).reduce((a, b) => a + b, 0);
  const pct = Math.min(100, Math.round((total / r.high) * 100));
  const add = (ml: number) =>
    patch((s) => ({
      water: { ...s.water, [today]: [...(s.water[today] ?? []), ml] },
      checkins: s.checkins[today] ? { ...s.checkins, [today]: { ...s.checkins[today], waterGlasses: Math.round(([...(s.water[today] ?? []), ml].reduce((a, b) => a + b, 0)) / 250) } } : s.checkins,
    }));
  return (
    <Card className="space-y-4">
      <SectionTitle><span className="flex items-center gap-2"><GlassWater className="size-4 text-accent" /> מה שתיתי היום</span></SectionTitle>
      <div className="flex items-end justify-center gap-6">
        <div className="relative h-48 w-28 overflow-hidden rounded-b-[36px] rounded-t-xl border-4 border-accent/30 bg-white shadow-inner" aria-label={`${total} מ״ל`}>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-accent to-[#8dd8ff] transition-all duration-500" style={{ height: `${pct}%` }} />
          <div className="absolute inset-x-0 border-t-2 border-dashed border-green" style={{ bottom: `${Math.min(100, (r.low / r.high) * 100)}%` }} title="תחילת הטווח" />
        </div>
        <div className="pb-2">
          <div className="text-4xl font-extrabold text-accent-strong">{total}</div>
          <div className="text-sm text-muted">מ״ל</div>
          <div className="mt-1 text-xs text-dim">טווח: {r.low}-{r.high}</div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {[cup, 500, 150].map((ml, i) => (
          <Button key={i} variant={i === 0 ? "primary" : "secondary"} onClick={() => add(ml)}>+{ml} מ״ל</Button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="flex-1">
          <Segmented<string> value={String(cup)} onChange={(v) => patch(() => ({ cupMl: Number(v) }))} options={[{ value: "200", label: "כוס 200" }, { value: "250", label: "כוס 250" }, { value: "330", label: "330" }]} />
        </div>
        <Button size="sm" variant="ghost" icon={<Undo2 className="size-4" />} disabled={!entries?.length} onClick={() => patch((s) => ({ water: { ...s.water, [today]: (s.water[today] ?? []).slice(0, -1) } }))}>ביטול</Button>
      </div>
      {entries?.length ? <p className="text-xs text-dim">{entries.length} פעמים היום</p> : null}
    </Card>
  );
}

function Guidance() {
  const r = useRange();
  return (
    <Card className="space-y-2 text-sm">
      <SectionTitle><span className="flex items-center gap-2"><Info className="size-4 text-accent" /> למה הטווח הזה</span></SectionTitle>
      <p className="text-muted">הטווח מתחיל מהמלצה כללית ומשתנה לפי הגיל שלך, האימונים ומזג האוויר. הוא נקודת התחלה, לא יעד שחייבים לעמוד בו.</p>
      <ul className="space-y-1.5">
        <li className={cn("flex items-center gap-2", r.trainedToday ? "text-fg" : "text-dim")}><Dumbbell className="size-4" /> {r.trainedToday ? "התאמנת היום: הטווח עלה. לשתות לפני, במהלך ואחרי." : "אין אימון מתועד היום."}</li>
        <li className={cn("flex items-center gap-2", r.hot ? "text-fg" : "text-dim")}><Sun className="size-4" /> {r.hot ? `חם היום (${r.temp}°): הטווח עלה.` : r.temp !== undefined ? `${r.temp}° היום.` : "מזג אוויר לא זמין."}</li>
      </ul>
      <p className="text-xs text-dim">שתן בהיר בדרך כלל מעיד ששותים מספיק. אין צורך לשתות כמויות גדולות בבת אחת.</p>
    </Card>
  );
}
