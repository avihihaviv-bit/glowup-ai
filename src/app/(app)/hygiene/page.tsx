"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ShowerHead, WashingMachine, Hand, SprayCan, Package, WandSparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { addDays, cn, dateKey, daysBetween, heDate, heDayShort, lastNDays } from "@/lib/utils";
import { Badge, Button, Card, SectionTitle, Segmented } from "@/components/ui";
import { SourceLinks } from "@/components/SourceLinks";
import { EMPTY, ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, ProgressChart, Stat, TodayActions } from "@/components/life/ModuleKit";

const DAILY = [
  { id: "shower", title: "מקלחת (או שטיפה אחרי אימון)" },
  { id: "dry", title: "ייבוש טוב, כולל קפלי עור ובין האצבעות" },
  { id: "deo", title: "דאודורנט על עור יבש" },
  { id: "teeth-am", title: "צחצוח בבוקר" },
  { id: "teeth-pm", title: "צחצוח בערב וחוט דנטלי" },
  { id: "face", title: "שטיפת פנים" },
  { id: "underwear", title: "תחתונים וגרביים נקיים" },
  { id: "hands", title: "שטיפת ידיים לפני אוכל ואחרי שירותים" },
];

const SHOWER: Record<"quick" | "full", { title: string; minutes: number }[]> = {
  quick: [{ title: "מים פושרים", minutes: 1 }, { title: "סבון לבית השחי, למפשעה ולרגליים", minutes: 2 }, { title: "שטיפה", minutes: 1 }, { title: "ייבוש מלא ודאודורנט", minutes: 1 }],
  full: [{ title: "חפיפת שיער ומרכך", minutes: 4 }, { title: "סבון לכל הגוף", minutes: 3 }, { title: "פילינג עדין לגוף (פעם בשבוע)", minutes: 2 }, { title: "גילוח לפי הצורך", minutes: 4 }, { title: "ייבוש מלא", minutes: 2 }, { title: "תחליב לחות על עור לח מעט", minutes: 2 }, { title: "דאודורנט", minutes: 1 }],
};

const CYCLES = [
  { id: "hyg-towel", title: "החלפת מגבת", every: 7 },
  { id: "hyg-sheets", title: "החלפת מצעים", every: 7 },
  { id: "hyg-pillow", title: "החלפת ציפית", every: 4 },
  { id: "hyg-gym", title: "כביסת בגדי ספורט", every: 2 },
  { id: "hyg-shoes", title: "אוורור וניקוי נעליים", every: 7 },
  { id: "hyg-nails-hands", title: "ציפורני ידיים", every: 7 },
  { id: "hyg-nails-feet", title: "ציפורני רגליים", every: 14 },
  { id: "hyg-brush", title: "החלפת מברשת שיניים", every: 90 },
];

export default function HygienePage() {
  const done = useStore((s) => s.moduleDone);
  const today = dateKey();
  const days = lastNDays(14);
  const count = (d: string) => (done[d] ?? []).filter((k) => k.startsWith("hygiene:daily:")).length;
  return (
    <div className="space-y-5">
      <ModuleHero id="hygiene" stat={<div className="grid grid-cols-2 gap-2"><Stat label="רשימת היום" value={`${count(today)}/${DAILY.length}`} /><Stat label="ממוצע 7 ימים" value={`${Math.round(lastNDays(7).reduce((a, d) => a + count(d), 0) / 7)}/${DAILY.length}`} /></div>} />
      <ModuleTabs
        tabs={[
          { id: "today", label: "רשימת היום", content: <div className="grid gap-4 lg:grid-cols-2"><DailyChecklist /><TodayActions id="hygiene" /></div> },
          { id: "shower", label: "שגרת מקלחת", content: <Shower /> },
          { id: "deo", label: "דאודורנט", content: <Deodorant /> },
          { id: "cycles", label: "כביסה וציפורניים", content: <Cycles /> },
          { id: "products", label: "המוצרים שלי", content: <MyProducts /> },
          { id: "progress", label: "התקדמות", content: <ProgressChart title="פריטים שסומנו ברשימה היומית" unit="פריטים" target={DAILY.length} data={days.map((d) => ({ label: heDayShort(d), value: count(d) }))} /> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="hygiene" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="hygiene" /> },
          { id: "ai", label: "המלצה אישית", content: <ModuleAI id="hygiene" prompts={["אני מזיע/ה הרבה באימונים", "איך למנוע ריח מנעליים?"]} /> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="hygiene" /> },
        ]}
      />
    </div>
  );
}

function DailyChecklist() {
  const today = dateKey();
  const done = useStore((s) => s.moduleDone[today] ?? EMPTY);
  const toggle = useStore((s) => s.toggleModuleDone);
  return (
    <Card className="space-y-2">
      <SectionTitle>רשימת היגיינה יומית</SectionTitle>
      {DAILY.map((d) => {
        const k = `hygiene:daily:${d.id}`;
        const on = done.includes(k);
        return (
          <button key={d.id} onClick={() => toggle(k)} aria-pressed={on} className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl border px-3 text-start text-sm", on ? "border-green/40 bg-green-soft" : "border-line bg-white")}>
            <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg border-2", on ? "border-green bg-green text-white" : "border-line")}>{on && <Check className="size-4" />}</span>
            {d.title}
          </button>
        );
      })}
    </Card>
  );
}

function Shower() {
  const [kind, setKind] = useState<"quick" | "full">("quick");
  const [checked, setChecked] = useState<number[]>([]);
  const steps = SHOWER[kind];
  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><ShowerHead className="size-4 text-accent" /> שגרת מקלחת</span></SectionTitle>
      <Segmented<"quick" | "full"> value={kind} onChange={(v) => { setKind(v); setChecked([]); }} options={[{ value: "quick", label: `מהירה (${SHOWER.quick.reduce((a, s) => a + s.minutes, 0)} דק׳)` }, { value: "full", label: `מלאה (${SHOWER.full.reduce((a, s) => a + s.minutes, 0)} דק׳)` }]} />
      <ol className="space-y-2">
        {steps.map((s, i) => {
          const on = checked.includes(i);
          return <li key={s.title}><button onClick={() => setChecked(on ? checked.filter((x) => x !== i) : [...checked, i])} className={cn("flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 text-start text-sm", on ? "border-green/40 bg-green-soft" : "border-line bg-white")}><span className="grid size-6 place-items-center rounded-md bg-accent-soft text-xs font-bold text-accent-strong">{on ? <Check className="size-3.5" /> : i + 1}</span><span className="flex-1">{s.title}</span><span className="text-xs text-dim">{s.minutes}׳</span></button></li>;
        })}
      </ol>
      <p className="text-xs text-dim">מים פושרים ולא חמים מדי, ומקלחת קצרה, מייבשים פחות את העור.</p>
    </Card>
  );
}

function Deodorant() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card className="space-y-2 text-sm">
        <SectionTitle><span className="flex items-center gap-2"><SprayCan className="size-4 text-accent" /> דאודורנט או antiperspirant?</span></SectionTitle>
        <p className="text-muted"><b className="text-fg">דאודורנט</b> מטפל בריח. <b className="text-fg">Antiperspirant</b> מפחית הזעה (בדרך כלל עם מלחי אלומיניום).</p>
        <ul className="space-y-1 text-muted">
          <li>• על עור נקי ויבש לגמרי.</li>
          <li>• Antiperspirant עובד הכי טוב כשמורחים בערב, לפני השינה.</li>
          <li>• אחרי גילוח: לחכות קצת, כדי להפחית גירוי.</li>
          <li>• ללא ריח, אם רוצים שלא יתנגש עם הבושם.</li>
        </ul>
        <SourceLinks keys={["nhsBodyOdour", "nhsSweating"]} />
      </Card>
      <Card className="space-y-2 text-sm">
        <SectionTitle><span className="flex items-center gap-2"><WandSparkles className="size-4 text-accent" /> מה מתאים לי?</span></SectionTitle>
        <p className="text-muted">ביועץ המוצרים אפשר לבחור מה חשוב לך (בלי ריח, נגד הזעה, עור רגיש, בלי כתמים) ולקבל כיוון.</p>
        <Link href="/advisor" onClick={() => useStore.getState().setAdvisorCat("deodorant")} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-accent px-3 font-semibold text-white">ליועץ הדאודורנטים</Link>
        <p className="text-xs text-dim">הזעה מוגזמת שמפריעה ליומיום: שווה לבדוק אצל רופא/ה.</p>
      </Card>
    </div>
  );
}

function Cycles() {
  const log = useStore((s) => s.groomingLog);
  const mark = useStore((s) => s.markGroomed);
  const today = dateKey();
  const rows = useMemo(() => CYCLES.map((c) => {
    const last = log[c.id];
    const since = last ? daysBetween(last, today) : null;
    return { ...c, last, due: since === null || since >= c.every, next: last ? addDays(last, c.every) : today };
  }), [log, today]);
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {rows.map((r) => (
        <Card key={r.id} className={cn("flex items-center gap-3 p-4", r.due && "border-accent/40")}>
          {r.id.includes("nails") ? <Hand className="size-5 shrink-0 text-accent" /> : <WashingMachine className="size-5 shrink-0 text-accent" />}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 font-semibold">{r.title}{r.due ? <Badge tone="accent">מגיע עכשיו</Badge> : <Badge>{heDate(r.next)}</Badge>}</div>
            <div className="text-xs text-dim">כל {r.every} ימים · {r.last ? `לאחרונה ${heDate(r.last)}` : "עוד לא סומן"}</div>
          </div>
          <Button size="sm" variant={r.last === today ? "green" : "secondary"} disabled={r.last === today} icon={<Check className="size-4" />} onClick={() => mark(r.id)}>{r.last === today ? "בוצע" : "ביצעתי"}</Button>
        </Card>
      ))}
    </div>
  );
}

function MyProducts() {
  const catalog = useStore((s) => s.catalog);
  const products = useStore((s) => s.products);
  const scanned = useStore((s) => s.scannedProducts);
  const list = [
    ...catalog.filter((p) => ["hygiene", "deodorant", "oral"].includes(p.category)).map((p) => ({ id: p.id, name: `${p.brand} ${p.name}`.trim(), tag: p.owned ? "ברשותי" : p.wishlist ? "משאלה" : "שמור" })),
    ...products.filter((p) => ["deodorant", "oral"].includes(p.category)).map((p) => ({ id: p.id, name: p.name, tag: "ברשותי" })),
    ...scanned.filter((p) => ["deodorant", "toothpaste", "mouthwash"].includes(p.type)).map((p) => ({ id: p.id, name: `${p.brand} ${p.name}`.trim(), tag: "נסרק" })),
  ];
  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><Package className="size-4 text-accent" /> מוצרי היגיינה</span></SectionTitle>
      {list.length ? <ul className="space-y-2">{list.map((p) => <li key={p.id} className="flex items-center justify-between rounded-xl border border-line bg-white p-3 text-sm"><span>{p.name}</span><Badge>{p.tag}</Badge></li>)}</ul> : <p className="text-sm text-muted">עוד אין מוצרי היגיינה שמורים.</p>}
      <Link href="/products" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-sm text-accent">למרכז המוצרים</Link>
    </Card>
  );
}
