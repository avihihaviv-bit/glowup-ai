"use client";
import { useState } from "react";
import Link from "next/link";
import { Palette, Check, Info, RotateCcw } from "lucide-react";
import { useStore } from "@/lib/store";
import type { ColorProfile } from "@/lib/life";
import { CONTRAST_LABEL, CONTRAST_Q, CONTRAST_TIP, PALETTES, UNDERTONE_LABEL, UNDERTONE_Q, scoreUndertone, type Swatch } from "@/data/colors";
import { cn, dateKey } from "@/lib/utils";
import { Badge, Button, Card, PageHeader, SectionTitle } from "@/components/ui";

function Swatches({ items, label }: { items: Swatch[]; label: string }) {
  return (
    <div className="space-y-1.5">
      <div className="text-sm font-semibold">{label}</div>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
        {items.map((s) => (
          <div key={s.hex} className="space-y-1 text-center">
            <div className="aspect-square w-full rounded-xl border border-line" style={{ background: s.hex }} aria-hidden />
            <div className="truncate text-[11px] text-muted">{s.name}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Q({ id, q, options, value, onPick }: { id: string; q: string; options: readonly { value: string; label: string }[]; value?: string; onPick: (id: string, v: string) => void }) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="text-sm font-semibold">{q}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onPick(id, o.value)} className={cn("min-h-10 rounded-full border px-3 text-start text-sm", value === o.value ? "border-accent bg-accent-soft text-accent" : "border-line text-muted")}>
            {value === o.value && <Check className="me-1 inline size-3.5" />}{o.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export default function ColorsPage() {
  const profile = useStore((s) => s.colorProfile);
  const [answers, setAnswers] = useState<Record<string, string>>(profile?.answers ?? {});
  const [retake, setRetake] = useState(false);
  const showQuiz = !profile || retake;
  const complete = UNDERTONE_Q.every((q) => answers[q.id]) && Boolean(answers.contrast);

  const pick = (id: string, v: string) => setAnswers((a) => ({ ...a, [id]: v }));
  function save() {
    const p: ColorProfile = { date: dateKey(), undertone: scoreUndertone(answers), contrast: answers.contrast as ColorProfile["contrast"], answers, source: "quiz" };
    useStore.getState().patch(() => ({ colorProfile: p }));
    setRetake(false);
  }

  const pal = profile ? PALETTES[profile.undertone] : null;

  return (
    <div className="space-y-6">
      <PageHeader title="ניתוח צבעים אישי" subtitle="שאלון קצר לגוון העור (Undertone) ולניגודיות, ופלטה של צבעים שמחמיאים לך ליד הפנים." icon={<Palette className="size-5" />} />

      {showQuiz ? (
        <Card className="space-y-4" data-testid="color-quiz">
          <SectionTitle>5 שאלות</SectionTitle>
          <p className="text-xs text-dim">כדאי לענות באור יום טבעי, בלי איפור ובלי פילטר.</p>
          {UNDERTONE_Q.map((q) => <Q key={q.id} {...q} value={answers[q.id]} onPick={pick} />)}
          <Q {...CONTRAST_Q} value={answers.contrast} onPick={pick} />
          <Button className="w-full" disabled={!complete} onClick={save}>{complete ? "הצגת הפלטה שלי" : "עונים על כל השאלות"}</Button>
        </Card>
      ) : profile && pal ? (
        <>
          <Card className="space-y-3 bg-gradient-to-br from-white to-accent-soft" data-testid="color-result">
            <SectionTitle action={<Button size="sm" variant="secondary" icon={<RotateCcw className="size-4" />} onClick={() => setRetake(true)}>שאלון מחדש</Button>}>התוצאה שלך</SectionTitle>
            <div className="flex flex-wrap gap-2">
              <Badge tone="accent">גוון {UNDERTONE_LABEL[profile.undertone]}</Badge>
              <Badge>ניגודיות {CONTRAST_LABEL[profile.contrast]}</Badge>
              <Badge>מתכות: {pal.metals}</Badge>
            </div>
            <p className="text-sm">{pal.tip}</p>
            <p className="text-sm text-muted">{CONTRAST_TIP[profile.contrast]}</p>
          </Card>
          <Card className="space-y-4">
            <Swatches items={pal.best} label="צבעים שמחמיאים ליד הפנים" />
            <Swatches items={pal.neutrals} label="בסיס (מכנסיים, מעילים, נעליים)" />
            <Swatches items={pal.careful} label="בזהירות ליד הפנים" />
            <p className="text-xs text-dim">״בזהירות״ לא אומר ״אסור״: אפשר ללבוש אותם רחוק מהפנים, או עם צעיף/צווארון בצבע מהפלטה.</p>
          </Card>
          <Card className="flex flex-wrap gap-2">
            <Link href="/fashion" className="inline-flex min-h-10 items-center rounded-xl border border-line px-4 text-sm font-semibold">לאופנה ולארון</Link>
            <Link href="/style" className="inline-flex min-h-10 items-center rounded-xl border border-line px-4 text-sm font-semibold">לסטייל</Link>
            <Link href="/hair" className="inline-flex min-h-10 items-center rounded-xl border border-line px-4 text-sm font-semibold">לצבע שיער</Link>
          </Card>
        </>
      ) : null}

      <p className="flex items-start gap-1.5 text-xs text-dim"><Info className="mt-0.5 size-3.5 shrink-0" />ניתוח צבעים הוא כלי סטיילינג ולא מדע מדויק: התוצאה תלויה בתאורה ובטעם אישי. אם צבע גורם לך להרגיש טוב, הוא מתאים לך. לא קשור לבריאות העור.</p>
    </div>
  );
}
