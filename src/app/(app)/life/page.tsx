"use client";
import Link from "next/link";
import { LayoutGrid, Lightbulb, ArrowLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import { MODULES } from "@/data/modules";
import { dateKey } from "@/lib/utils";
import { Card, PageHeader, ProgressBar, SectionTitle } from "@/components/ui";
import { MODULE_ICON } from "@/components/life/ModuleKit";
import { focusActions, insights, moduleStatus } from "@/components/life/LifeWidgets";

export default function LifePage() {
  const s = useStore();
  const done = s.moduleDone[dateKey()] ?? [];
  const focus = focusActions(s);
  const notes = insights(s);
  return (
    <div className="space-y-6">
      <PageHeader title="השיפור האישי שלי" subtitle="כל 12 התחומים במקום אחד. כל תחום מחובר למאמן ולשאר התחומים." icon={<LayoutGrid className="size-5" />} />

      {(focus.length > 0 || notes.length > 0) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {focus.length > 0 && (
            <Card className="space-y-2 bg-gradient-to-br from-white to-accent-soft">
              <SectionTitle>להיום</SectionTitle>
              {focus.map((f) => (
                <Link key={f.text} href={f.href} className="flex min-h-12 items-center gap-2 rounded-2xl border border-white bg-white/80 px-3 text-sm font-medium shadow-sm">
                  <span className="flex-1">{f.text}</span><ArrowLeft className="size-4 text-accent" />
                </Link>
              ))}
            </Card>
          )}
          {notes.length > 0 && (
            <Card className="space-y-2">
              <SectionTitle><span className="flex items-center gap-2"><Lightbulb className="size-4 text-accent" /> קשרים בין התחומים</span></SectionTitle>
              <ul className="space-y-1.5 text-sm text-muted">{notes.map((n) => <li key={n}>• {n}</li>)}</ul>
            </Card>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((m) => {
          const Icon = MODULE_ICON[m.id];
          const n = m.actions.filter((a) => done.includes(`${m.id}:${a.id}`)).length;
          return (
            <Link key={m.id} href={m.href} className="group block">
              <Card interactive className="h-full space-y-3 p-4 transition group-hover:-translate-y-0.5">
                <div className="flex items-center gap-3">
                  <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#6cb6ff] via-accent to-[#1847b8] text-white shadow-[0_10px_22px_-12px_rgba(40,120,240,0.9),inset_0_1px_0_rgba(255,255,255,0.45)]"><Icon className="size-6" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold">{m.title}</div>
                    <div className="truncate text-xs text-muted">{moduleStatus(m.id, s)}</div>
                  </div>
                  <ArrowLeft className="size-4 text-dim" />
                </div>
                {m.actions.length > 0 && (
                  <div>
                    <div className="mb-1 flex justify-between text-[11px] text-dim"><span>פעולות היום</span><span>{n}/{m.actions.length}</span></div>
                    <ProgressBar value={(n / m.actions.length) * 100} className="h-1.5" />
                  </div>
                )}
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
