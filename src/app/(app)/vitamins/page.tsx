"use client";
import { useState } from "react";
import Link from "next/link";
import { Search, ChevronDown, ShieldAlert, Apple, HelpCircle, Plus, Trash2, ScanBarcode } from "lucide-react";
import { useStore } from "@/lib/store";
import { NUTRIENTS, type Nutrient } from "@/data/nutrients";
import { ageOf } from "@/lib/moduleContext";
import { cn, dateKey, heDate, uid } from "@/lib/utils";
import { Button, Card, Chip, Input, SectionTitle } from "@/components/ui";
import { SourceLinks } from "@/components/SourceLinks";
import { Fav, ModuleAI, ModuleEducation, ModuleHero, ModuleTabs, ModuleTips, Stat, TodayActions } from "@/components/life/ModuleKit";

const KIND = { vitamin: "ויטמין", mineral: "מינרל", "fatty-acid": "חומצת שומן" } as const;

export default function VitaminsPage() {
  const questions = useStore((s) => s.journal);
  const favs = useStore((s) => s.favs);
  const q = questions.filter((j) => j.module === "vitamins");
  return (
    <div className="space-y-5">
      <ModuleHero id="vitamins" stat={<div className="grid grid-cols-2 gap-2"><Stat label="רכיבים" value={NUTRIENTS.length} sub="במאגר" /><Stat label="שאלות שמורות" value={q.length} sub={`${favs.filter((f) => f.startsWith("nutrient:")).length} מועדפים`} /></div>}>
        <p className="relative mt-3 flex items-start gap-2 rounded-2xl bg-white/70 p-3 text-xs text-muted"><ShieldAlert className="mt-0.5 size-4 shrink-0 text-warn" /> מידע לימודי בלבד. האפליקציה לא ממליצה על תוספים או מינונים. החלטה על תוסף היא עם רופא/ה, רוקח/ת או דיאטן/ית.</p>
      </ModuleHero>
      <ModuleTabs
        tabs={[
          { id: "library", label: "ספרייה", content: <Library /> },
          { id: "questions", label: "שאלות לאיש מקצוע", content: <Questions /> },
          { id: "labels", label: "תוויות מוצרים", content: <Labels /> },
          { id: "today", label: "היום", content: <TodayActions id="vitamins" /> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="vitamins" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="vitamins" /> },
          { id: "ai", label: "שאלה ל-AI", content: <ModuleAI id="vitamins" prompts={["מאיפה טבעונים מקבלים B12?", "אילו מזונות עשירים בברזל?", "מה לשאול את הרופא על ויטמין D?"]} /> },
        ]}
      />
    </div>
  );
}

function Library() {
  const favs = useStore((s) => s.favs);
  const age = ageOf(useStore.getState());
  const teen = age !== null && age < 19;
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<"all" | Nutrient["kind"]>("all");
  const [onlyFav, setOnlyFav] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const list = NUTRIENTS.filter((n) => (kind === "all" || n.kind === kind) && (!onlyFav || favs.includes(`nutrient:${n.id}`)) && (!q.trim() || `${n.name} ${n.role} ${n.foods.join(" ")}`.includes(q.trim())));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
          <Input aria-label="חיפוש" value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש: ברזל, עצמות, דגים…" className="ps-9" />
        </div>
        <Chip active={kind === "all"} onClick={() => setKind("all")}>הכל</Chip>
        <Chip active={kind === "vitamin"} onClick={() => setKind("vitamin")}>ויטמינים</Chip>
        <Chip active={kind === "mineral"} onClick={() => setKind("mineral")}>מינרלים</Chip>
        <Chip active={onlyFav} onClick={() => setOnlyFav(!onlyFav)}>★</Chip>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((n) => (
          <Card key={n.id} className="min-w-0 p-0">
            <div className="flex items-center gap-2 p-3">
              <button onClick={() => setOpen(open === n.id ? null : n.id)} aria-expanded={open === n.id} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-start">
                <div className="min-w-0 flex-1"><div className="font-semibold">{n.name} <span className="text-xs font-normal text-dim">· {KIND[n.kind]}</span></div><div className="truncate text-xs text-muted">{n.role}</div></div>
                <ChevronDown className={cn("size-4 shrink-0 text-dim transition", open === n.id && "rotate-180")} />
              </button>
              <Fav k={`nutrient:${n.id}`} />
            </div>
            {open === n.id && (
              <div className="space-y-2 border-t border-line p-3 text-sm">
                <div><div className="flex items-center gap-1 text-xs font-semibold text-muted"><Apple className="size-3.5" /> מקורות מזון</div><p className="text-muted">{n.foods.join(" · ")}</p></div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className={cn("rounded-xl p-2", !teen ? "bg-accent-soft" : "bg-surface-2")}><div className="text-[11px] text-dim">מבוגרים (המלצה כללית)</div>{n.adults}</div>
                  <div className={cn("rounded-xl p-2", teen ? "bg-accent-soft" : "bg-surface-2")}><div className="text-[11px] text-dim">בני נוער</div>{n.teens}</div>
                </div>
                <p className="text-xs text-muted"><b>רמה עליונה:</b> {n.upper}</p>
                <p className="text-xs text-muted"><b>מי צריך לשים לב:</b> {n.attention}</p>
                <p className="flex gap-1.5 rounded-xl bg-warn-bg p-2 text-xs text-warn"><ShieldAlert className="mt-0.5 size-3.5 shrink-0" /> {n.safety}</p>
                <AddQuestions n={n} />
              </div>
            )}
          </Card>
        ))}
      </div>
      <p className="text-xs text-dim">ערכים כלליים לאנשים בריאים לפי NIH ODS. הצורך האישי יכול להיות שונה.</p>
      <SourceLinks keys={["odsVitaminsList", "odsWYNTK"]} />
    </div>
  );
}

function AddQuestions({ n }: { n: Nutrient }) {
  const patch = useStore((s) => s.patch);
  const existing = useStore((s) => s.journal);
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1 text-xs font-semibold text-muted"><HelpCircle className="size-3.5" /> שאלות לאיש מקצוע</div>
      {n.ask.map((a) => {
        const has = existing.some((j) => j.module === "vitamins" && j.text === a);
        return (
          <button key={a} disabled={has} onClick={() => patch((s) => ({ journal: [{ id: uid("q"), date: dateKey(), module: "vitamins" as const, prompt: n.name, text: a }, ...s.journal] }))} className={cn("flex min-h-9 w-full items-center gap-2 rounded-lg px-2 text-start text-xs", has ? "text-green" : "text-accent hover:bg-accent-soft")}>
            <Plus className="size-3.5 shrink-0" /> {a} {has && "(ברשימה)"}
          </button>
        );
      })}
    </div>
  );
}

function Questions() {
  const all = useStore((s) => s.journal);
  const patch = useStore((s) => s.patch);
  const list = all.filter((j) => j.module === "vitamins");
  const [text, setText] = useState("");
  return (
    <Card className="space-y-3">
      <SectionTitle>רשימת שאלות לביקור הבא</SectionTitle>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; patch((s) => ({ journal: [{ id: uid("q"), date: dateKey(), module: "vitamins" as const, text: text.trim() }, ...s.journal] })); setText(""); }}>
        <Input aria-label="שאלה" value={text} onChange={(e) => setText(e.target.value)} placeholder="שאלה משלך" />
        <Button type="submit" icon={<Plus className="size-4" />}>הוספה</Button>
      </form>
      {list.length ? (
        <ul className="space-y-2">
          {list.map((j) => (
            <li key={j.id} className="flex items-start gap-2 rounded-2xl border border-line bg-white p-3 text-sm">
              <div className="flex-1">{j.prompt && <div className="text-xs text-dim">{j.prompt} · {heDate(j.date)}</div>}{j.text}</div>
              <button aria-label="מחיקה" onClick={() => patch((s) => ({ journal: s.journal.filter((x) => x.id !== j.id) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">הוסיפו שאלות מהספרייה או משלכם, וקחו את הרשימה לרופא/ה או לרוקח/ת.</p>}
    </Card>
  );
}

function Labels() {
  return (
    <Card className="space-y-3 text-sm">
      <SectionTitle>לקרוא תווית של תוסף</SectionTitle>
      <ul className="space-y-1.5 text-muted">
        <li>• כמה יש בכל יחידה, ומה גודל המנה.</li>
        <li>• אחוז מהערך היומי: מעל 100% זה לא ״יותר טוב״.</li>
        <li>• רכיבים נוספים וצמחים, שגם הם יכולים להשפיע על תרופות.</li>
        <li>• תאריך תפוגה ותנאי אחסון.</li>
        <li>• אישור איכות של גוף בודק חיצוני, אם יש.</li>
      </ul>
      <p className="text-muted">בסורק המוצרים אפשר לצלם תווית ולשמור את הרכיבים כפי שהם כתובים, בלי ניחושים.</p>
      <Link href="/scanner" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-line bg-white px-3 text-accent"><ScanBarcode className="size-4" /> לסורק המוצרים</Link>
      <SourceLinks keys={["odsBackground", "odsWYNTK"]} />
    </Card>
  );
}
