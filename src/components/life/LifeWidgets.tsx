"use client";
import Link from "next/link";
import { ArrowLeft, Sparkles, LayoutGrid } from "lucide-react";
import { useStore } from "@/lib/store";
import { MODULES } from "@/data/modules";
import { lifeSummary, hydrationRange, ageOf } from "@/lib/moduleContext";
import type { ModuleId } from "@/lib/life";
import { dateKey, parseKey } from "@/lib/utils";
import { Card, SectionTitle } from "@/components/ui";
import { MODULE_ICON } from "./ModuleKit";

type S = ReturnType<typeof useStore.getState>;

/** One line of status per module, from the user's own data. */
export function moduleStatus(id: ModuleId, s: S): string {
  const L = lifeSummary(s);
  switch (id) {
    case "sleep": return L.sleep.lastNight ? `הלילה ${L.sleep.lastNight} שעות · ממוצע ${L.sleep.avg7 ?? "—"}` : L.sleep.avg7 ? `ממוצע ${L.sleep.avg7} שעות` : "עוד לא תועד";
    case "nutrition": return L.nutrition.mealsToday ? `${L.nutrition.mealsToday} ארוחות · ${L.nutrition.proteinToday} ג׳ חלבון` : "אין ארוחות היום";
    case "hydration": return `${L.water.todayMl} מ״ל היום`;
    case "fitness": return `${L.fitness.workouts7} אימונים השבוע · ${L.fitness.minutes7} דק׳`;
    case "posture": return L.posture.sessions7 ? `${L.posture.sessions7} סשנים השבוע` : "אין סשנים השבוע";
    case "stress": return L.stress.today ? `מצב רוח ${L.stress.today.mood}/5 · סטרס ${L.stress.today.stress}/5` : "אין צ׳ק-אין היום";
    case "vitamins": return `${s.journal.filter((j) => j.module === "vitamins").length} שאלות לאיש מקצוע`;
    case "hygiene": return `${(s.moduleDone[L.today] ?? []).filter((k) => k.startsWith("hygiene:daily:")).length}/8 ברשימה היומית`;
    case "style": return `${L.style.wardrobe} פריטים · ${L.style.outfits} לוקים`;
    case "confidence": return `${L.confidence.challengesDone} אתגרים · ${L.confidence.practice7} תרגולים השבוע`;
    case "habits": return L.habits.today ? `${L.habits.doneToday}/${L.habits.today} הרגלים היום` : `${L.habits.active} הרגלים פעילים`;
    case "products": return `${L.products.owned} ברשותי · ${L.products.wishlist} משאלות`;
  }
}

/** Up to 3 most useful next steps across all modules (kept short so it doesn't overwhelm). */
export function focusActions(s: S): { text: string; href: string; module: ModuleId }[] {
  const L = lifeSummary(s);
  const out: { text: string; href: string; module: ModuleId }[] = [];
  const hour = new Date().getHours();
  if (!L.sleep.lastNight && hour < 14) out.push({ text: "לתעד את השינה של הלילה", href: "/sleep", module: "sleep" });
  if (!L.face.checkedToday && hour >= 5 && hour < 12) out.push({ text: "בדיקת בוקר לנפיחות (דקה)", href: "/face-check", module: "hydration" });
  if (!L.stress.today) out.push({ text: "צ׳ק-אין מצב רוח של דקה", href: "/stress", module: "stress" });
  if (L.habits.today > L.habits.doneToday && hour >= 17) out.push({ text: `לסמן הרגלים (${L.habits.doneToday}/${L.habits.today})`, href: "/habits", module: "habits" });
  const range = hydrationRange(ageOf(s), L.fitness.workouts7);
  if (hour >= 13 && L.water.todayMl < range.low / 2) out.push({ text: "כוס מים עכשיו", href: "/hydration", module: "hydration" });
  const planned = s.trainingCalendar[L.today];
  if (planned && !s.workouts.some((w) => w.date === L.today)) out.push({ text: "האימון המתוכנן להיום", href: "/training", module: "fitness" });
  if (L.upcomingEvent && L.upcomingEvent.date <= dateKey(new Date(Date.now() + 3 * 86400000))) out.push({ text: `לתכנן לבוש ל${L.upcomingEvent.title}`, href: "/fashion", module: "style" });
  if (!L.nutrition.mealsToday && hour >= 12) out.push({ text: "לתעד ארוחה", href: "/nutrition", module: "nutrition" });
  if ((L.sleep.avg7 ?? 8) < 7 && hour >= 20) out.push({ text: "שגרת ערב קצרה כדי להירדם מוקדם", href: "/sleep", module: "sleep" });
  if (!L.posture.sessions7) out.push({ text: "5 דקות ניידות לצוואר ולכתפיים", href: "/posture", module: "posture" });
  return out.slice(0, 3);
}

/** Cross-module observations (only when the data supports them). */
export function insights(s: S): string[] {
  const L = lifeSummary(s);
  const out: string[] = [];
  if ((L.sleep.avg7 ?? 9) < 7 && (L.stress.avgStress7 ?? 0) >= 3.5) out.push("השבוע שינה נמוכה וסטרס גבוה הופיעו יחד. שגרת ערב קצרה יכולה לעזור לשניהם.");
  if (L.fitness.workouts7 >= 4) out.push(`${L.fitness.workouts7} אימונים השבוע: כדאי לשים לב לשתייה, לחלבון ולשינה כדי להתאושש.`);
  if ((L.posture.avgStiffness ?? 0) >= 3.5) out.push("דיווחת על נוקשות גבוהה: הפסקות תנועה בזמן ישיבה יכולות לעזור.");
  if (L.upcomingEvent) out.push(`אירוע קרוב (${L.upcomingEvent.title}): לבוש, בושם וטיפוח מתוכננים במצב יציאה.`);
  return out.slice(0, 3);
}

export function LifeSummaryCard() {
  const s = useStore();
  const day = parseKey(dateKey()).getDay();
  const ids: ModuleId[] = ["sleep", "hydration", "stress", "habits", "fitness", "nutrition"];
  const focus = focusActions(s);
  const doneAll = MODULES.reduce((a, m) => a + m.actions.filter((x) => (s.moduleDone[dateKey()] ?? []).includes(`${m.id}:${x.id}`)).length, 0);
  return (
    <Card className="space-y-3">
      <SectionTitle action={<Link href="/life" className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-accent"><LayoutGrid className="size-3.5" /> כל 12 התחומים</Link>}>
        <span className="flex items-center gap-2"><Sparkles className="size-4 text-accent" /> החיים שלך היום</span>
      </SectionTitle>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ids.map((id) => {
          const Icon = MODULE_ICON[id];
          const m = MODULES.find((x) => x.id === id)!;
          return (
            <Link key={id} href={m.href} className="flex min-h-14 items-center gap-2 rounded-2xl border border-line bg-white p-2.5 text-sm transition hover:border-accent/40">
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Icon className="size-4" /></span>
              <span className="min-w-0"><span className="block text-xs text-dim">{m.title}</span><span className="block truncate text-[13px] font-medium">{moduleStatus(id, s)}</span></span>
            </Link>
          );
        })}
      </div>
      {focus.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-xs font-semibold text-muted">הצעד הבא</div>
          {focus.map((f) => (
            <Link key={f.text} href={f.href} className="flex min-h-11 items-center gap-2 rounded-xl bg-accent-soft px-3 text-sm font-medium text-accent-strong">
              <span className="flex-1">{f.text}</span><ArrowLeft className="size-4" />
            </Link>
          ))}
        </div>
      )}
      <p className="text-[11px] text-dim">{doneAll} פעולות במודולים היום{day === 6 ? " · שבת שלום" : ""}</p>
    </Card>
  );
}
