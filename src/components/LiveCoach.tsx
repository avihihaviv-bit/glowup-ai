"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, RotateCcw, CheckCircle2 } from "lucide-react";
import { LIVE_MOVES, nextRep, type LiveMove } from "@/data/routines";
import { getBlendLandmarker } from "@/lib/face/landmarker";
import { Button, Chip, ProgressBar } from "@/components/ui";
import { buzz, say } from "./RoutinePlayer";

const HE_NUM = ["", "אחת", "שתיים", "שלוש", "ארבע", "חמש", "שש", "שבע", "שמונה", "תשע", "עשר", "אחת עשרה", "שתים עשרה"];

/**
 * Live camera coach: the face model runs in the browser and reads expression signals (mouth open,
 * brows up, smile, cheek puff) to count reps out loud. No video or photo leaves the device.
 */
export function LiveCoach({ onDone }: { onDone: (move: LiveMove) => void }) {
  const [move, setMove] = useState<LiveMove>(LIVE_MOVES[0]);
  const [on, setOn] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "running" | "noface" | "error" | "model" | "done">("idle");
  const [reps, setReps] = useState(0);
  const [level, setLevel] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const counter = useRef({ up: false, reps: 0 });

  useEffect(() => {
    if (!on) return;
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;
    const el = video.current;
    counter.current = { up: false, reps: 0 };
    (async () => {
      try {
        setStatus("loading");
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        // Cleanup may already have run (page left / stop pressed while the permission prompt was open).
        if (stopped || !el) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        const v = el;
        v.srcObject = stream;
        await v.play();
        let runner;
        try {
          runner = await getBlendLandmarker();
        } catch {
          if (!stopped) {
            setStatus("model");
            setOn(false);
          }
          return;
        }
        if (stopped) return;
        setStatus("running");
        say(move.cue, true);
        let last = -1;
        const tick = () => {
          if (stopped) return;
          const now = performance.now();
          if (v.readyState >= 2 && now - last > 60) {
            last = now;
            const res = runner.detectForVideo(v, now);
            const cats = res.faceBlendshapes?.[0]?.categories;
            if (!cats) setStatus("noface");
            else {
              setStatus("running");
              const score = move.shapes.reduce((a, n) => a + (cats.find((c) => c.categoryName === n)?.score ?? 0), 0) / move.shapes.length;
              setLevel(score);
              const next = nextRep(counter.current, score, move);
              if (next.reps !== counter.current.reps) {
                setReps(next.reps);
                buzz(40, true);
                say(HE_NUM[next.reps] ?? String(next.reps), true);
                if (next.reps >= move.reps) {
                  counter.current = next;
                  setStatus("done");
                  say("מעולה, סיימת", true);
                  onDone(move);
                  setOn(false);
                  return;
                }
              }
              counter.current = next;
            }
          }
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      } catch {
        if (stopped) return;
        setStatus("error");
        setOn(false);
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      if (el) el.srcObject = null;
      setStatus((st) => (st === "running" || st === "noface" || st === "loading" ? "idle" : st));
    };
  }, [on, move, onDone]);

  function start() {
    setReps(0);
    setLevel(0);
    setOn(true);
  }

  return (
    <div className="space-y-3" data-testid="live-coach">
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0 [&>*]:shrink-0">
        {LIVE_MOVES.map((m) => (
          <Chip key={m.id} active={m.id === move.id} onClick={() => { if (!on) { setMove(m); setReps(0); setStatus("idle"); } }}>{m.title}</Chip>
        ))}
      </div>
      <p className="text-sm text-muted">{move.cue} יעד: {move.reps} חזרות.</p>
      <div className="relative mx-auto aspect-[4/3] w-full max-w-sm overflow-hidden rounded-3xl bg-surface-3">
        <video ref={video} playsInline muted className="size-full -scale-x-100 object-cover" />
        {!on && status !== "done" && <div className="absolute inset-0 grid place-items-center text-dim"><Camera className="size-10" /></div>}
        {status === "done" && <div className="absolute inset-0 grid place-items-center bg-white/80"><CheckCircle2 className="size-14 text-green" /></div>}
        <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-black/55 p-2 text-white">
          <div className="flex items-center justify-between text-sm font-semibold"><span>{reps}/{move.reps}</span><span className="text-xs font-normal">{status === "loading" ? "טוען מודל…" : status === "noface" ? "לא רואים פנים" : status === "running" ? "בתנועה" : ""}</span></div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/25"><div className="h-full bg-white transition-all" style={{ width: `${Math.min(100, (level / move.up) * 100)}%` }} /></div>
        </div>
      </div>
      <ProgressBar value={(reps / move.reps) * 100} />
      {status === "model" && <p className="text-sm text-danger">מודל זיהוי הפנים לא נטען (בדקו חיבור לאינטרנט ונסו שוב). אפשר להשתמש בשגרות המודרכות למטה.</p>}
      {status === "error" && <p className="text-sm text-danger">אין גישה למצלמה. אפשר לאשר גישה בהגדרות הדפדפן, או להשתמש בשגרות המודרכות למטה.</p>}
      <div className="flex justify-center gap-2">
        {on ? (
          <Button variant="secondary" icon={<CameraOff className="size-4" />} onClick={() => setOn(false)}>עצירה</Button>
        ) : (
          <Button icon={status === "done" ? <RotateCcw className="size-4" /> : <Camera className="size-4" />} onClick={start}>{status === "done" ? "עוד סבב" : "הפעלת מצלמה"}</Button>
        )}
      </div>
      <p className="text-center text-[11px] text-dim">הזיהוי רץ על המכשיר בלבד. הווידאו לא נשמר ולא נשלח לשום מקום.</p>
    </div>
  );
}
