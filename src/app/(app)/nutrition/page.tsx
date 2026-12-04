"use client";
import { useMemo, useState } from "react";
import { Camera, Search, Plus, Trash2, Check, ShoppingCart, ChefHat, Database, AlertTriangle, CalendarDays } from "lucide-react";
import { useStore } from "@/lib/store";
import { useAIStatus, postJSON, profileContext } from "@/lib/api";
import { blobToBase64, saveImage } from "@/lib/images";
import { FOODS, FOOD_BY_ID, RECIPES, fitsDiet, nutritionFor, recipeNutrition, type Recipe } from "@/data/foods";
import type { MealEstimate } from "@/lib/schemas";
import type { FoodPrefs, Meal, MealItem, MealSlot } from "@/lib/life";
import { ageOf } from "@/lib/moduleContext";
import { addDays, cn, dateKey, heDate, heDayShort, lastNDays, uid } from "@/lib/utils";
import { Badge, Button, Card, Chip, EmptyState, ErrorBox, Field, Input, SectionTitle, Segmented, Select, Spinner } from "@/components/ui";
import { ImageUploader } from "@/components/ImageUploader";
import { Fav, ModuleAI, ModuleEducation, ModuleHero, ModuleReminders, ModuleTabs, ModuleTips, ProgressChart, Stat, TodayActions } from "@/components/life/ModuleKit";

const SLOT: Record<MealSlot, string> = { breakfast: "בוקר", lunch: "צהריים", dinner: "ערב", snack: "נשנוש" };
const nowTime = () => new Date().toTimeString().slice(0, 5);
const defaultSlot = (): MealSlot => {
  const h = new Date().getHours();
  return h < 11 ? "breakfast" : h < 16 ? "lunch" : h < 21 ? "dinner" : "snack";
};
const sum = (items: MealItem[], k: keyof MealItem) => Math.round(items.reduce((a, i) => a + (Number(i[k]) || 0), 0));

type OffFood = { code: string; name: string; brand: string; kcal: number | null; protein: number | null; carbs: number | null; fat: number | null; url: string };

export default function NutritionPage() {
  const meals = useStore((s) => s.meals);
  const today = dateKey();
  const age = ageOf(useStore.getState());
  const minor = age !== null && age < 18;
  const todays = meals.filter((m) => m.date === today);
  const items = todays.flatMap((m) => m.items);
  return (
    <div className="space-y-5">
      <ModuleHero
        id="nutrition"
        stat={
          <div className="grid grid-cols-3 gap-2">
            <Stat label="ארוחות היום" value={todays.length} />
            <Stat label="חלבון היום" value={`${sum(items, "protein")} ג׳`} sub="מתועד" />
            {minor ? <Stat label="ירקות ופירות" value={items.filter((i) => FOODS.some((f) => f.name === i.name && (f.group === "veg" || f.group === "fruit"))).length} sub="פריטים" /> : <Stat label="אנרגיה" value={`${sum(items, "kcal")}`} sub="קק״ל, הערכה" />}
          </div>
        }
      />
      <ModuleTabs
        tabs={[
          { id: "today", label: "היום", content: <div className="grid gap-4 lg:grid-cols-2"><div className="space-y-4"><LogMeal /><MealPhoto /></div><div className="space-y-4"><TodayMeals minor={minor} /><TodayActions id="nutrition" /></div></div> },
          { id: "recipes", label: "מתכונים", content: <Recipes /> },
          { id: "plan", label: "תכנון שבועי", content: <Planner /> },
          { id: "grocery", label: "קניות", content: <Groceries /> },
          { id: "prefs", label: "העדפות", content: <Prefs /> },
          { id: "history", label: "היסטוריה", content: <History minor={minor} /> },
          { id: "ai", label: "עוזר תזונה AI", content: <ModuleAI id="nutrition" prompts={["רעיון לארוחת בוקר עם חלבון", "ארוחה מהירה אחרי אימון", "מה לאכול לפני מבחן או יום ארוך"]} /> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="nutrition" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="nutrition" /> },
          { id: "reminders", label: "תזכורות", content: <ModuleReminders id="nutrition" /> },
        ]}
      />
    </div>
  );
}

function addMeal(m: Omit<Meal, "id">) {
  const today = dateKey();
  useStore.getState().patch((s) => ({
    meals: [{ ...m, id: uid("ml") }, ...s.meals].slice(0, 1500),
    moduleDone: m.date === today ? { ...s.moduleDone, [today]: [...new Set([...(s.moduleDone[today] ?? []), "nutrition:log"])] } : s.moduleDone,
  }));
}

function LogMeal() {
  const [slot, setSlot] = useState<MealSlot>(defaultSlot());
  const [q, setQ] = useState("");
  const [items, setItems] = useState<MealItem[]>([]);
  const [salty, setSalty] = useState<boolean | null>(null);
  const autoSalty = items.some((it) => FOODS.find((f) => f.name === it.name)?.salt === "high") || items.filter((it) => FOODS.find((f) => f.name === it.name)?.salt).length >= 2;
  const [off, setOff] = useState<OffFood[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [free, setFree] = useState("");
  const local = useMemo(() => (q.trim().length < 1 ? [] : FOODS.filter((f) => f.name.includes(q.trim())).slice(0, 8)), [q]);

  async function searchOff() {
    setBusy(true);
    try {
      const r = await fetch(`/api/food-search?q=${encodeURIComponent(q.trim())}`);
      const d = (await r.json().catch(() => ({ results: [] }))) as { results: OffFood[] };
      setOff(d.results ?? []);
    } catch {
      setOff([]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><Plus className="size-4 text-accent" /> תיעוד ארוחה</span></SectionTitle>
      <Segmented<MealSlot> value={slot} onChange={setSlot} options={(Object.keys(SLOT) as MealSlot[]).map((k) => ({ value: k, label: SLOT[k] }))} />
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
        <Input id="food-q" aria-label="חיפוש מזון" value={q} onChange={(e) => { setQ(e.target.value); setOff(null); }} placeholder="חיפוש מזון: ביצה, אורז, יוגורט…" className="ps-9" />
      </div>
      {local.length > 0 && (
        <ul className="space-y-1.5">
          {local.map((f) => (
            <li key={f.id} className="flex items-center gap-2 rounded-xl border border-line bg-white p-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{f.name} <span className="text-xs text-dim">· {f.portionLabel} ({f.portion} ג׳)</span>{f.salt && <span className="ms-1 text-[11px] text-warn">· {f.salt === "high" ? "מלוח" : "מעט מלוח"}</span>}</span>
              <Button size="sm" variant="secondary" onClick={() => setItems([...items, nutritionFor(f.id, f.portion)])}>+ מנה</Button>
            </li>
          ))}
        </ul>
      )}
      {q.trim().length >= 2 && (
        <Button size="sm" variant="ghost" icon={<Database className="size-4" />} loading={busy} onClick={searchOff}>חיפוש מוצרים ארוזים ב-Open Food Facts</Button>
      )}
      {off && (off.length ? (
        <ul className="space-y-1.5">
          {off.map((p) => (
            <li key={p.code} className="flex items-center gap-2 rounded-xl border border-line bg-white p-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{p.brand} {p.name} <span className="text-xs text-dim">· {p.kcal} קק״ל, {p.protein ?? "?"} ג׳ חלבון ל-100 ג׳</span></span>
              <Button size="sm" variant="secondary" onClick={() => setItems([...items, { name: `${p.brand} ${p.name}`.trim(), grams: 100, kcal: p.kcal ?? undefined, protein: p.protein ?? undefined, carbs: p.carbs ?? undefined, fat: p.fat ?? undefined }])}>+ 100 ג׳</Button>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-muted">לא נמצא במאגר.</p>)}
      <div className="flex gap-2">
        <Input aria-label="פריט חופשי" value={free} onChange={(e) => setFree(e.target.value)} placeholder="או פריט חופשי בלי ערכים" />
        <Button variant="secondary" disabled={!free.trim()} onClick={() => { setItems([...items, { name: free.trim() }]); setFree(""); }}>הוספה</Button>
      </div>
      {items.length > 0 && (
        <div className="space-y-2 rounded-2xl bg-surface-2 p-3">
          {items.map((it, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{it.name}</span>
              {it.grams !== undefined && (
                <Input aria-label="גרמים" type="number" inputMode="numeric" value={it.grams} onChange={(e) => {
                  const g = Math.max(0, Number(e.target.value));
                  const base = FOODS.find((f) => f.name === it.name);
                  setItems(items.map((x, j) => (j !== i ? x : base ? nutritionFor(base.id, g) : { ...x, grams: g, kcal: x.kcal && x.grams ? Math.round((x.kcal / x.grams) * g) : x.kcal, protein: x.protein && x.grams ? Math.round((x.protein / x.grams) * g * 10) / 10 : x.protein })));
                }} className="h-9 w-20" />
              )}
              <span className="w-14 text-xs text-dim">{it.kcal !== undefined ? `${it.kcal} קק״ל` : ""}</span>
              <button aria-label="הסרה" onClick={() => setItems(items.filter((_, j) => j !== i))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
            </div>
          ))}
          <label className="flex min-h-10 items-center gap-2 text-sm text-muted">
            <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={salty ?? autoSalty} onChange={(e) => setSalty(e.target.checked)} />
            ארוחה מלוחה (נקניקים, גבינות מלוחות, רטבים, חטיפים, מסעדה)
          </label>
          <Button className="w-full" icon={<Check className="size-4" />} onClick={() => { addMeal({ date: dateKey(), time: nowTime(), slot, title: items.map((i) => i.name).join(", ").slice(0, 80), items, source: "food-db", estimate: true, salty: salty ?? autoSalty }); setItems([]); setQ(""); setOff(null); setSalty(null); }}>שמירת הארוחה</Button>
          <p className="text-[11px] text-dim">מזון כללי: ערכי ייחוס מ-USDA FoodData Central, הערכה. מוצרים ארוזים: ערכים מתווית המוצר ב-Open Food Facts.</p>
        </div>
      )}
    </Card>
  );
}

function MealPhoto() {
  const ai = useAIStatus();
  const [img, setImg] = useState<Blob | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [est, setEst] = useState<MealEstimate | null>(null);
  async function run() {
    if (!img) return;
    setBusy(true);
    setErr(null);
    setEst(null);
    try {
      const res = await postJSON<{ estimate: MealEstimate }>("/api/meal-scan", { image: { mediaType: "image/jpeg", data: await blobToBase64(img) }, profile: profileContext(useStore.getState().profile) });
      setEst(res.estimate);
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (!est || !img) return;
    addMeal({ date: dateKey(), time: nowTime(), slot: defaultSlot(), title: est.description.slice(0, 80), items: est.items.map((i) => ({ name: `${i.name} (${i.portion})`, grams: i.grams, kcal: i.kcal, protein: i.protein, carbs: i.carbs, fat: i.fat })), source: "photo-estimate", estimate: true, imageId: await saveImage(img), salty: est.saltLevel === "high" });
    setEst(null);
    setImg(null);
  }
  return (
    <Card className="space-y-3">
      <SectionTitle><span className="flex items-center gap-2"><Camera className="size-4 text-accent" /> צילום ארוחה</span></SectionTitle>
      <ImageUploader value={img} onChange={(b) => { setImg(b); setEst(null); }} hint="צלמו מלמעלה, באור טוב" aspect="aspect-[4/3]" />
      {ai.aiEnabled ? (
        <Button className="w-full" disabled={!img} loading={busy} onClick={run}>הערכת הארוחה</Button>
      ) : !ai.loading ? (
        <p className="rounded-2xl bg-warn-bg p-3 text-sm text-warn">הערכה מתמונה דורשת AI מחובר. במצב דמו לא מוצגים ערכים מומצאים.</p>
      ) : null}
      {busy && <Spinner label="מעריכים את הארוחה…" />}
      {err && <ErrorBox message={err} />}
      {est && (
        est.recognizable ? (
          <div className="space-y-2 rounded-2xl border border-warn/30 bg-warn/5 p-3 text-sm">
            <div className="flex items-center gap-2"><Badge tone="warn">הערכה בלבד</Badge><Badge>ביטחון {{ low: "נמוך", medium: "בינוני", high: "גבוה" }[est.confidence]}</Badge></div>
            <p className="font-semibold">{est.description}</p>
            <ul className="space-y-1">{est.items.map((i, k) => <li key={k} className="text-muted">{i.name} · {i.portion} · ≈{i.kcal} קק״ל · ≈{i.protein} ג׳ חלבון</li>)}</ul>
            <p className="font-semibold">סה״כ משוער: ≈{Math.round(est.items.reduce((a, i) => a + i.kcal, 0))} קק״ל, ≈{Math.round(est.items.reduce((a, i) => a + i.protein, 0))} ג׳ חלבון</p>
            {est.saltLevel === "high" && <p className="text-xs text-warn">נראית מלוחה יחסית (הערכה). זה בסדר מדי פעם; ארוחות מלוחות יכולות להגביר נפיחות בבוקר שאחרי.</p>}
            {est.uncertainty.length > 0 && <p className="flex gap-1.5 text-xs text-warn"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> לא ניתן לדעת מתמונה: {est.uncertainty.join(", ")}</p>}
            {est.suggestions.length > 0 && <p className="text-xs text-muted">{est.suggestions.join(" · ")}</p>}
            <Button className="w-full" onClick={save}>שמירה ביומן (מסומן כהערכה)</Button>
          </div>
        ) : (
          <p className="text-sm text-muted">לא הצלחתי לזהות אוכל בתמונה. נסו צילום ברור יותר מלמעלה.</p>
        )
      )}
    </Card>
  );
}

function TodayMeals({ minor }: { minor: boolean }) {
  const all = useStore((s) => s.meals);
  const patch = useStore((s) => s.patch);
  const today = dateKey();
  const meals = useMemo(() => all.filter((m) => m.date === today), [all, today]);
  const items = meals.flatMap((m) => m.items);
  return (
    <Card>
      <SectionTitle>היום</SectionTitle>
      {meals.length ? (
        <>
          <ul className="space-y-2">
            {meals.map((m) => (
              <li key={m.id} className="flex items-start gap-2 rounded-2xl border border-line bg-white p-3 text-sm">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5"><b>{SLOT[m.slot]}</b><span className="text-xs text-dim">{m.time}</span>{m.source === "photo-estimate" && <Badge tone="warn">מתמונה, הערכה</Badge>}
                    <button type="button" aria-pressed={Boolean(m.salty)} onClick={() => patch((s) => ({ meals: s.meals.map((x) => (x.id === m.id ? { ...x, salty: !x.salty } : x)) }))} className={m.salty ? "rounded-full bg-warn-bg px-2 py-0.5 text-[11px] text-warn" : "rounded-full border border-line px-2 py-0.5 text-[11px] text-dim"}>{m.salty ? "מלוח" : "סימון כמלוח"}</button></div>
                  <p className="truncate text-muted">{m.title}</p>
                  <p className="text-xs text-dim">חלבון ≈{sum(m.items, "protein")} ג׳{!minor && ` · ≈${sum(m.items, "kcal")} קק״ל`}</p>
                </div>
                <button aria-label="מחיקה" onClick={() => patch((s) => ({ meals: s.meals.filter((x) => x.id !== m.id) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-xl bg-surface-2 p-2"><b>{sum(items, "protein")}</b><div className="text-[11px] text-dim">ג׳ חלבון</div></div>
            <div className="rounded-xl bg-surface-2 p-2"><b>{sum(items, "carbs")}</b><div className="text-[11px] text-dim">ג׳ פחמימות</div></div>
            <div className="rounded-xl bg-surface-2 p-2"><b>{sum(items, "fat")}</b><div className="text-[11px] text-dim">ג׳ שומן</div></div>
          </div>
          <p className="mt-2 text-[11px] text-dim">כל המספרים הם הערכות.{minor ? " בגיל צמיחה המטרה היא מספיק אנרגיה ומגוון, לא ספירת קלוריות." : ""}</p>
        </>
      ) : (
        <EmptyState icon={<ChefHat className="size-5" />} title="עוד לא תועדו ארוחות היום" text="אפשר לחפש מזון, לבחור מתכון או לצלם." />
      )}
    </Card>
  );
}

function Recipes() {
  const prefs = useStore((s) => s.foodPrefs);
  const favs = useStore((s) => s.favs);
  const patch = useStore((s) => s.patch);
  const [slot, setSlot] = useState<"all" | MealSlot>("all");
  const [onlyFav, setOnlyFav] = useState(false);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const list = RECIPES.filter((r) => fitsDiet(r.diet, prefs.diet))
    .filter((r) => !r.ingredients.some((i) => prefs.allergies.some((a) => FOOD_BY_ID[i.foodId].name.includes(a))))
    .filter((r) => slot === "all" || r.slot === slot)
    .filter((r) => !onlyFav || favs.includes(`recipe:${r.id}`))
    .filter((r) => !q.trim() || r.name.includes(q.trim()));
  const toGrocery = (r: Recipe) => patch((s) => ({ groceries: [...s.groceries, ...r.ingredients.map((i) => FOOD_BY_ID[i.foodId].name).filter((n) => !s.groceries.some((g) => g.name === n && !g.done)).map((name) => ({ id: uid("gr"), name, done: false }))] }));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input aria-label="חיפוש מתכון" value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש מתכון" className="max-w-xs" />
        <Chip active={slot === "all"} onClick={() => setSlot("all")}>הכל</Chip>
        {(Object.keys(SLOT) as MealSlot[]).map((k) => <Chip key={k} active={slot === k} onClick={() => setSlot(k)}>{SLOT[k]}</Chip>)}
        <Chip active={onlyFav} onClick={() => setOnlyFav(!onlyFav)}>★ מועדפים</Chip>
      </div>
      <p className="text-xs text-dim">מותאם להעדפה שלך ({{ omnivore: "הכל", vegetarian: "צמחוני", vegan: "טבעוני", pescatarian: "פסקטריאני" }[prefs.diet]}){prefs.allergies.length ? `, בלי: ${prefs.allergies.join(", ")}` : ""}. הערכים מחושבים מטבלת המזון ומהווים הערכה.</p>
      <div className="grid gap-3 md:grid-cols-2">
        {list.map((r) => {
          const n = recipeNutrition(r);
          return (
            <Card key={r.id} className="min-w-0 space-y-2 p-4">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="font-semibold">{r.name}</div>
                  <div className="text-xs text-muted">{SLOT[r.slot]} · {r.minutes} דק׳ · ≈{n.total.protein} ג׳ חלבון · ≈{n.total.kcal} קק״ל</div>
                </div>
                <Fav k={`recipe:${r.id}`} />
              </div>
              {open === r.id && (
                <div className="space-y-2 text-sm">
                  <ul className="text-muted">{r.ingredients.map((i) => <li key={i.foodId}>• {FOOD_BY_ID[i.foodId].name} · {i.grams} ג׳</li>)}{r.extras?.map((x) => <li key={x}>• {x}</li>)}</ul>
                  <ol className="text-muted">{r.steps.map((st, i) => <li key={i}>{i + 1}. {st}</li>)}</ol>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? "סגירה" : "מתכון"}</Button>
                <Button size="sm" variant="secondary" onClick={() => addMeal({ date: dateKey(), time: nowTime(), slot: r.slot, title: r.name, items: n.items, source: "recipe", estimate: true })}>אכלתי</Button>
                <Button size="sm" variant="ghost" icon={<ShoppingCart className="size-4" />} onClick={() => toGrocery(r)}>לקניות</Button>
              </div>
            </Card>
          );
        })}
      </div>
      {!list.length && <EmptyState icon={<ChefHat className="size-5" />} title="אין מתכונים שמתאימים לסינון" />}
    </div>
  );
}

function Planner() {
  const plan = useStore((s) => s.mealPlan);
  const prefs = useStore((s) => s.foodPrefs);
  const patch = useStore((s) => s.patch);
  const days = Array.from({ length: 7 }, (_, i) => addDays(dateKey(), i));
  const options = RECIPES.filter((r) => fitsDiet(r.diet, prefs.diet));
  const set = (d: string, slot: MealSlot, v: string) => patch((s) => ({ mealPlan: { ...s.mealPlan, [d]: { ...s.mealPlan[d], [slot]: v || undefined } } }));
  function groceriesFromPlan() {
    const names = new Set<string>();
    for (const d of days) for (const v of Object.values(plan[d] ?? {})) {
      const r = RECIPES.find((x) => x.id === v);
      r?.ingredients.forEach((i) => names.add(FOOD_BY_ID[i.foodId].name));
    }
    patch((s) => ({ groceries: [...s.groceries, ...[...names].filter((n) => !s.groceries.some((g) => g.name === n && !g.done)).map((name) => ({ id: uid("gr"), name, done: false }))] }));
  }
  function autoFill() {
    const pick = (slot: MealSlot, i: number) => {
      const xs = options.filter((r) => r.slot === slot);
      return xs.length ? xs[i % xs.length].id : undefined;
    };
    patch((s) => {
      const mp = { ...s.mealPlan };
      days.forEach((d, i) => (mp[d] = { breakfast: mp[d]?.breakfast ?? pick("breakfast", i), lunch: mp[d]?.lunch ?? pick("lunch", i), dinner: mp[d]?.dinner ?? pick("dinner", i) }));
      return { mealPlan: mp };
    });
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" icon={<CalendarDays className="size-4" />} onClick={autoFill}>מילוי אוטומטי לפי ההעדפות</Button>
        <Button size="sm" variant="secondary" icon={<ShoppingCart className="size-4" />} onClick={groceriesFromPlan}>רשימת קניות מהתכנון</Button>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {days.map((d) => (
          <Card key={d} className="space-y-2 p-4">
            <div className="font-semibold">{d === dateKey() ? "היום" : heDate(d)}</div>
            {(["breakfast", "lunch", "dinner"] as MealSlot[]).map((slot) => (
              <label key={slot} className="flex items-center gap-2 text-sm">
                <span className="w-14 shrink-0 text-muted">{SLOT[slot]}</span>
                <Select value={plan[d]?.[slot] ?? ""} onChange={(e) => set(d, slot, e.target.value)} className="h-10">
                  <option value="">—</option>
                  {options.filter((r) => r.slot === slot || slot !== "breakfast").map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </Select>
              </label>
            ))}
          </Card>
        ))}
      </div>
    </div>
  );
}

function Groceries() {
  const list = useStore((s) => s.groceries);
  const patch = useStore((s) => s.patch);
  const [name, setName] = useState("");
  return (
    <Card className="space-y-3">
      <SectionTitle action={list.some((g) => g.done) ? <Button size="sm" variant="ghost" onClick={() => patch((s) => ({ groceries: s.groceries.filter((g) => !g.done) }))}>ניקוי מה שנקנה</Button> : undefined}>
        <span className="flex items-center gap-2"><ShoppingCart className="size-4 text-accent" /> רשימת קניות</span>
      </SectionTitle>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; patch((s) => ({ groceries: [...s.groceries, { id: uid("gr"), name: name.trim(), done: false }] })); setName(""); }}>
        <Input aria-label="פריט" value={name} onChange={(e) => setName(e.target.value)} placeholder="פריט חדש" />
        <Button type="submit" icon={<Plus className="size-4" />}>הוספה</Button>
      </form>
      {list.length ? (
        <ul className="space-y-1.5">
          {list.map((g) => (
            <li key={g.id} className="flex items-center gap-2">
              <button onClick={() => patch((s) => ({ groceries: s.groceries.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)) }))} aria-pressed={g.done} className={cn("flex min-h-11 flex-1 items-center gap-3 rounded-xl border px-3 text-start text-sm", g.done ? "border-green/30 bg-green-soft text-muted line-through" : "border-line bg-white")}>
                <span className={cn("grid size-6 place-items-center rounded-md border-2", g.done ? "border-green bg-green text-white" : "border-line")}>{g.done && <Check className="size-3.5" />}</span>
                {g.name}
              </button>
              <button aria-label="מחיקה" onClick={() => patch((s) => ({ groceries: s.groceries.filter((x) => x.id !== g.id) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">הרשימה ריקה. אפשר להוסיף ממתכונים או מהתכנון השבועי.</p>
      )}
    </Card>
  );
}

function TagEditor({ label, values, onChange, placeholder }: { label: string; values: string[]; onChange: (v: string[]) => void; placeholder: string }) {
  const [v, setV] = useState("");
  return (
    <Field label={label}>
      <div className="space-y-2">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (v.trim() && !values.includes(v.trim())) onChange([...values, v.trim()]); setV(""); }}>
          <Input aria-label={label} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} />
          <Button type="submit" variant="secondary">הוספה</Button>
        </form>
        <div className="flex flex-wrap gap-1.5">{values.map((x) => <Chip key={x} active onClick={() => onChange(values.filter((y) => y !== x))}>{x} ✕</Chip>)}</div>
      </div>
    </Field>
  );
}

function Prefs() {
  const prefs = useStore((s) => s.foodPrefs);
  const patch = useStore((s) => s.patch);
  const set = (p: Partial<FoodPrefs>) => patch((s) => ({ foodPrefs: { ...s.foodPrefs, ...p } }));
  return (
    <Card className="space-y-4">
      <Field label="סגנון תזונה">
        <Segmented<FoodPrefs["diet"]> value={prefs.diet} onChange={(diet) => set({ diet })} options={[{ value: "omnivore", label: "הכל" }, { value: "vegetarian", label: "צמחוני" }, { value: "vegan", label: "טבעוני" }, { value: "pescatarian", label: "דגים" }]} />
      </Field>
      <Field label="מטרה">
        <Segmented<FoodPrefs["goal"]> value={prefs.goal} onChange={(goal) => set({ goal })} options={[{ value: "balanced", label: "מאוזן" }, { value: "energy", label: "אנרגיה" }, { value: "muscle", label: "שריר" }, { value: "recovery", label: "התאוששות" }]} />
      </Field>
      <TagEditor label="אלרגיות" values={prefs.allergies} onChange={(allergies) => set({ allergies })} placeholder="למשל: בוטנים" />
      <TagEditor label="להימנע" values={prefs.avoid} onChange={(avoid) => set({ avoid })} placeholder="למשל: חריף" />
      <TagEditor label="אוהב/ת" values={prefs.likes} onChange={(likes) => set({ likes })} placeholder="למשל: אסייתי" />
      <p className="text-xs text-dim">ההעדפות מסננות מתכונים ומועברות לעוזר התזונה. אין כאן ירידה במשקל או גירעון קלורי.</p>
    </Card>
  );
}

function History({ minor }: { minor: boolean }) {
  const meals = useStore((s) => s.meals);
  const days = lastNDays(14);
  const byDay = days.map((d) => ({ d, ms: meals.filter((m) => m.date === d) }));
  return (
    <div className="space-y-4">
      <ProgressChart title="חלבון מתועד ביום (ג׳)" unit="ג׳" data={byDay.map(({ d, ms }) => ({ label: heDayShort(d), value: sum(ms.flatMap((m) => m.items), "protein") }))} />
      <ProgressChart title="ארוחות שתועדו ביום" unit="ארוחות" data={byDay.map(({ d, ms }) => ({ label: heDayShort(d), value: ms.length }))} />
      <Card>
        <SectionTitle>היסטוריית ארוחות</SectionTitle>
        {meals.length ? (
          <ul className="divide-y divide-line">
            {meals.slice(0, 40).map((m) => (
              <li key={m.id} className="py-2 text-sm">
                <span className="font-semibold">{heDate(m.date)} · {SLOT[m.slot]}</span> <span className="text-muted">{m.title}</span>
                <span className="text-xs text-dim"> · ≈{sum(m.items, "protein")} ג׳ חלבון{!minor && ` · ≈${sum(m.items, "kcal")} קק״ל`}{m.source === "photo-estimate" ? " · מתמונה" : ""}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">עוד אין ארוחות.</p>
        )}
      </Card>
    </div>
  );
}
