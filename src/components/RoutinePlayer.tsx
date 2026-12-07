"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, SkipBack, SkipForward, Volume2, VolumeX, Vibrate, X, CheckCircle2 } from "lucide-react";
import type { GuidedRoutine } from "@/data/routines";
import { routineSeconds } from "@/data/routines";
import { Button, Ring } from "@/components/ui";
import { cn } from "@/lib/utils";

/** Speak a short Hebrew cue with the browser's own speech engine (nothing is sent anywhere). */
export function say(text: string, on: boolean) {
  if (!on || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "he-IL";
    u.rate = 1;
    window.speechSynthesis.speak(u);
  } catch {}
}

export function buzz(pattern: number | number[], on: boolean) {
  if (!on || typeof navigator === "undefined") return;
  try {
    navigator.vibrate?.(pattern);
  } catch {}
}

type WakeLock = { release: () => Promise<void> };

/**
 * Step-by-step routine player: countdown per step, vibration on every change (phones that support it),
 * optional spoken cues, and the screen kept awake while it runs.
 */
export function RoutinePlayer({ routine, onDone, onClose }: { routine: GuidedRoutine; onDone: () => void; onClose: () => void }) {
  const [i, setI] = useState(0);
  const [left, setLeft] = useState(routine.steps[0].seconds);
  const [running, setRunning] = useState(false);
  const [voice, setVoice] = useState(true);
  const [haptics, setHaptics] = useState(true);
  const [finished, setFinished] = useState(false);
  const wake = useRef<WakeLock | null>(null);
  const step = routine.steps[i];

  const go = useCallback(
    (n: number) => {
      if (n >= routine.steps.length) {
        setRunning(false);
        setFinished(true);
        buzz([120, 60, 120, 60, 200], haptics);
        say("סיימת. כל הכבוד.", voice);
        onDone();
        return;
      }
      const k = Math.max(0, n);
      setI(k);
      setLeft(routine.steps[k].seconds);
      buzz([80, 40, 80], haptics);
      say(`${routine.steps[k].title}. ${routine.steps[k].cue}`, voice);
    },
    [routine, haptics, voice, onDone],
  );

  // One tick per second. The tick reads the latest state through a ref, so side effects (voice,
  // vibration, moving to the next step) run once per tick and never inside a state updater.
  const tick = useRef<() => void>(() => {});
  useEffect(() => {
    tick.current = () => {
      const l = left - 1;
      if (step.sides && l === Math.floor(step.seconds / 2)) {
        buzz(60, haptics);
        say("צד שני", voice);
      }
      if (l <= 0) {
        setLeft(0);
        go(i + 1);
      } else setLeft(l);
    };
  });
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => tick.current(), 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => {
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<WakeLock> } };
    if (running && nav.wakeLock) nav.wakeLock.request("screen").then((w) => (wake.current = w)).catch(() => {});
    return () => {
      wake.current?.release().catch(() => {});
      wake.current = null;
    };
  }, [running]);

  useEffect(() => () => {
    try {
      window.speechSynthesis?.cancel();
    } catch {}
  }, []);

  function toggle() {
    if (finished) return;
    if (!running && left === step.seconds && i === 0) say(`${step.title}. ${step.cue}`, voice);
    setRunning((r) => !r);
  }

  const total = routineSeconds(routine);
  const elapsed = routine.steps.slice(0, i).reduce((a, s) => a + s.seconds, 0) + (step.seconds - left);

  return (
    <div className="space-y-4" data-testid="routine-player">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs text-dim">שלב {Math.min(i + 1, routine.steps.length)} מתוך {routine.steps.length}</div>
          <h3 className="text-lg font-bold">{finished ? "סיימת!" : step.title}</h3>
        </div>
        <button type="button" aria-label="סגירה" onClick={onClose} className="grid size-10 shrink-0 place-items-center rounded-xl text-muted hover:bg-surface-2"><X className="size-5" /></button>
      </div>

      {finished ? (
        <div className="flex flex-col items-center gap-3 py-4 text-center">
          <CheckCircle2 className="size-14 text-green" />
          <p className="text-sm text-muted">{routine.honest}</p>
          <Button onClick={onClose}>סגירה</Button>
        </div>
      ) : (
        <>
          <div className="flex justify-center">
            <Ring value={((step.seconds - left) / step.seconds) * 100} size={150}>
              <div className="text-center">
                <div className="text-4xl font-bold tabular-nums" data-testid="countdown">{left}</div>
                <div className="text-xs text-dim">שניות</div>
              </div>
            </Ring>
          </div>
          <p className="min-h-12 rounded-2xl bg-surface-2 p-3 text-sm leading-6">{step.cue}{step.sides ? " (באמצע מחליפים צד)" : ""}</p>
          <div className="h-1.5 overflow-hidden rounded-full bg-surface-3"><div className="h-full bg-accent transition-all" style={{ width: `${(elapsed / total) * 100}%` }} /></div>
          <div className="flex items-center justify-center gap-2">
            <Button variant="secondary" size="sm" aria-label="שלב קודם" icon={<SkipForward className="size-4" />} onClick={() => go(i - 1)} disabled={i === 0} />
            <Button className="min-w-32" icon={running ? <Pause className="size-4" /> : <Play className="size-4" />} onClick={toggle}>{running ? "השהיה" : left < step.seconds || i > 0 ? "המשך" : "התחלה"}</Button>
            <Button variant="secondary" size="sm" aria-label="שלב הבא" icon={<SkipBack className="size-4" />} onClick={() => go(i + 1)} />
          </div>
          <div className="flex justify-center gap-2 text-xs">
            <button type="button" onClick={() => setVoice((v) => !v)} className={cn("inline-flex min-h-9 items-center gap-1 rounded-full border px-3", voice ? "border-accent text-accent" : "border-line text-dim")}>
              {voice ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />} הקראה
            </button>
            <button type="button" onClick={() => setHaptics((v) => !v)} className={cn("inline-flex min-h-9 items-center gap-1 rounded-full border px-3", haptics ? "border-accent text-accent" : "border-line text-dim")}>
              <Vibrate className="size-3.5" /> רטט
            </button>
          </div>
          {routine.caution && <p className="text-center text-[11px] text-warn">{routine.caution}</p>}
        </>
      )}
    </div>
  );
}
