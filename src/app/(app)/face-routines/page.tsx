"use client";
import { useCallback, useState } from "react";
import { Activity, Clock, Play, Sparkles, Info, CheckCircle2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { ROUTINES, routineSeconds, suggestRoutine, type GuidedRoutine } from "@/data/routines";
import { dateKey, lastNDays } from "@/lib/utils";
import { Badge, Button, Card, Chip, Modal, PageHeader, SectionTitle } from "@/components/ui";
import { SourceLinks } from "@/components/SourceLinks";
import { RoutinePlayer } from "@/components/RoutinePlayer";
import { LiveCoach } from "@/components/LiveCoach";
import type { LiveMove } from "@/data/routines";
import { EMPTY } from "@/components/life/ModuleKit";

type Tag = GuidedRoutine["tags"][number];
const TAG_LABEL: Record<Tag, string> = { depuff: "נפיחות", jaw: "לסת", neck: "צוואר ויציבה", eyes: "עיניים", relax: "הרפיה" };
const mins = (r: GuidedRoutine) => Math.round(routineSeconds(r) / 60);

export default function FaceRoutinesPage() {
  const today = dateKey();
  const done = useStore((s) => s.moduleDone[today] ?? EMPTY);
  const moduleDone = useStore((s) => s.moduleDone);
  const check = useStore((s) => s.faceChecks.find((c) => c.date === today));
  const [tag, setTag] = useState<Tag | "all">("all");
  const [playing, setPlaying] = useState<GuidedRoutine | null>(null);
  const suggestion = suggestRoutine(check, new Date().getHours());
  const week = lastNDays(7).reduce((a, d) => a + (moduleDone[d] ?? []).filter((k) => k.startsWith("face:")).length, 0);

  const finish = useCallback((id: string) => {
    const s = useStore.getState();
    s.markModuleDone(`face:${id}`);
    const c = s.faceChecks.find((x) => x.date === dateKey());
    if (c && !c.routineDone) s.patch((st) => ({ faceChecks: st.faceChecks.map((x) => (x.id === c.id ? { ...x, routineDone: id } : x)) }));
  }, []);
  const liveDone = useCallback((m: LiveMove) => useStore.getState().markModuleDone(`face:live-${m.id}`), []);

  const list = ROUTINES.filter((r) => tag === "all" || r.tags.includes(tag));

  return (
    <div className="space-y-6">
      <PageHeader title="שגרות פנים, לסת וצוואר" subtitle="שגרות מודרכות עם טיימר, רטט והקראה, ומאמן מצלמה שסופר חזרות. בכנות: הרפיה והפחתת נפיחות זמנית, לא ״פיסול״." icon={<Activity className="size-5" />} />

      <Card className="space-y-3 bg-gradient-to-br from-white to-accent-soft">
        <SectionTitle><span className="flex items-center gap-2"><Sparkles className="size-4 text-accent" /> מומלץ עכשיו</span></SectionTitle>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-lg font-bold">{suggestion.title}</div>
            <div className="text-sm text-muted">{suggestion.goal} · {mins(suggestion)} דק׳{check ? " · לפי בדיקת הבוקר" : ""}</div>
          </div>
          <Button icon={<Play className="size-4" />} onClick={() => setPlaying(suggestion)}>התחלה</Button>
        </div>
        <p className="text-xs text-dim">השבוע: {week} שגרות ותרגולים{done.some((k) => k.startsWith("face:")) ? " · היום כבר תרגלת ✓" : ""}</p>
      </Card>

      <Card className="space-y-3">
        <SectionTitle>מאמן מצלמה</SectionTitle>
        <LiveCoach onDone={liveDone} />
      </Card>

      <div className="space-y-3">
        <SectionTitle>כל השגרות</SectionTitle>
        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
          <Chip active={tag === "all"} onClick={() => setTag("all")}>הכל</Chip>
          {(Object.keys(TAG_LABEL) as Tag[]).map((t) => <Chip key={t} active={tag === t} onClick={() => setTag(t)}>{TAG_LABEL[t]}</Chip>)}
        </div>
        <div className="grid gap-3 md:grid-cols-2">
          {list.map((r) => (
            <Card key={r.id} className="flex flex-col gap-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold">{r.title}</h3>
                  <p className="text-sm text-muted">{r.goal}</p>
                </div>
                {done.includes(`face:${r.id}`) && <CheckCircle2 className="size-5 shrink-0 text-green" aria-label="בוצע היום" />}
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Badge><Clock className="me-1 inline size-3" />{mins(r)} דק׳</Badge>
                <Badge>{r.steps.length} שלבים</Badge>
                {r.tags.map((t) => <Badge key={t} tone="accent">{TAG_LABEL[t]}</Badge>)}
              </div>
              <ol className="list-decimal space-y-0.5 ps-5 text-xs text-muted">{r.steps.map((s) => <li key={s.title}>{s.title} · {s.seconds} שנ׳</li>)}</ol>
              <p className="flex items-start gap-1.5 text-xs text-dim"><Info className="mt-0.5 size-3.5 shrink-0" />{r.honest}</p>
              <SourceLinks keys={r.sources} />
              <Button className="mt-auto" size="sm" variant="secondary" icon={<Play className="size-4" />} onClick={() => setPlaying(r)}>התחלת שגרה</Button>
            </Card>
          ))}
        </div>
      </div>

      <Modal open={Boolean(playing)} onClose={() => setPlaying(null)} title={playing?.title ?? ""}>
        {playing && <RoutinePlayer key={playing.id} routine={playing} onDone={() => finish(playing.id)} onClose={() => setPlaying(null)} />}
      </Modal>
    </div>
  );
}
