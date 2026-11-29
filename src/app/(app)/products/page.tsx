"use client";
import { useMemo, useState } from "react";
import { Plus, Trash2, Search, Heart, PackageCheck, GitCompare, ExternalLink, Database, ShieldAlert, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import type { CatalogCategory, CatalogProduct, ModuleId } from "@/lib/life";
import { MODULE_BY_ID } from "@/data/modules";
import { rulesAdvice } from "@/lib/moduleContext";
import { dateKey, heDate, uid } from "@/lib/utils";
import { Badge, Button, Card, Chip, EmptyState, Field, Input, SectionTitle, Select, Textarea } from "@/components/ui";
import { ModuleAI, ModuleEducation, ModuleHero, ModuleTabs, ModuleTips, Stat } from "@/components/life/ModuleKit";

const CAT: Record<CatalogCategory, string> = { skincare: "טיפוח עור", haircare: "טיפוח שיער", oral: "פה ושיניים", fragrance: "בשמים", deodorant: "דאודורנט", sleep: "אביזרי שינה", fitness: "ציוד כושר", clothing: "בגדים", hygiene: "היגיינה", grooming: "כלי טיפוח" };

/** One shape for every product in the app (catalog + products saved in other modules). */
interface Unified {
  key: string;
  name: string;
  brand: string;
  category: CatalogCategory;
  ingredients: string[];
  purpose: string;
  howToUse: string;
  precautions: string;
  link?: string;
  price?: CatalogProduct["price"];
  materials?: string;
  owned: boolean;
  wishlist: boolean;
  source: string;
  catalogId?: string;
}

function useUnified(): Unified[] {
  const catalog = useStore((s) => s.catalog);
  const products = useStore((s) => s.products);
  const scanned = useStore((s) => s.scannedProducts);
  const fragrances = useStore((s) => s.fragrances);
  return useMemo(() => {
    const pc: Record<string, CatalogCategory> = { cleanser: "skincare", moisturizer: "skincare", spf: "skincare", serum: "skincare", hair: "haircare", oral: "oral", deodorant: "deodorant", other: "hygiene" };
    const sc: Record<string, CatalogCategory> = { cleanser: "skincare", moisturizer: "skincare", spf: "skincare", serum: "skincare", exfoliant: "skincare", shampoo: "haircare", conditioner: "haircare", styling: "haircare", deodorant: "deodorant", toothpaste: "oral", mouthwash: "oral", fragrance: "fragrance", other: "hygiene" };
    return [
      ...catalog.map((p) => ({ key: `c:${p.id}`, name: p.name, brand: p.brand, category: p.category, ingredients: p.ingredients, purpose: p.purpose, howToUse: p.howToUse, precautions: p.precautions, link: p.link, price: p.price, materials: p.materials, owned: p.owned, wishlist: p.wishlist, source: p.source === "open-beauty-facts" ? "Open Beauty Facts" : p.source === "label-scan" ? "תווית" : "הזנה שלך", catalogId: p.id })),
      ...products.map((p) => ({ key: `p:${p.id}`, name: p.name, brand: "", category: pc[p.category] ?? "hygiene", ingredients: [], purpose: p.notes, howToUse: p.use === "both" ? "בוקר וערב" : p.use === "morning" ? "בוקר" : "ערב", precautions: "", owned: true, wishlist: false, source: "שגרת העור שלך" })),
      ...scanned.map((p) => ({ key: `s:${p.id}`, name: p.name, brand: p.brand, category: sc[p.type] ?? "hygiene", ingredients: p.ingredients, purpose: p.purpose, howToUse: p.howToUse, precautions: p.warnings.join(", "), owned: true, wishlist: false, source: p.ingredientsSource === "database" ? "סורק + מאגר" : "סורק תוויות" })),
      ...fragrances.map((f) => ({ key: `f:${f.id}`, name: f.name, brand: f.brand, category: "fragrance" as const, ingredients: [], purpose: f.family, howToUse: `${f.concentration}`, precautions: "", owned: true, wishlist: false, source: "מרכז הבשמים" })),
    ];
  }, [catalog, products, scanned, fragrances]);
}

export default function ProductsPage() {
  const all = useUnified();
  const [compare, setCompare] = useState<string[]>([]);
  const toggleCompare = (k: string) => setCompare((c) => (c.includes(k) ? c.filter((x) => x !== k) : c.length < 3 ? [...c, k] : c));
  return (
    <div className="space-y-5">
      <ModuleHero id="products" stat={<div className="grid grid-cols-3 gap-2"><Stat label="מוצרים" value={all.length} /><Stat label="ברשותי" value={all.filter((p) => p.owned).length} /><Stat label="משאלות" value={all.filter((p) => p.wishlist).length} /></div>}>
        <p className="relative mt-3 flex items-start gap-2 rounded-2xl bg-white/70 p-3 text-xs text-muted"><ShieldAlert className="mt-0.5 size-4 shrink-0 text-accent" /> המידע מגיע ממה שהזנת, מתוויות שסרקת או ממאגר Open Beauty Facts. האפליקציה לא ממציאה מחירים, רכיבים, זמינות או ביקורות.</p>
      </ModuleHero>
      <ModuleTabs
        tabs={[
          { id: "all", label: "כל המוצרים", content: <List items={all} compare={compare} onCompare={toggleCompare} /> },
          { id: "owned", label: "ברשותי", content: <List items={all.filter((p) => p.owned)} compare={compare} onCompare={toggleCompare} /> },
          { id: "wish", label: "רשימת משאלות", content: <List items={all.filter((p) => p.wishlist)} compare={compare} onCompare={toggleCompare} /> },
          { id: "compare", label: `השוואה (${compare.length})`, content: <Compare items={all.filter((p) => compare.includes(p.key))} /> },
          { id: "add", label: "הוספת מוצר", content: <AddProduct /> },
          { id: "recs", label: "המלצות בשבילך", content: <Recs /> },
          { id: "tips", label: "טיפים", content: <ModuleTips id="products" /> },
          { id: "learn", label: "למידה", content: <ModuleEducation id="products" /> },
        ]}
      />
    </div>
  );
}

function List({ items, compare, onCompare }: { items: Unified[]; compare: string[]; onCompare: (k: string) => void }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"all" | CatalogCategory>("all");
  const list = items.filter((p) => (cat === "all" || p.category === cat) && (!q.trim() || `${p.brand} ${p.name} ${p.ingredients.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase())));
  const cats = [...new Set(items.map((p) => p.category))];
  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
        <Input aria-label="חיפוש מוצר" value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש לפי שם, מותג או רכיב" className="ps-9" />
      </div>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
        <Chip active={cat === "all"} onClick={() => setCat("all")}>הכל</Chip>
        {cats.map((c) => <Chip key={c} active={cat === c} onClick={() => setCat(c)}>{CAT[c]}</Chip>)}
      </div>
      {list.length ? <div className="grid gap-3 md:grid-cols-2">{list.map((p) => <ProductCard key={p.key} p={p} inCompare={compare.includes(p.key)} onCompare={() => onCompare(p.key)} />)}</div> : <EmptyState icon={<PackageCheck className="size-5" />} title="אין מוצרים כאן" text="הוסיפו מוצר, סרקו תווית בסורק, או שמרו בושם במרכז הבשמים." />}
    </div>
  );
}

function ProductCard({ p, inCompare, onCompare }: { p: Unified; inCompare: boolean; onCompare: () => void }) {
  const patch = useStore((s) => s.patch);
  const [open, setOpen] = useState(false);
  const set = (x: Partial<CatalogProduct>) => p.catalogId && patch((s) => ({ catalog: s.catalog.map((c) => (c.id === p.catalogId ? { ...c, ...x } : c)) }));
  return (
    <Card className="min-w-0 space-y-2 p-4">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{p.brand ? `${p.brand} ` : ""}{p.name}</div>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted"><Badge>{CAT[p.category]}</Badge><span>מקור: {p.source}</span></div>
        </div>
        {p.catalogId && <button aria-label="מחיקה" onClick={() => patch((s) => ({ catalog: s.catalog.filter((c) => c.id !== p.catalogId) }))} className="grid size-9 place-items-center text-dim hover:text-danger"><Trash2 className="size-4" /></button>}
      </div>
      {p.price && <p className="text-sm">₪{p.price.amount} <span className="text-xs text-dim">· מחיר שהזנת · {p.price.where} · {heDate(p.price.checkedAt)}</span></p>}
      {p.purpose && <p className="text-sm text-muted">{p.purpose}</p>}
      {open && (
        <div className="space-y-1 text-sm text-muted">
          {p.howToUse && <p><b className="text-fg">שימוש:</b> {p.howToUse}</p>}
          {p.precautions && <p className="text-warn"><b>זהירות:</b> {p.precautions}</p>}
          {p.materials && <p><b className="text-fg">חומרים:</b> {p.materials}</p>}
          {p.ingredients.length > 0 && <p dir="ltr" className="text-start text-xs">{p.ingredients.join(", ")}</p>}
        </div>
      )}
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant="ghost" onClick={() => setOpen(!open)}>{open ? "פחות" : `פרטים${p.ingredients.length ? ` (${p.ingredients.length} רכיבים)` : ""}`}</Button>
        <Chip active={inCompare} onClick={onCompare}><GitCompare className="me-1 inline size-3.5" />השוואה</Chip>
        {p.catalogId && <Chip active={p.owned} onClick={() => set({ owned: !p.owned })}><PackageCheck className="me-1 inline size-3.5" />ברשותי</Chip>}
        {p.catalogId && <Chip active={p.wishlist} onClick={() => set({ wishlist: !p.wishlist })}><Heart className="me-1 inline size-3.5" />משאלה</Chip>}
        {p.link && <a href={p.link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-10 items-center gap-1 rounded-full border border-line px-3 text-xs text-accent"><ExternalLink className="size-3.5" /> קישור</a>}
      </div>
    </Card>
  );
}

function Compare({ items }: { items: Unified[] }) {
  if (items.length < 2) return <EmptyState icon={<GitCompare className="size-5" />} title="בחרו 2-3 מוצרים להשוואה" text="בכפתור ״השוואה״ בכרטיס של כל מוצר." />;
  const common = items[0].ingredients.filter((i) => items.every((p) => p.ingredients.map((x) => x.toLowerCase()).includes(i.toLowerCase())));
  const rows: [string, (p: Unified) => string][] = [
    ["מותג", (p) => p.brand || "—"],
    ["קטגוריה", (p) => CAT[p.category]],
    ["מחיר", (p) => (p.price ? `₪${p.price.amount} (${p.price.where})` : "לא הוזן")],
    ["מטרה", (p) => p.purpose || "—"],
    ["שימוש", (p) => p.howToUse || "—"],
    ["זהירות", (p) => p.precautions || "—"],
    ["מספר רכיבים", (p) => (p.ingredients.length ? String(p.ingredients.length) : "לא ידוע")],
    ["ברשותי", (p) => (p.owned ? "כן" : "לא")],
    ["מקור המידע", (p) => p.source],
  ];
  return (
    <Card className="space-y-3">
      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead><tr><th className="p-2" />{items.map((p) => <th key={p.key} className="p-2 text-start font-semibold">{p.brand} {p.name}</th>)}</tr></thead>
          <tbody>{rows.map(([label, f]) => <tr key={label} className="border-t border-line"><td className="p-2 text-xs text-dim">{label}</td>{items.map((p) => <td key={p.key} className="p-2 align-top">{f(p)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {common.length > 0 && <p className="text-sm text-muted"><b className="text-fg">רכיבים משותפים:</b> <span dir="ltr">{common.slice(0, 15).join(", ")}</span></p>}
      <p className="text-xs text-dim">ההשוואה מבוססת רק על המידע ששמור לכל מוצר.</p>
    </Card>
  );
}

type Obf = { name: string; brand: string; barcode: string; ingredients: string[] };

function AddProduct() {
  const patch = useStore((s) => s.patch);
  const empty = { name: "", brand: "", category: "skincare" as CatalogCategory, ingredients: "", materials: "", purpose: "", howToUse: "", precautions: "", link: "", price: "", where: "", owned: false, wishlist: false };
  const [f, setF] = useState(empty);
  const [source, setSource] = useState<CatalogProduct["source"]>("user");
  const [results, setResults] = useState<Obf[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const validLink = !f.link || /^https?:\/\/\S+$/.test(f.link);
  async function lookup() {
    setBusy(true);
    try {
      const r = await fetch(`/api/product-lookup?q=${encodeURIComponent(`${f.brand} ${f.name}`.trim())}`);
      const d = await r.json().catch(() => ({ results: [] }));
      setResults(d.results ?? []);
    } catch {
      setResults([]);
    } finally {
      setBusy(false);
    }
  }
  function save() {
    const price = Number(f.price);
    patch((s) => ({
      catalog: [
        { id: uid("cp"), name: f.name.trim(), brand: f.brand.trim(), category: f.category, price: price > 0 && f.where.trim() ? { amount: price, currency: "ILS", where: f.where.trim(), checkedAt: dateKey() } : undefined, ingredients: f.ingredients.split(/,(?![^(]*\))/).map((x) => x.trim()).filter(Boolean), materials: f.materials.trim() || undefined, purpose: f.purpose.trim(), howToUse: f.howToUse.trim(), precautions: f.precautions.trim(), link: f.link.trim() || undefined, source, owned: f.owned, wishlist: f.wishlist, createdAt: dateKey() },
        ...s.catalog,
      ],
      moduleDone: f.owned ? { ...s.moduleDone, [dateKey()]: [...new Set([...(s.moduleDone[dateKey()] ?? []), "products:own"])] } : s.moduleDone,
    }));
    setF(empty);
    setSource("user");
    setResults(null);
    setSaved(true);
  }
  const showIngredients = !["fitness", "clothing", "sleep", "grooming"].includes(f.category);
  return (
    <div className="grid gap-4 lg:grid-cols-5">
      <Card className="space-y-3 lg:col-span-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="שם המוצר"><Input id="cp-name" value={f.name} onChange={(e) => { setF({ ...f, name: e.target.value }); setSaved(false); }} /></Field>
          <Field label="מותג"><Input id="cp-brand" value={f.brand} onChange={(e) => setF({ ...f, brand: e.target.value })} /></Field>
          <Field label="קטגוריה"><Select id="cp-cat" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value as CatalogCategory })}>{(Object.keys(CAT) as CatalogCategory[]).map((k) => <option key={k} value={k}>{CAT[k]}</option>)}</Select></Field>
          <Field label="קישור (אופציונלי)" hint={validLink ? undefined : "קישור צריך להתחיל ב-https://"}><Input id="cp-link" dir="ltr" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} placeholder="https://" /></Field>
        </div>
        {showIngredients ? (
          <Field label="רכיבים (מופרדים בפסיק, כפי שכתוב על המוצר)"><Textarea dir="ltr" value={f.ingredients} onChange={(e) => setF({ ...f, ingredients: e.target.value })} className="min-h-16 text-start" /></Field>
        ) : (
          <Field label="חומרים (אופציונלי)"><Input value={f.materials} onChange={(e) => setF({ ...f, materials: e.target.value })} placeholder="למשל: 100% כותנה" /></Field>
        )}
        <Field label="מטרה עיקרית"><Input value={f.purpose} onChange={(e) => setF({ ...f, purpose: e.target.value })} /></Field>
        <Field label="הוראות שימוש"><Input value={f.howToUse} onChange={(e) => setF({ ...f, howToUse: e.target.value })} /></Field>
        <Field label="אזהרות"><Input value={f.precautions} onChange={(e) => setF({ ...f, precautions: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="מחיר שראית (₪, אופציונלי)"><Input type="number" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} /></Field>
          <Field label="איפה ראית את המחיר"><Input value={f.where} onChange={(e) => setF({ ...f, where: e.target.value })} placeholder="חנות או אתר" /></Field>
        </div>
        <div className="flex flex-wrap gap-2"><Chip active={f.owned} onClick={() => setF({ ...f, owned: !f.owned })}>יש לי את זה</Chip><Chip active={f.wishlist} onClick={() => setF({ ...f, wishlist: !f.wishlist })}>לרשימת המשאלות</Chip></div>
        <Button className="w-full" disabled={!f.name.trim() || !validLink} icon={<Plus className="size-4" />} onClick={save}>{saved ? "נשמר! להוסיף עוד" : "שמירה"}</Button>
        <p className="text-xs text-dim">מחיר נשמר רק אם הזנת גם איפה ראית אותו, ומוצג עם התאריך.</p>
      </Card>
      <Card className="space-y-3 lg:col-span-2">
        <SectionTitle><span className="flex items-center gap-2"><Database className="size-4 text-accent" /> מילוי מהמאגר</span></SectionTitle>
        <p className="text-sm text-muted">כתבו שם ומותג, וחפשו את הרכיבים ב-Open Beauty Facts.</p>
        <Button variant="secondary" disabled={(f.name + f.brand).trim().length < 2} loading={busy} icon={<Search className="size-4" />} onClick={lookup}>חיפוש במאגר</Button>
        {results && (results.length ? (
          <ul className="space-y-1.5">{results.map((r, i) => (
            <li key={i} className="flex items-center gap-2 rounded-xl border border-line bg-white p-2 text-sm">
              <span className="min-w-0 flex-1 truncate">{r.brand} {r.name} <span className="text-xs text-dim">· {r.ingredients.length} רכיבים</span></span>
              <Button size="sm" variant="secondary" onClick={() => { setF({ ...f, name: r.name || f.name, brand: r.brand || f.brand, ingredients: r.ingredients.join(", "), link: r.barcode ? `https://world.openbeautyfacts.org/product/${r.barcode}` : f.link }); setSource("open-beauty-facts"); }}>זה המוצר</Button>
            </li>
          ))}</ul>
        ) : <p className="text-sm text-muted">לא נמצא במאגר. אפשר להזין ידנית או לצלם תווית בסורק.</p>)}
      </Card>
    </div>
  );
}

function Recs() {
  const ids: ModuleId[] = ["sleep", "fitness", "posture", "hygiene", "hydration", "style"];
  const recs = ids.map((id) => ({ id, types: rulesAdvice(id).productTypes })).filter((r) => r.types.length);
  return (
    <div className="space-y-4">
      <Card className="space-y-3">
        <SectionTitle><span className="flex items-center gap-2"><Sparkles className="size-4 text-accent" /> סוגי מוצרים שיכולים לעזור לך</span></SectionTitle>
        <p className="text-sm text-muted">לפי מה שתיעדת במודולים האחרים. אלה סוגי מוצרים, לא מותגים.</p>
        <ul className="space-y-2">{recs.map((r) => <li key={r.id} className="rounded-2xl border border-line bg-white p-3 text-sm"><b>{MODULE_BY_ID[r.id].title}:</b> <span className="text-muted">{r.types.join(" · ")}</span></li>)}</ul>
      </Card>
      <ModuleAI id="products" prompts={["מה כדאי לקנות קודם לשגרה בסיסית?", "איך להשוות בין שני קרמים?"]} />
    </div>
  );
}
