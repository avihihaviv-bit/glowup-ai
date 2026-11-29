"use client";
import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  Moon, Salad, GlassWater, Dumbbell, PersonStanding, Wind, Pill, ShowerHead, Shirt, MessageCircleHeart, ListChecks, ShoppingBag,
  Check, Search, Star, BookOpen, Sparkles, Bell, BellOff, Plus, Trash2, Clock, ChevronDown, TrendingUp, ListTodo, Info, Repeat,
} from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine } from "recharts";
import { useStore } from "@/lib/store";
import { MODULE_BY_ID, type ModuleDef } from "@/data/modules";
import { TIPS } from "@/data/tips";
import { useAIStatus, postJSON, profileContext, ApiError } from "@/lib/api";
import { moduleContext, rulesAdvice } from "@/lib/moduleContext";
import type { ModuleAdviceRecord, ModuleId, Reminder } from "@/lib/life";
import { cn, dateKey, uid } from "@/lib/utils";
import { Badge, Button, Card, Chip, EmptyState, Input, ProgressBar, SectionTitle } from "@/components/ui";
import { TipCard } from "@/components/TipCard";
import { SourceLinks } from "@/components/SourceLinks";

/** Stable empty array for store selectors (a new [] each render causes an infinite update loop). */
export const EMPTY: string[] = [];

export const MODULE_ICON: Record<ModuleId, typeof Moon> = {
  sleep: Moon, nutrition: Salad, hydration: GlassWater, fitness: Dumbbell, posture: PersonStanding, stress: Wind,
  vitamins: Pill, hygiene: ShowerHead, style: Shirt, confidence: MessageCircleHeart, habits: ListChecks, products: ShoppingBag,
};

/* ---------------- hero ---------------- */

export function ModuleHero({ id, stat, children }: { id: ModuleId; stat?: ReactNode; children?: ReactNode }) {
  const m = MODULE_BY_ID[id];
  const Icon = MODULE_ICON[id];
  const done = useStore((s) => s.moduleDone[dateKey()] ?? EMPTY);
  const doneCount = m.actions.filter((a) => done.includes(`${id}:${a.id}`)).length;
  const pct = m.actions.length ? Math.round((doneCount / m.actions.length) * 100) : 0;
  return (
    <div className="relative overflow-hidden rounded-[28px] border border-white/70 bg-gradient-to-br from-white via-[#eef5ff] to-[#dcebff] p-5 shadow-[0_18px_40px_-24px_rgba(40,120,240,0.55)]">
      <div className="pointer-events-none absolute -end-10 -top-12 size-44 rounded-full bg-accent/15 blur-2xl" />
      <div className="relative flex items-start gap-4">
        <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#6cb6ff] via-accent to-[#1847b8] text-white shadow-[0_10px_24px_-10px_rgba(40,120,240,0.9),inset_0_1px_0_rgba(255,255,255,0.45)]">
          <Icon className="size-7" />
        </div>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold leading-tight">{m.title}</h1>
          <p className="mt-0.5 text-sm text-muted">{m.subtitle}</p>
        </div>
      </div>
      <div className="relative mt-4 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-center">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs text-muted">
            <span>פעולות היום</span>
            <span className="tabular-nums">{doneCount}/{m.actions.length}</span>
          </div>
          <ProgressBar value={pct} />
        </div>
        {stat && <div className="text-sm">{stat}</div>}
      </div>
      {children}
    </div>
  );
}

/* ---------------- tabs ---------------- */

export function ModuleTabs({ tabs }: { tabs: { id: string; label: string; content: ReactNode }[] }) {
  const [tab, setTab] = useState(tabs[0].id);
  const cur = tabs.find((t) => t.id === tab) ?? tabs[0];
  return (
    <div className="space-y-4">
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist">
        <div className="flex w-max gap-1.5 rounded-2xl border border-line bg-white/80 p-1 shadow-sm backdrop-blur">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === cur.id}
              onClick={() => setTab(t.id)}
              className={cn("min-h-10 rounded-xl px-3.5 text-sm font-medium transition", t.id === cur.id ? "bg-accent text-white shadow-[0_6px_16px_-8px_rgba(40,120,240,0.9)]" : "text-muted hover:text-fg")}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div role="tabpanel">{cur.content}</div>
    </div>
  );
}

/* ---------------- daily actions ---------------- */

export function TodayActions({ id, extra }: { id: ModuleId; extra?: ReactNode }) {
  const m = MODULE_BY_ID[id];
  const done = useStore((s) => s.moduleDone[dateKey()] ?? EMPTY);
  const toggle = useStore((s) => s.toggleModuleDone);
  const habits = useStore((s) => s.habits);
  const patch = useStore((s) => s.patch);
  return (
    <Card>
      <SectionTitle>
        <span className="flex items-center gap-2"><ListTodo className="size-4 text-accent" /> הפעולות של היום</span>
      </SectionTitle>
      <ul className="space-y-2">
        {m.actions.map((a) => {
          const key = `${id}:${a.id}`;
          const on = done.includes(key);
          const isHabit = habits.some((h) => h.title === a.title && !h.archived);
          return (
            <li key={a.id} className="flex items-center gap-2">
              <button onClick={() => toggle(key)} aria-pressed={on} className={cn("flex min-h-12 flex-1 items-center gap-3 rounded-2xl border px-3 text-start text-sm transition", on ? "border-green/40 bg-green-soft" : "border-line bg-white hover:border-accent/40")}>
                <span className={cn("grid size-7 shrink-0 place-items-center rounded-lg border-2", on ? "border-green bg-green text-white" : "border-line")}>{on && <Check className="size-4" />}</span>
                <span className={cn("flex-1", on && "text-muted line-through")}>{a.title}</span>
                {a.minutes > 0 && <span className="text-xs text-dim">{a.minutes} דק׳</span>}
              </button>
              <button
                title={isHabit ? "כבר בהרגלים" : "הוספה להרגלים יומיים"}
                aria-label="הוספה להרגלים"
                disabled={isHabit}
                onClick={() => patch((s) => ({ habits: [...s.habits, { id: uid("hb"), title: a.title, module: id, days: [0, 1, 2, 3, 4, 5, 6], createdAt: dateKey() }] }))}
                className={cn("grid size-11 shrink-0 place-items-center rounded-xl border", isHabit ? "border-green/30 text-green" : "border-line text-dim hover:text-accent")}
              >
                {isHabit ? <Check className="size-4" /> : <Repeat className="size-4" />}
              </button>
            </li>
          );
        })}
      </ul>
      {extra}
      <p className="mt-2 text-xs text-dim">הסימונים נספרים בדשבורד הראשי. הכפתור <Repeat className="inline size-3" /> הופך פעולה להרגל קבוע.</p>
    </Card>
  );
}

/* ---------------- tips: search + favorites ---------------- */

export function ModuleTips({ id }: { id: ModuleId }) {
  const m = MODULE_BY_ID[id];
  const favs = useStore((s) => s.tipFavorites);
  const [q, setQ] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return TIPS.filter((x) => m.tipCats.includes(x.category))
      .filter((x) => !onlyFav || favs.includes(x.id))
      .filter((x) => !t || `${x.title} ${x.description} ${x.subcategory} ${x.products.join(" ")}`.toLowerCase().includes(t));
  }, [m.tipCats, q, onlyFav, favs]);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
          <Input aria-label="חיפוש טיפים" value={q} onChange={(e) => setQ(e.target.value)} placeholder="חיפוש טיפים…" className="ps-9" />
        </div>
        <Chip active={onlyFav} onClick={() => setOnlyFav((v) => !v)}>
          <Star className={cn("me-1 inline size-3.5", onlyFav && "fill-current")} /> מועדפים
        </Chip>
      </div>
      <p className="text-xs text-dim">{list.length} טיפים</p>
      {list.length ? (
        <div className="grid gap-3 md:grid-cols-2">{list.map((t) => <TipCard key={t.id} tip={t} />)}</div>
      ) : (
        <EmptyState icon={<Search className="size-5" />} title={onlyFav ? "עוד אין מועדפים" : "לא נמצאו טיפים"} text={onlyFav ? "סמנו כוכב בטיפים שאהבתם." : "נסו מילה אחרת."} />
      )}
    </div>
  );
}

/* ---------------- education ---------------- */

export function ModuleEducation({ id, children }: { id: ModuleId; children?: ReactNode }) {
  const m = MODULE_BY_ID[id];
  const [open, setOpen] = useState<string | null>(m.education[0]?.id ?? null);
  return (
    <div className="space-y-3">
      {m.education.map((a) => (
        <Card key={a.id} className="p-0">
          <button onClick={() => setOpen(open === a.id ? null : a.id)} aria-expanded={open === a.id} className="flex min-h-14 w-full items-center gap-3 px-4 text-start">
            <BookOpen className="size-4 shrink-0 text-accent" />
            <span className="flex-1 font-semibold">{a.title}</span>
            <ChevronDown className={cn("size-4 text-dim transition", open === a.id && "rotate-180")} />
          </button>
          {open === a.id && (
            <div className="space-y-2 border-t border-line px-4 pb-4 pt-3 text-sm leading-6 text-muted">
              {a.body.map((p) => <p key={p}>{p}</p>)}
              {a.sources.length > 0 && <SourceLinks keys={a.sources} />}
            </div>
          )}
        </Card>
      ))}
      {children}
      <p className="flex items-start gap-2 text-xs text-dim"><Info className="mt-0.5 size-3.5 shrink-0" /> {m.boundary}</p>
    </div>
  );
}

/* ---------------- personal AI ---------------- */

export function ModuleAI({ id, prompts = [] }: { id: ModuleId; prompts?: string[] }) {
  const ai = useAIStatus();
  const rec = useStore((s) => s.moduleAdvice[id]);
  const patch = useStore((s) => s.patch);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const m = MODULE_BY_ID[id];

  async function run(question?: string) {
    setBusy(true);
    let record: ModuleAdviceRecord;
    const ctx = moduleContext(id);
    if (ai.aiEnabled) {
      try {
        const res = await postJSON<{ advice: ModuleAdviceRecord["data"] }>("/api/module-ai", { module: id, question: question || undefined, context: ctx, profile: profileContext(useStore.getState().profile) });
        record = { date: dateKey(), source: "ai", question, data: res.advice };
      } catch (e) {
        const status = e instanceof ApiError ? e.status : 0;
        record = { date: dateKey(), source: "rules", question, fallback: status === 422 ? "הבקשה נדחתה, נסו ניסוח אחר" : (e as Error).message, data: rulesAdvice(id) };
      }
    } else {
      record = { date: dateKey(), source: "rules", question, data: rulesAdvice(id) };
    }
    patch((s) => ({ moduleAdvice: { ...s.moduleAdvice, [id]: record } }));
    setBusy(false);
  }

  function addAsHabit(title: string) {
    patch((s) => (s.habits.some((h) => h.title === title) ? {} : { habits: [...s.habits, { id: uid("hb"), title, module: id, days: [0, 1, 2, 3, 4, 5, 6], createdAt: dateKey() }] }));
  }

  return (
    <div className="space-y-3">
      <Card className="bg-gradient-to-br from-white to-accent-soft">
        <SectionTitle>
          <span className="flex items-center gap-2"><Sparkles className="size-4 text-accent" /> המלצה אישית</span>
        </SectionTitle>
        <p className="text-sm text-muted">ההמלצה מתחשבת גם במודולים האחרים: שינה, אימונים, סטרס, תזונה ואירועים קרובים.</p>
        <div className="mt-3 flex gap-2">
          <Input aria-label="שאלה" value={q} onChange={(e) => setQ(e.target.value)} placeholder="שאלה ספציפית (אופציונלי)" maxLength={500} />
          <Button loading={busy} icon={<Sparkles className="size-4" />} onClick={() => run(q.trim())}>קבלת המלצה</Button>
        </div>
        {prompts.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {prompts.map((p) => (
              <Chip key={p} onClick={() => { setQ(p); void run(p); }}>{p}</Chip>
            ))}
          </div>
        )}
        {!ai.loading && !ai.aiEnabled && <p className="mt-2 text-xs text-dim">מצב דמו: ההמלצה מבוססת כללים ועל הנתונים שלך.</p>}
      </Card>
      {rec && (
        <Card className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={rec.source === "ai" ? "accent" : "default"}>{rec.source === "ai" ? "AI" : "מבוסס כללים"}</Badge>
            {rec.question && <span className="text-xs text-dim">״{rec.question}״</span>}
          </div>
          {rec.fallback && <p className="rounded-xl bg-warn-bg p-2 text-xs text-warn">ה-AI לא היה זמין ({rec.fallback}), אז מוצגת המלצה מבוססת כללים.</p>}
          <p className="leading-7">{rec.data.summary}</p>
          {rec.data.actions.length > 0 && (
            <ul className="space-y-2">
              {rec.data.actions.map((a) => (
                <li key={a.title} className="flex items-start gap-2 rounded-2xl border border-line bg-white p-3 text-sm">
                  <div className="flex-1">
                    <div className="font-semibold">{a.title}{a.minutes > 0 && <span className="ms-2 text-xs font-normal text-dim">{a.minutes} דק׳</span>}</div>
                    <p className="text-muted">{a.why}</p>
                  </div>
                  <Button size="sm" variant="ghost" icon={<Repeat className="size-4" />} onClick={() => addAsHabit(a.title)}>להרגל</Button>
                </li>
              ))}
            </ul>
          )}
          {rec.data.routine.length > 0 && (
            <div>
              <div className="mb-1 text-xs font-semibold text-muted">שגרה מוצעת</div>
              <ol className="space-y-1 text-sm text-muted">
                {rec.data.routine.map((r, i) => <li key={i}>{i + 1}. {r.step}{r.minutes ? ` · ${r.minutes} דק׳` : ""}</li>)}
              </ol>
            </div>
          )}
          {rec.data.tips.length > 0 && <ul className="space-y-1 text-sm text-muted">{rec.data.tips.map((t) => <li key={t}>• {t}</li>)}</ul>}
          {rec.data.productTypes.length > 0 && <p className="text-xs text-muted">סוגי מוצרים שיכולים לעזור: {rec.data.productTypes.join(" · ")}</p>}
          {rec.data.cautions.length > 0 && <div className="rounded-xl bg-warn-bg p-2 text-xs text-warn">{rec.data.cautions.join(" ")}</div>}
        </Card>
      )}
      <p className="text-xs text-dim">{m.boundary}</p>
    </div>
  );
}

/* ---------------- reminders ---------------- */

const DAYS = ["א", "ב", "ג", "ד", "ה", "ו", "ש"];

export function ModuleReminders({ id }: { id: ModuleId }) {
  const m = MODULE_BY_ID[id];
  const all = useStore((s) => s.reminders);
  const list = useMemo(() => all.filter((r) => r.module === id), [all, id]);
  const patch = useStore((s) => s.patch);
  const [perm, setPerm] = useState<NotificationPermission | "unsupported">(() => (typeof Notification === "undefined" ? "unsupported" : Notification.permission));
  const update = (r: Reminder) => patch((s) => ({ reminders: s.reminders.map((x) => (x.id === r.id ? r : x)) }));
  const add = (title = "תזכורת", time = "20:00", days = [0, 1, 2, 3, 4, 5, 6]) =>
    patch((s) => ({ reminders: [...s.reminders, { id: uid("rm"), module: id, title, time, days, enabled: true, href: m.href }] }));

  return (
    <Card className="space-y-3">
      <SectionTitle action={<Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={() => add()}>תזכורת</Button>}>
        <span className="flex items-center gap-2"><Bell className="size-4 text-accent" /> תזכורות</span>
      </SectionTitle>
      {list.length === 0 && m.reminders.length > 0 && (
        <div className="rounded-2xl bg-surface-2 p-3 text-sm">
          <p className="text-muted">תזכורות מומלצות:</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {m.reminders.map((r) => (
              <Chip key={r.title + r.time} onClick={() => add(r.title, r.time, r.days)}>+ {r.title} · {r.time}</Chip>
            ))}
          </div>
        </div>
      )}
      <ul className="space-y-2">
        {list.map((r) => (
          <li key={r.id} className="space-y-2 rounded-2xl border border-line bg-white p-3">
            <div className="flex items-center gap-2">
              <Input aria-label="כותרת התזכורת" value={r.title} onChange={(e) => update({ ...r, title: e.target.value })} className="h-10" />
              <Input aria-label="שעה" type="time" value={r.time} onChange={(e) => update({ ...r, time: e.target.value })} className="h-10 w-28 shrink-0" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {DAYS.map((d, i) => (
                <button key={d} onClick={() => update({ ...r, days: r.days.includes(i) ? r.days.filter((x) => x !== i) : [...r.days, i].sort() })} aria-pressed={r.days.includes(i)} className={cn("grid size-9 place-items-center rounded-full border text-xs", r.days.includes(i) ? "border-accent bg-accent-soft text-accent-strong" : "border-line text-dim")}>{d}</button>
              ))}
              <span className="flex-1" />
              <button onClick={() => update({ ...r, enabled: !r.enabled })} aria-label={r.enabled ? "השבתה" : "הפעלה"} className="grid size-9 place-items-center rounded-xl border border-line text-dim">{r.enabled ? <Bell className="size-4 text-accent" /> : <BellOff className="size-4" />}</button>
              <button onClick={() => patch((s) => ({ reminders: s.reminders.filter((x) => x.id !== r.id) }))} aria-label="מחיקה" className="grid size-9 place-items-center rounded-xl border border-line text-dim hover:text-danger"><Trash2 className="size-4" /></button>
            </div>
          </li>
        ))}
      </ul>
      {perm === "default" && (
        <Button size="sm" variant="ghost" icon={<Bell className="size-4" />} onClick={async () => setPerm(await Notification.requestPermission())}>לאפשר התראות בדפדפן</Button>
      )}
      <p className="flex items-start gap-1.5 text-xs text-dim">
        <Clock className="mt-0.5 size-3.5 shrink-0" />
        התזכורות מופיעות בפעמון ובחלון קופץ כשהאפליקציה פתוחה{perm === "granted" ? ", וגם כהתראת דפדפן" : ""}. התראות כשהאפליקציה סגורה לגמרי דורשות שירות Push בשרת, שעוד לא קיים.
      </p>
    </Card>
  );
}

/* ---------------- progress chart ---------------- */

export function ProgressChart({ data, unit, target, title }: { data: { label: string; value: number }[]; unit: string; target?: number; title: string }) {
  const has = data.some((d) => d.value > 0);
  return (
    <Card>
      <SectionTitle>
        <span className="flex items-center gap-2"><TrendingUp className="size-4 text-accent" /> {title}</span>
      </SectionTitle>
      {has ? (
        <div className="h-44" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
              <XAxis dataKey="label" tick={{ fontSize: 10, fill: "var(--text-dim)" }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
              <YAxis tick={{ fontSize: 10, fill: "var(--text-dim)" }} tickLine={false} axisLine={false} width={40} />
              <Tooltip formatter={(v) => [`${v} ${unit}`, ""]} contentStyle={{ borderRadius: 12, border: "1px solid var(--border)", fontSize: 12 }} />
              {target ? <ReferenceLine y={target} stroke="var(--green)" strokeDasharray="4 4" /> : null}
              <Bar dataKey="value" fill="var(--accent)" radius={[6, 6, 0, 0]} maxBarSize={22} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="py-6 text-center text-sm text-muted">עוד אין נתונים. אחרי כמה ימי תיעוד יופיע כאן גרף.</p>
      )}
    </Card>
  );
}

/* ---------------- small helpers ---------------- */

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/80 bg-white/80 p-3 shadow-sm">
      <div className="text-xs text-muted">{label}</div>
      <div className="text-xl font-extrabold tabular-nums">{value}</div>
      {sub && <div className="text-[11px] text-dim">{sub}</div>}
    </div>
  );
}

export function Fav({ k, className }: { k: string; className?: string }) {
  const on = useStore((s) => s.favs.includes(k));
  const toggle = useStore((s) => s.toggleFav);
  return (
    <button onClick={() => toggle(k)} aria-pressed={on} aria-label={on ? "הסרה מהמועדפים" : "הוספה למועדפים"} className={cn("grid size-9 shrink-0 place-items-center rounded-xl", on ? "text-warn" : "text-dim hover:text-warn", className)}>
      <Star className={cn("size-4", on && "fill-current")} />
    </button>
  );
}

export function ModuleLink({ id, label }: { id: ModuleId; label?: string }) {
  const m: ModuleDef = MODULE_BY_ID[id];
  const Icon = MODULE_ICON[id];
  return (
    <Link href={m.href} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-white px-3 text-xs text-muted hover:border-accent hover:text-accent">
      <Icon className="size-3.5" /> {label ?? m.title}
    </Link>
  );
}

export function Scale({ label, value, onChange, low, high }: { label: string; value: number; onChange: (v: number) => void; low: string; high: string }) {
  return (
    <div role="group" aria-label={label}>
      <div className="mb-1.5 text-sm font-medium">{label}</div>
      <div className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} onClick={() => onChange(n)} aria-pressed={value === n} className={cn("min-h-11 rounded-xl border text-sm font-semibold transition", value === n ? "border-accent bg-accent text-white" : "border-line bg-white text-muted")}>{n}</button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-dim"><span>{low}</span><span>{high}</span></div>
    </div>
  );
}
