/**
 * GLOWUP AI tip library: daily tips (incl. the user's own notes in tips/doc.ts) + outing tips.
 * Health or science claims cite a source from the verified registry (src/data/sources.ts).
 * Grooming and style tips are labeled as such and carry no source.
 */
import type { Evidence, Tip } from "./tips/mk";
import { FACE, SKIN, PUFF, HAIR, STYLING } from "./tips/daily1";
import { ORAL, BODY, FRAG, SLEEP, FOOD, POSTURE, STYLE, DETAILS } from "./tips/daily2";
import { OUTING } from "./tips/outing";
import { HYDRATION, FITNESS, STRESS, VITAMINS, CONFIDENCE, HABITS } from "./tips/life";
import { HORMONES, MORNING, VSHAPE, MUSCLE, ATHLETIC, GLOW, DEBLOAT } from "./tips/doc";

export type { Evidence, Tip };

export const DAILY_TIPS: Tip[] = [...FACE, ...SKIN, ...PUFF, ...HAIR, ...STYLING, ...ORAL, ...BODY, ...FRAG, ...SLEEP, ...FOOD, ...POSTURE, ...STYLE, ...DETAILS, ...HYDRATION, ...FITNESS, ...STRESS, ...VITAMINS, ...CONFIDENCE, ...HABITS, ...MORNING, ...GLOW, ...MUSCLE, ...VSHAPE, ...ATHLETIC, ...HORMONES, ...DEBLOAT];
export const OUTING_TIPS: Tip[] = OUTING;
export const TIPS: Tip[] = [...DAILY_TIPS, ...OUTING_TIPS];

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  evidence: "מבוסס ראיות",
  limited: "ראיות מוגבלות",
  temporary: "אפקט קוסמטי זמני",
  grooming: "עצת טיפוח כללית",
  preference: "העדפה אישית / סטייל",
};

export const TIP_CATEGORY: Record<string, string> = {
  face: "טיפוח פנים",
  skin: "עור ואקנה",
  puffiness: "נפיחות ואזור העיניים",
  hairCare: "טיפוח שיער",
  hairStyling: "עיצוב שיער",
  oral: "פה ונשימה",
  body: "היגיינת גוף",
  fragrance: "בשמים",
  sleep: "שינה והתאוששות",
  nutrition: "תזונה ושתייה",
  posture: "יציבה ותנועה",
  style: "לבוש וסטייל",
  grooming: "פרטים קטנים",
  hydration: "שתייה",
  fitness: "כושר ואימונים",
  stress: "סטרס ורוגע",
  vitamins: "ויטמינים ותוספים",
  confidence: "ביטחון ותקשורת",
  habits: "הרגלים ומשמעת",
  morning: "שגרת בוקר",
  glowBasics: "Glow Up בסיסי",
  muscle: "עלייה במסת שריר",
  vshape: "מבנה V: גב וכתפיים",
  athletic: "גוף אתלטי",
  hormones: "טסטוסטרון בריא",
  debloat: "בטן ונפיחות (Debloat)",
  oFragrance: "יציאה: ריח",
  oOral: "יציאה: פה ונשימה",
  oSkin: "יציאה: פנים ועור",
  oHair: "יציאה: שיער",
  oOutfit: "יציאה: לבוש",
  oHygiene: "יציאה: מקלחת והיגיינה",
  oFinal: "יציאה: בדיקה אחרונה",
  oBag: "יציאה: תיק וציוד",
};

/** Same daily tip for the whole day, rotating; skips hidden tips. */
export function tipOfTheDay(key: string, hidden: string[] = [], preferCats: string[] = []): Tip {
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const pool = DAILY_TIPS.filter((t) => !hidden.includes(t.id));
  const preferred = pool.filter((t) => preferCats.includes(t.category));
  const list = preferred.length && h % 3 !== 0 ? preferred : pool;
  return list[h % list.length] ?? DAILY_TIPS[0];
}
