"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { timeToMinutes, type Reminder } from "@/lib/life";
import { dateKey } from "@/lib/utils";

/** Fires reminders that are due today (within the last 30 minutes) while the app is open. */
export function dueReminders(reminders: Reminder[], fired: string[], now = new Date()): Reminder[] {
  const mins = now.getHours() * 60 + now.getMinutes();
  return reminders.filter((r) => r.enabled && r.days.includes(now.getDay()) && !fired.includes(r.id) && mins >= timeToMinutes(r.time) && mins - timeToMinutes(r.time) <= 30);
}

export function ReminderEngine() {
  const [toast, setToast] = useState<Reminder | null>(null);
  useEffect(() => {
    const tick = () => {
      const s = useStore.getState();
      const today = dateKey();
      const due = dueReminders(s.reminders, s.remindersFired[today] ?? []);
      if (!due.length) return;
      s.patch((st) => ({ remindersFired: { [today]: [...(st.remindersFired[today] ?? []), ...due.map((r) => r.id)] } }));
      setToast(due[0]);
      if (typeof Notification !== "undefined" && Notification.permission === "granted" && document.visibilityState !== "visible") {
        for (const r of due) {
          try {
            new Notification("GLOWUP", { body: r.title, icon: "/icons/icon-192.png", tag: r.id });
          } catch {}
        }
      }
    };
    tick();
    const t = setInterval(tick, 30_000);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", tick);
    };
  }, []);
  if (!toast) return null;
  return (
    <div className="fixed inset-x-3 top-[calc(env(safe-area-inset-top)+72px)] z-50 mx-auto flex max-w-md items-center gap-2 rounded-2xl border border-accent/30 bg-white p-2.5 ps-4 text-sm shadow-lift" role="alert">
      <Bell className="size-4 shrink-0 text-accent" />
      <Link href={toast.href} onClick={() => setToast(null)} className="min-h-9 flex-1 content-center font-medium">{toast.title}</Link>
      <button onClick={() => setToast(null)} className="grid size-9 place-items-center rounded-xl text-dim" aria-label="סגירה"><X className="size-4" /></button>
    </div>
  );
}
