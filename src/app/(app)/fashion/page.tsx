"use client";
import { CONTRAST_LABEL, UNDERTONE_LABEL } from "@/data/colors";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Shirt, Footprints, Watch, CloudSun, PartyPopper, Plus, Trash2, Shuffle, Palette } from "lucide-react";
import { useStore } from "@/lib/store";
import type { EventType, WardrobeItem } from "@/lib/types";
import { cn, dateKey, heDate, uid } from "@/lib/utils";
import { Badge, Button, Card, Chip, EmptyState, Field, Input, SectionTitle, Select } from "@/components/ui";
import { useWeather } from "@/components/WeatherCard";
import { ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, Stat, TodayActions } from "@/components/life/ModuleKit";

const SLOT_LABEL: Record<WardrobeItem["slot"], string> = { top: "חלק עליון", bottom: "חלק תחתון", shoes: "נעליים", outer: "שכבה עליונה", accessory: "אקססורי" };
const COLORS = ["שחור", "לבן", "אפור", "נייבי", "בז׳", "קרם", "חום", "זית", "חום קאמל", "כחול", "תכלת", "ירוק", "בורדו", "אדום", "כתום", "צהוב", "חרדל", "סגול", "ורוד", "חאקי"];
const SWATCH: Record<string, string> = { שחור: "#111", לבן: "#fff", אפור: "#9aa3ae", נייבי: "#1d2b4f", "בז׳": "#d8c3a5", קרם: "#f1e7d0", חום: "#6b4a2f", זית: "#6b7040", "חום קאמל": "#b5814a", כחול: "#2a5bd7", תכלת: "#8fc4ef", ירוק: "#2f8f5b", בורדו: "#6d1f2c", אדום: "#c62f2f", כתום: "#e6782f", צהוב: "#f0c93a", חרדל: "#c9a227", סגול: "#6c4ab6", ורוד: "#eaa1b8", חאקי: "#b9a77a" };
const NEUTRAL = new Set(["שחור", "לבן", "אפור", "נייבי", "בז׳", "קרם", "חום", "חום קאמל", "חאקי", "זית"]);
const OCCASIONS = ["יומיומי", "לימודים / עבודה", "ערב", "אירוע", "ספורט"];

const EVENT: Record<EventType, { label: string; occasion: string; formality: string; tips: string[] }> = {
  casual: { label: "יציאה רגילה", occasion: "יומיומי", formality: "קז׳ואל", tips: ["ג׳ינס או צ׳ינו עם חולצה נקייה", "סניקרס נקיות"] },
  school: { label: "אירוע בית ספר", occasion: "לימודים / עבודה", formality: "קז׳ואל מסודר", tips: ["חולצה מכופתרת או פולו", "בלי לוגואים גדולים"] },
  birthday: { label: "יום הולדת", occasion: "ערב", formality: "קז׳ואל מוקפד", tips: ["פריט אחד בצבע", "נעליים נקיות"] },
  barMitzvah: { label: "בר/בת מצווה", occasion: "אירוע", formality: "חגיגי", tips: ["מכנס מחויט או שמלה", "נעלי עור או נעליים אלגנטיות", "חגורה בצבע הנעליים"] },
  family: { label: "אירוע משפחתי", occasion: "אירוע", formality: "מסודר", tips: ["צבעים רגועים", "בגד מגוהץ"] },
  date: { label: "דייט", occasion: "ערב", formality: "קז׳ואל מוקפד", tips: ["משהו שנוח לך בו", "גזרה במידה", "ריח עדין"] },
  party: { label: "מסיבה", occasion: "ערב", formality: "ערב", tips: ["צבעים כהים או פריט בולט אחד", "נעליים נוחות לעמידה"] },
  formal: { label: "אירוע רשמי", occasion: "אירוע", formality: "רשמי", tips: ["חליפה או שמלה", "צבעים כהים וקלאסיים"] },
  outdoor: { label: "אירוע בחוץ", occasion: "יומיומי", formality: "לפי מזג האוויר", tips: ["שכבות", "נעליים שמתאימות לשטח"] },
};

const seasonOf = (k?: string): "hot" | "mild" | "cold" => (k === "hot" ? "hot" : k === "cold" || k === "rain" ? "cold" : "mild");

function harmony(colors: string[]) {
  const accents = colors.filter((c) => !NEUTRAL.has(c));
  if (accents.length <= 1) return { ok: true, text: accents.length ? `בסיס ניטרלי עם ${accents[0]} כצבע בולט אחד: עובד.` : "כל הצבעים ניטרליים: בטוח ונקי." };
  return { ok: false, text: `${accents.length} צבעים בולטים (${accents.join(", ")}): עדיף להשאיר אחד ולהחליף את השאר בניטרלי.` };
}

function suggest(items: WardrobeItem[], season: "hot" | "mild" | "cold", occasion: string, seed: number) {
  const fits = (w: WardrobeItem) => (!w.seasons.length || w.seasons.includes(season)) && (!w.occasions.length || w.occasions.includes(occasion));
  const pick = (slot: WardrobeItem["slot"], avoidAccent: boolean) => {
    const pool = items.filter((w) => w.slot === slot && fits(w));
    const ordered = avoidAccent ? [...pool.filter((w) => NEUTRAL.has(w.color)), ...pool] : pool;
    return ordered.length ? ordered[seed % ordered.length] : undefined;
  };
  const top = pick("top", false);
  const accentUsed = top && !NEUTRAL.has(top.color);
  const bottom = pick("bottom", !!accentUsed);
  const shoes = pick("shoes", true);
  const outer = season === "cold" ? pick("outer", true) : undefined;
  const acc = pick("accessory", true);
  return [top, bottom, shoes, outer, acc].filter(Boolean) as WardrobeItem[];
}

export default function FashionPage() {
  const wardrobe = useStore((s) => s.wardrobe);
  const outfits = useStore((s) => s.outfits);
  return (
    <div className="space-y-5">
      <ModuleHero id="style" stat={<div className="grid grid-cols-3 gap-2"><Stat label="פריטים" value={wardrobe.length} /><Stat label="נעליים" value={wardrobe.filter((w) => w.slot === "shoes").length} /><Stat label="לוקים שמורים" value={outfits.length} /></div>} />
      <ColorsLink />
      <ModuleTabs
        tabs={[
          { id: "today", label: "מה ללבוש היום", content: <div className="grid gap-4 lg:grid-cols-2"><WeatherOutfit /><TodayActions id="style" /></div> },
          { id: "event", label: "לבוש לאירוע", content: <EventOutfit /> },
          { id: "wardrobe", label: "הארון שלי", content: <Wardrobe /> },
          { id: "shoes", label: "נעליים ואקססוריז", content: <Wardrobe only={["shoes", "accessory"]} /> },
          { id: "colors", label: "התאמת צבעים", content: <ColorMatch /> },
          { id: "ai", label: "סטייליסט AI", content: <ModuleAI id="style" prompts={["מה ללבוש לאירוע הקרוב?", "איך לשדרג את הארון בתקציב קטן?", "אילו צבעים הולכים עם נייבי?"]} /> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="style" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="style"><p className="text-sm text-muted">ניתוח לבוש מתמונה נמצא ב<Link href="/style" className="text-accent">ניתוח סטייל</Link>, ובניית לוקים ב<Link href="/outfits" className="text-accent">Outfit Studio</Link>.</p></ModuleEducation> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="style" /> },
        ]}
      />
    </div>
  );
}

function ItemChip({ w }: { w: WardrobeItem }) {
  return (
    <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-white px-3 text-sm">
      <span className="size-4 rounded-full border border-line" style={{ background: SWATCH[w.color] ?? "#ccc" }} />
      {w.name}
    </span>
  );
}

function WeatherOutfit() {
  const wardrobe = useStore((s) => s.wardrobe);
  const { weather } = useWeather();
  const season = seasonOf(weather?.kind);
  const [occasion, setOccasion] = useState("יומיומי");
  const [seed, setSeed] = useState(() => new Date().getDate());
  const picks = useMemo(() => suggest(wardrobe, season, occasion, seed), [wardrobe, season, occasion, seed]);
  const h = harmony(picks.map((p) => p.color));
  const advice = weather ? (weather.kind === "hot" ? "חם: בדים נושמים (כותנה, פשתן) וצבעים בהירים." : weather.kind === "rain" ? "גשם: שכבה עליונה ונעליים שלא נרטבות." : weather.kind === "cold" ? "קר: שכבות, ושכבה עליונה." : "נעים: שכבה קלה שאפשר להוריד.") : "מזג האוויר לא זמין: הצעה לפי עונה ממוצעת.";
  return (
    <Card className="space-y-3">
      <SectionTitle action={weather ? <Badge>{weather.temp}° {weather.label}</Badge> : undefined}><span className="flex items-center gap-2"><CloudSun className="size-4 text-accent" /> הצעה לפי מזג האוויר</span></SectionTitle>
      <p className="text-sm text-muted">{advice}</p>
      <div className="flex flex-wrap gap-1.5">{OCCASIONS.map((o) => <Chip key={o} active={occasion === o} onClick={() => setOccasion(o)}>{o}</Chip>)}</div>
      {wardrobe.length < 3 ? (
        <EmptyState icon={<Shirt className="size-5" />} title="הארון הדיגיטלי כמעט ריק" text="הוסיפו לפחות חלק עליון, תחתון ונעליים בלשונית ״הארון שלי״." />
      ) : picks.length ? (
        <>
          <div className="flex flex-wrap gap-2">{picks.map((p) => <ItemChip key={p.id} w={p} />)}</div>
          <p className={cn("text-sm", h.ok ? "text-green" : "text-warn")}>{h.text}</p>
          <Button size="sm" variant="secondary" icon={<Shuffle className="size-4" />} onClick={() => setSeed(seed + 1)}>הצעה אחרת</Button>
        </>
      ) : <p className="text-sm text-muted">אין פריטים שמתאימים לעונה ולאירוע הזה. אפשר לעדכן עונות ואירועים לפריטים.</p>}
    </Card>
  );
}

function EventOutfit() {
  const outings = useStore((s) => s.outings);
  const wardrobe = useStore((s) => s.wardrobe);
  const upcoming = outings.filter((o) => o.start.slice(0, 10) >= dateKey()).sort((a, b) => a.start.localeCompare(b.start));
  const [type, setType] = useState<EventType>(upcoming[0]?.type ?? "date");
  const e = EVENT[type];
  const picks = suggest(wardrobe, seasonOf(upcoming.find((o) => o.type === type)?.weather), e.occasion, 1);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="space-y-3">
        <SectionTitle><span className="flex items-center gap-2"><PartyPopper className="size-4 text-accent" /> לבוש לאירוע</span></SectionTitle>
        {upcoming.length > 0 && (
          <div className="flex flex-wrap gap-1.5">{upcoming.slice(0, 4).map((o) => <Chip key={o.id} active={type === o.type} onClick={() => setType(o.type)}>{o.title} · {heDate(o.start.slice(0, 10))}</Chip>)}</div>
        )}
        <Select aria-label="סוג אירוע" value={type} onChange={(ev) => setType(ev.target.value as EventType)}>{(Object.keys(EVENT) as EventType[]).map((k) => <option key={k} value={k}>{EVENT[k].label}</option>)}</Select>
        <p className="text-sm"><b>רמת לבוש:</b> {e.formality}</p>
        <ul className="space-y-1 text-sm text-muted">{e.tips.map((t) => <li key={t}>• {t}</li>)}</ul>
        {picks.length > 0 && <div><div className="mb-1 text-xs font-semibold text-muted">מהארון שלך</div><div className="flex flex-wrap gap-2">{picks.map((p) => <ItemChip key={p.id} w={p} />)}</div></div>}
        <Link href="/outing" className="text-sm text-accent">תכנון מלא לאירוע (טיפוח, בושם, לוח זמנים) במצב יציאה</Link>
      </Card>
      <Card className="space-y-2 text-sm text-muted">
        <SectionTitle>בושם לאירוע</SectionTitle>
        <p>אירוע בערב: ריח חם יותר. אירוע בחוץ או בחום: ריח רענן וקליל, 1-2 ריסוסים.</p>
        <Link href="/advisor" onClick={() => useStore.getState().setAdvisorCat("fragrance")} className="inline-flex min-h-10 items-center rounded-xl border border-line bg-white px-3 text-accent">ליועץ הבשמים</Link>
      </Card>
    </div>
  );
}

function Wardrobe({ only }: { only?: WardrobeItem["slot"][] }) {
  const all = useStore((s) => s.wardrobe);
  const upsert = useStore((s) => s.upsertWardrobe);
  const patch = useStore((s) => s.patch);
  const items = all.filter((w) => !only || only.includes(w.slot));
  const [draft, setDraft] = useState<Omit<WardrobeItem, "id">>({ name: "", slot: only?.[0] ?? "top", color: "שחור", seasons: [], occasions: [] });
  const slots = (only ?? (Object.keys(SLOT_LABEL) as WardrobeItem["slot"][]));
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="space-y-3 lg:col-span-2">
        <SectionTitle>פריט חדש</SectionTitle>
        <Field label="שם"><Input id="w-name-f" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="למשל: סניקרס לבנות" /></Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="סוג"><Select id="w-slot-f" value={draft.slot} onChange={(e) => setDraft({ ...draft, slot: e.target.value as WardrobeItem["slot"] })}>{slots.map((k) => <option key={k} value={k}>{SLOT_LABEL[k]}</option>)}</Select></Field>
          <Field label="צבע"><Select id="w-color-f" value={draft.color} onChange={(e) => setDraft({ ...draft, color: e.target.value })}>{COLORS.map((c) => <option key={c}>{c}</option>)}</Select></Field>
        </div>
        <div role="group" aria-label="עונות" className="flex flex-wrap gap-1.5">{(["hot", "mild", "cold"] as const).map((k) => <Chip key={k} active={draft.seasons.includes(k)} onClick={() => setDraft({ ...draft, seasons: draft.seasons.includes(k) ? draft.seasons.filter((x) => x !== k) : [...draft.seasons, k] })}>{{ hot: "חם", mild: "נעים", cold: "קר" }[k]}</Chip>)}</div>
        <div role="group" aria-label="אירועים" className="flex flex-wrap gap-1.5">{OCCASIONS.map((o) => <Chip key={o} active={draft.occasions.includes(o)} onClick={() => setDraft({ ...draft, occasions: draft.occasions.includes(o) ? draft.occasions.filter((x) => x !== o) : [...draft.occasions, o] })}>{o}</Chip>)}</div>
        <Button className="w-full" icon={<Plus className="size-4" />} onClick={() => { upsert({ id: uid("w"), ...draft, name: draft.name.trim() || `${SLOT_LABEL[draft.slot]} ${draft.color}` }); setDraft({ ...draft, name: "" }); }}>הוספה לארון</Button>
      </Card>
      <div className="space-y-3 lg:col-span-3">
        {slots.map((slot) => {
          const xs = items.filter((w) => w.slot === slot);
          const Icon = slot === "shoes" ? Footprints : slot === "accessory" ? Watch : Shirt;
          return (
            <Card key={slot} className="p-4">
              <div className="mb-2 flex items-center gap-2 font-semibold"><Icon className="size-4 text-accent" /> {SLOT_LABEL[slot]} <span className="text-xs font-normal text-dim">({xs.length})</span></div>
              {xs.length ? (
                <ul className="space-y-1.5">{xs.map((w) => (
                  <li key={w.id} className="flex items-center gap-2 text-sm">
                    <span className="size-5 shrink-0 rounded-full border border-line" style={{ background: SWATCH[w.color] ?? "#ccc" }} />
                    <span className="min-w-0 flex-1 truncate">{w.name} <span className="text-xs text-dim">· {w.color}{w.occasions.length ? ` · ${w.occasions.join(", ")}` : ""}</span></span>
                    <button aria-label="מחיקה" onClick={() => patch((s) => ({ wardrobe: s.wardrobe.filter((x) => x.id !== w.id) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
                  </li>
                ))}</ul>
              ) : <p className="text-sm text-dim">אין פריטים.</p>}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function ColorMatch() {
  const [sel, setSel] = useState<string[]>(["נייבי", "לבן"]);
  const h = harmony(sel);
  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><Palette className="size-4 text-accent" /> בדיקת צבעים</span></SectionTitle>
      <p className="text-sm text-muted">בחרו את הצבעים של הלוק (עד 4):</p>
      <div className="flex flex-wrap gap-2">
        {COLORS.map((c) => {
          const on = sel.includes(c);
          return <button key={c} onClick={() => setSel(on ? sel.filter((x) => x !== c) : sel.length < 4 ? [...sel, c] : sel)} aria-pressed={on} className={cn("inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm", on ? "border-accent bg-accent-soft" : "border-line bg-white")}><span className="size-4 rounded-full border border-line" style={{ background: SWATCH[c] }} />{c}</button>;
        })}
      </div>
      <p className={cn("rounded-2xl p-3 text-sm", h.ok ? "bg-green-soft text-green" : "bg-warn-bg text-warn")}>{h.text}</p>
      <p className="text-xs text-dim">כלל אצבע, לא חוק: בסיס ניטרלי ופריט צבעוני אחד. סטייל הוא העדפה אישית.</p>
    </Card>
  );
}

function ColorsLink() {
  const p = useStore((s) => s.colorProfile);
  return (
    <Link href="/colors" className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-3 text-sm">
      <span className="min-w-0"><span className="font-semibold">ניתוח צבעים אישי</span> <span className="text-muted">{p ? `· גוון ${UNDERTONE_LABEL[p.undertone]}, ניגודיות ${CONTRAST_LABEL[p.contrast]}` : "· שאלון של דקה לפלטה שמחמיאה לך"}</span></span>
      <span className="shrink-0 text-accent">←</span>
    </Link>
  );
}
