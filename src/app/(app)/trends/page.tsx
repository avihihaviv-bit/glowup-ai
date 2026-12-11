"use client";
import { useMemo, useState } from "react";
import { Flame, SquarePlay, Music2, Plus, Check, AlertTriangle, ExternalLink, ShoppingBag, Info, HeartHandshake, Sparkles, Search, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { BASIS_LABEL, KIND_LABEL, SCENE_LABEL, TRENDS, VERDICT, VIDEOS, type Platform, type Scene, type TrendItem, type TrendKind, type Verdict } from "@/data/trends";
import { cn, dateKey, uid } from "@/lib/utils";
import { addTaskToPlan, planDay } from "@/lib/plan";
import { Badge, Button, Card, Chip, PageHeader, SectionTitle } from "@/components/ui";
import { SourceLinks } from "@/components/SourceLinks";

const VIDEO_BY_ID = Object.fromEntries(VIDEOS.map((v) => [v.id, v]));
const PlatformIcon = ({ p, className }: { p: Platform; className?: string }) => (p === "youtube" ? <SquarePlay className={cn("text-[#e0342b]", className)} /> : <Music2 className={className} />);

export default function TrendsPage() {
  const [platform, setPlatform] = useState<Platform | "all">("all");
  const [verdict, setVerdict] = useState<Verdict | "all">("all");
  const [kind, setKind] = useState<TrendKind | "all">("all");
  const [scene, setScene] = useState<Scene | "all">("all");
  const [query, setQuery] = useState("");
  // "Added" comes from the saved plan, so it survives a reload instead of offering the same habit again.
  const plan = useStore((s) => s.plan);
  const todayCustom = useStore((s) => s.customTasks[dateKey()]);
  const added = useMemo(() => {
    const titles = new Set([...(plan?.tasks ?? []).map((t) => t.title), ...(todayCustom ?? []).map((t) => t.title)]);
    return Object.fromEntries(TRENDS.filter((t) => t.task && titles.has(t.task.title)).map((t) => [t.id, true])) as Record<string, boolean>;
  }, [plan, todayCustom]);

  const q = query.trim().toLowerCase();
  const list = useMemo(
    () =>
      TRENDS.filter(
        (t) =>
          (!q || [t.title, t.claim, t.why, ...t.how, ...t.videos.map((v) => VIDEO_BY_ID[v]?.creator ?? "")].join(" ").toLowerCase().includes(q)) &&
          (platform === "all" || t.videos.some((v) => VIDEO_BY_ID[v]?.platform === platform)) &&
          (verdict === "all" || t.verdict === verdict) &&
          (kind === "all" || t.kind === kind) &&
          (scene === "all" || t.scene === scene),
      ),
    [q, platform, verdict, kind, scene],
  );

  function addToRoutine(t: TrendItem) {
    if (!t.task) return;
    const s = useStore.getState();
    const task = { id: uid("tr"), title: t.task.title, category: t.task.category, minutes: t.task.minutes, how: t.task.how, why: t.why, frequency: t.task.frequency, startWeek: 1, custom: true };
    if (s.plan && planDay(s.plan)) s.setPlan(addTaskToPlan(s.plan, task, dateKey()));
    else s.addCustomTasks([task]);
  }

  const starter = TRENDS.filter((t) => t.scene === "softmax" && t.task);
  const starterDone = starter.every((t) => added[t.id]);
  function addStarter() {
    for (const t of starter) if (!added[t.id]) addToRoutine(t);
  }

  return (
    <div className="space-y-6">
      <PageHeader title="טרנדים: מה באמת עובד" subtitle="עצות glow up מסרטונים פופולריים ביוטיוב ובטיקטוק, עם בדיקה מה עובד, מה זמני ומה לא מוכח." icon={<Flame className="size-5" />} />

      <Card className="flex items-start gap-3 p-4 text-sm text-muted">
        <Info className="mt-0.5 size-5 shrink-0 text-accent" />
        <p>
          בסרטוני TikTok העצות נלקחו מהכתוביות של הסרטון עצמו, כלומר ממה שנאמר בו. ב-YouTube לא הייתה גישה לתוכן הסרטון, אז מופיע רק מה שכתוב בכותרת ובתיאור, ומסומן כך. כל עצה קיבלה בדיקה מול מקורות אמינים ודרך בטוחה לעשות אותה.
        </p>
      </Card>

      <Card className="space-y-3 p-4">
        <SectionTitle><span className="flex items-center gap-2"><Sparkles className="size-4 text-accent" /> Looksmaxxing או Softmaxxing?</span></SectionTitle>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="rounded-2xl bg-green-soft p-3">
            <div className="font-semibold text-green">Softmaxxing</div>
            <p className="mt-1 text-muted">שדרוגים קטנים ובטוחים: עור, שיער, זקן, ריח, יציבה, בגדים שיושבים טוב, שינה וכושר. זה מה שהאפליקציה בנויה סביבו.</p>
          </div>
          <div className="rounded-2xl bg-warn-bg p-3">
            <div className="font-semibold text-warn">Looksmaxxing</div>
            <p className="mt-1 text-muted">הסצנה ה״קשה״: דירוג פנים, mewing, מסטיק ללסת, ותרגולים מסוכנים כמו מכות בעצמות. בדקנו כל טענה, וחלק מהן מסומנות ״מסוכן״.</p>
          </div>
        </div>
        <p className="flex items-start gap-2 rounded-2xl bg-surface-2 p-3 text-xs text-muted">
          <HeartHandshake className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>מומחים לבריאות הנפש מזהירים שהשוואה ודירוג מתמידים של הפנים יכולים להגביר חרדה ודימוי גוף שלילי. הערך שלך לא נקבע לפי ציון. אם המחשבות על המראה תופסות הרבה מהיום, כדאי לדבר עם מישהו. ער״ן: 1201.</span>
        </p>
        <SourceLinks keys={["childMindLooksmax", "hopkinsLooksmax"]} />
        <Button size="sm" variant={starterDone ? "green" : "primary"} icon={starterDone ? <Check className="size-4" /> : <Plus className="size-4" />} disabled={starterDone} onClick={addStarter}>
          {starterDone ? "ערכת Softmax נוספה" : `הוספת ערכת Softmax (${starter.length} הרגלים)`}
        </Button>
      </Card>

      <div className="space-y-2">
        <label className="relative block">
          <span className="sr-only">חיפוש בטרנדים</span>
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-dim" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="חיפוש: רוזמרין, שינה, מסטיק, @יוצר..."
            className="h-11 w-full rounded-2xl border border-line bg-white ps-9 pe-10 text-sm outline-none focus:border-accent"
          />
          {query && (
            <button type="button" aria-label="ניקוי חיפוש" onClick={() => setQuery("")} className="absolute inset-y-0 end-1 my-auto grid size-9 place-items-center rounded-xl text-dim hover:text-fg">
              <X className="size-4" />
            </button>
          )}
        </label>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0">
          <Chip active={scene === "all"} onClick={() => setScene("all")}>כל הסגנונות</Chip>
          {(Object.keys(SCENE_LABEL) as Scene[]).map((k) => (
            <Chip key={k} active={scene === k} onClick={() => setScene(k)}>{SCENE_LABEL[k]}</Chip>
          ))}
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0">
          <Chip active={platform === "all"} onClick={() => setPlatform("all")}>כל הפלטפורמות</Chip>
          <Chip active={platform === "youtube"} onClick={() => setPlatform("youtube")}>YouTube</Chip>
          <Chip active={platform === "tiktok"} onClick={() => setPlatform("tiktok")}>TikTok</Chip>
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0">
          <Chip active={verdict === "all"} onClick={() => setVerdict("all")}>כל הבדיקות</Chip>
          {(Object.keys(VERDICT) as Verdict[]).map((v) => (
            <Chip key={v} active={verdict === v} onClick={() => setVerdict(v)}>{VERDICT[v].label}</Chip>
          ))}
        </div>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 [&>*]:shrink-0">
          <Chip active={kind === "all"} onClick={() => setKind("all")}>כל הסוגים</Chip>
          {(Object.keys(KIND_LABEL) as TrendKind[]).map((k) => (
            <Chip key={k} active={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</Chip>
          ))}
        </div>
      </div>

      <p className="text-xs text-muted" aria-live="polite">
        {list.length === TRENDS.length ? `${TRENDS.length} שיטות נבדקו` : `${list.length} מתוך ${TRENDS.length} שיטות`}
        {list.length !== TRENDS.length && (
          <button type="button" className="ms-2 text-accent underline-offset-2 hover:underline" onClick={() => { setQuery(""); setPlatform("all"); setVerdict("all"); setKind("all"); setScene("all"); }}>
            איפוס סינון
          </button>
        )}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        {list.map((t) => (
          <Card key={t.id} className="flex min-w-0 flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold">{t.title}</h3>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Badge>{KIND_LABEL[t.kind]}</Badge>
                  {t.scene && <Badge tone={t.scene === "softmax" ? "green" : "warn"}>{SCENE_LABEL[t.scene]}</Badge>}
                  {t.minutes > 0 && <Badge>{t.minutes} דק׳</Badge>}
                </div>
              </div>
              <Badge tone={VERDICT[t.verdict].tone} className="shrink-0 whitespace-nowrap">{VERDICT[t.verdict].label}</Badge>
            </div>

            <div className="rounded-2xl bg-surface-2 p-3 text-sm">
              <div className="mb-1 text-xs font-semibold text-muted">מה אומרים בסרטון</div>
              <p>{t.claim}</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {t.videos.map((id) => {
                  const v = VIDEO_BY_ID[id];
                  return (
                    <a key={id} href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 max-w-full items-center gap-1 rounded-full border border-line bg-white px-3 py-1 text-xs text-muted hover:border-accent" dir="ltr">
                      <PlatformIcon p={v.platform} className="size-3.5 shrink-0" />
                      <span className="truncate">{v.creator}</span>
                    </a>
                  );
                })}
              </div>
            </div>

            <div className="text-sm">
              <div className="mb-1 text-xs font-semibold text-muted">מה באמת</div>
              <p className="leading-6">{t.why}</p>
            </div>

            <div className="text-sm">
              <div className="mb-1 text-xs font-semibold text-muted">איך לעשות נכון</div>
              <ul className="space-y-1 text-muted">
                {t.how.map((h) => (
                  <li key={h} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />{h}</li>
                ))}
              </ul>
            </div>

            {t.products && t.products.length > 0 && (
              <p className="flex flex-wrap items-center gap-1.5 text-xs text-muted">
                <ShoppingBag className="size-3.5 text-accent" /> {t.products.join(" · ")}
              </p>
            )}
            {t.warning && (
              <p className={cn("flex items-start gap-2 rounded-2xl p-3 text-xs", t.verdict === "harmful" ? "bg-danger/10 text-danger" : "bg-warn-bg text-warn")}>
                <AlertTriangle className="mt-0.5 size-3.5 shrink-0" /> {t.warning}
              </p>
            )}
            {t.source && <SourceLinks keys={[t.source, ...(t.more ?? [])]} />}

            {t.task && (
              <Button className="mt-auto" size="sm" variant={added[t.id] ? "green" : "secondary"} icon={added[t.id] ? <Check className="size-4" /> : <Plus className="size-4" />} disabled={added[t.id]} onClick={() => addToRoutine(t)}>
                {added[t.id] ? "נוסף לשגרה" : "הוספה לשגרה"}
              </Button>
            )}
          </Card>
        ))}
      </div>
      {!list.length && <p className="text-center text-sm text-muted">אין פריטים שמתאימים לסינון.</p>}

      <Card>
        <details>
        <summary className="flex min-h-9 cursor-pointer list-none items-center justify-between [&::-webkit-details-marker]:hidden">
          <h2 className="text-base font-semibold">הסרטונים שנבדקו ({VIDEOS.length})</h2>
          <span className="text-xs text-accent">הצגה</span>
        </summary>
        <ul className="divide-y divide-line">
          {VIDEOS.map((v) => (
            <li key={v.id} className="flex items-start gap-3 py-3">
              <PlatformIcon p={v.platform} className="mt-0.5 size-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <a href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-9 max-w-full items-center gap-1 font-semibold hover:text-accent" dir="ltr">
                  <span className="truncate">{v.title}</span>
                  <ExternalLink className="size-3.5 shrink-0" />
                </a>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-dim">
                  <span dir="ltr">{v.creator}</span>
                  <Badge tone={v.basis === "transcript" ? "green" : "default"}>{BASIS_LABEL[v.basis]}</Badge>
                </div>
                <p className="mt-0.5 text-sm text-muted">{v.covers}</p>
              </div>
            </li>
          ))}
        </ul>
        </details>
      </Card>
    </div>
  );
}
