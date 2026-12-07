import type { FaceCheck, Meal } from "./life";

/** Combined 0-10 puffiness for one check: the AI estimate when there is a usable one, otherwise self-rating scaled. */
export function puffScore(c: FaceCheck): number {
  if (c.ai?.photoUsable && c.ai.source === "ai") return Math.round(c.ai.puffiness * 10) / 10;
  return Math.round(((c.face + c.underEye) / 8) * 100) / 10;
}

/** Self-rated puffiness on a 0-10 scale. Used for trends and patterns so every morning is on the same scale. */
export function selfScore(c: FaceCheck): number {
  return Math.round(((c.face + c.underEye) / 8) * 100) / 10;
}

export type FacePattern = { key: string; label: string; withAvg: number; withoutAvg: number; nWith: number; nWithout: number };

/**
 * Compare mornings with a factor against mornings without it. Needs at least 3 of each.
 * This is a pattern in the user's own log, never a cause.
 */
export function facePatterns(checks: FaceCheck[]): FacePattern[] {
  const tests: { key: string; label: string; has: (c: FaceCheck) => boolean | null }[] = [
    { key: "sleep", label: "פחות מ-7 שעות שינה", has: (c) => (typeof c.factors.sleepH === "number" ? c.factors.sleepH < 7 : null) },
    { key: "salty", label: "ארוחה מלוחה יום קודם", has: (c) => c.factors.salty },
    { key: "alcohol", label: "אלכוהול בערב", has: (c) => c.factors.alcohol },
    { key: "lateMeal", label: "ארוחה מאוחרת", has: (c) => c.factors.lateMeal },
  ];
  const avg = (xs: number[]) => Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10;
  const out: FacePattern[] = [];
  for (const t of tests) {
    const w: number[] = [];
    const wo: number[] = [];
    for (const c of checks) {
      const h = t.has(c);
      if (h === null) continue;
      (h ? w : wo).push(selfScore(c)); // never mix in AI estimates: photos exist only on some mornings
    }
    if (w.length >= 3 && wo.length >= 3) out.push({ key: t.key, label: t.label, withAvg: avg(w), withoutAvg: avg(wo), nWith: w.length, nWithout: wo.length });
  }
  return out.sort((a, b) => b.withAvg - b.withoutAvg - (a.withAvg - a.withoutAvg));
}

/** Was any meal yesterday (or after 20:00 the evening before) marked salty / late? */
export function yesterdayMealFactors(meals: Meal[], yesterday: string): { salty: boolean; lateMeal: boolean } {
  const y = meals.filter((m) => m.date === yesterday);
  return { salty: y.some((m) => m.salty), lateMeal: y.some((m) => (m.time ?? "") >= "21:00") };
}
