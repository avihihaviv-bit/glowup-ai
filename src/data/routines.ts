import type { SourceKey } from "./sources";

/**
 * Guided face, jaw, neck and eye routines for the routine player.
 * Honest framing: these relax muscles and reduce puffiness for a while. They do not change bone structure
 * or "sculpt" the face. Jaw content follows NHS trust TMD leaflets (gentle, never through sharp pain).
 */
export interface RoutineStep {
  title: string;
  seconds: number;
  cue: string;
  /** switch sides halfway */
  sides?: boolean;
}

export interface GuidedRoutine {
  id: string;
  title: string;
  goal: string;
  when: "morning" | "evening" | "any";
  tags: ("depuff" | "jaw" | "neck" | "eyes" | "relax")[];
  steps: RoutineStep[];
  honest: string;
  caution?: string;
  sources: SourceKey[];
}

export const routineSeconds = (r: GuidedRoutine) => r.steps.reduce((a, s) => a + s.seconds, 0);

export const ROUTINES: GuidedRoutine[] = [
  {
    id: "depuff-am",
    title: "איפוס בוקר נגד נפיחות",
    goal: "להוריד נפיחות בוקר בפנים ומתחת לעיניים",
    when: "morning",
    tags: ["depuff", "eyes"],
    steps: [
      { title: "קומפרס קריר מתחת לעיניים", seconds: 40, cue: "מטלית נקייה ספוגה במים קרירים, לחץ עדין מאוד, עיניים עצומות." },
      { title: "החלקה מהמרכז לאוזניים", seconds: 30, cue: "עם קרם או שמן, אצבעות שטוחות, מקו האף החוצה אל האוזניים. לחץ קל כמו ליטוף." },
      { title: "צדי הצוואר כלפי מטה", seconds: 30, cue: "מתחת לאוזן לכיוון עצם הבריח, תנועה איטית ועדינה, צד אחרי צד." },
      { title: "נשימות וכוס מים", seconds: 20, cue: "שלוש נשימות איטיות דרך האף, ואז כוס מים." },
    ],
    honest: "קירור ועיסוי עדין מפחיתים נפיחות לשעה-שעתיים. שינה מספקת ושתייה רגילה הם מה שמשפיע לאורך זמן.",
    caution: "לא לשים קרח ישירות על העור. לא ללחוץ על העין עצמה.",
    sources: ["mayoBags", "nhsWater"],
  },
  {
    id: "evening-release",
    title: "שחרור לסת לערב",
    goal: "להרפות לחיצת שיניים ומתח בלסת אחרי יום ארוך",
    when: "evening",
    tags: ["jaw", "relax"],
    steps: [
      { title: "חום עדין על הלסת", seconds: 60, cue: "מגבת חמימה ולחה על צדי הפנים. חמים ונעים, לא חם." },
      { title: "עיסוי שריר הלעיסה", seconds: 60, cue: "השריר בזווית הלסת (מרגישים אותו כשנושכים). עיגולים עדינים עם קצות האצבעות." },
      { title: "עיסוי הרקות", seconds: 45, cue: "עיגולים איטיים ברקות, לחץ נעים." },
      { title: "מנוחת לסת", seconds: 45, cue: "שפתיים סגורות, שיניים לא נוגעות, לשון נחה קלות על החך מאחורי השיניים העליונות." },
      { title: "נשימה איטית", seconds: 30, cue: "שאיפה ל-4, נשיפה ל-6. לשחרר את הכתפיים." },
    ],
    honest: "זו שגרת הרפיה. היא לא משנה את צורת הלסת, אבל יכולה להקל על מתח ולחיצת שיניים.",
    caution: "כאב חד, נעילת לסת או קושי לפתוח את הפה: לעצור ולפנות לרופא/ת שיניים.",
    sources: ["leedsTMD", "liverpoolTMJ"],
  },
  {
    id: "jaw-neck",
    title: "לסת וצוואר אחרי מסכים",
    goal: "להשתחרר מישיבה ממושכת מול מחשב או טלפון",
    when: "any",
    tags: ["jaw", "neck"],
    steps: [
      { title: "Chin tucks", seconds: 40, cue: "להחזיר את הסנטר אחורה בקו ישר, כאילו עושים ״סנטר כפול״. 2 שניות החזקה, לשחרר. לחזור." },
      { title: "מתיחת צד הצוואר", seconds: 60, cue: "אוזן לכיוון הכתף, בלי להרים את הכתף. נשימה רגועה.", sides: true },
      { title: "גלגולי כתפיים", seconds: 30, cue: "גלגולים גדולים ואיטיים אחורה." },
      { title: "עיסוי שריר הלעיסה", seconds: 45, cue: "עיגולים עדינים בזווית הלסת." },
      { title: "מנוחת לסת", seconds: 30, cue: "שיניים לא נוגעות, לשון נחה על החך, שפתיים סגורות." },
    ],
    honest: "מפחית מתח ותחושת נוקשות. יציבה טובה נבנית מהפסקות תנועה קבועות ואימוני כוח.",
    caution: "סחרחורת, נימול ביד או כאב שמקרין: לעצור.",
    sources: ["nhsPosture", "leedsTMD"],
  },
  {
    id: "eye-rest",
    title: "מנוחה לעיניים",
    goal: "להפחית עייפות עיניים ונפיחות קלה",
    when: "any",
    tags: ["eyes", "depuff"],
    steps: [
      { title: "להסתכל רחוק", seconds: 30, cue: "להסתכל על נקודה רחוקה (6 מטר ומעלה), למצמץ בנחת." },
      { title: "כפות ידיים על העיניים", seconds: 60, cue: "לשפשף כפות ידיים, להניח בעדינות מעל עיניים עצומות, בלי ללחוץ." },
      { title: "קומפרס קריר", seconds: 60, cue: "מטלית קרירה על עיניים עצומות." },
      { title: "מצמוץ איטי", seconds: 30, cue: "לעצום עד הסוף ולפתוח לאט, שוב ושוב." },
    ],
    honest: "מקל על עייפות ומפחית נפיחות לזמן קצר. עיגולים כהים נובעים גם ממבנה ועור, לא רק מהרגלים.",
    sources: ["mayoBags", "mayoBagsCauses"],
  },
  {
    id: "neck-posture",
    title: "צוואר ויציבה",
    goal: "לשפר את תחושת היציבה ואת קו הצוואר בתמונות",
    when: "any",
    tags: ["neck"],
    steps: [
      { title: "Chin tucks", seconds: 45, cue: "סנטר אחורה בקו ישר, 2 שניות, לשחרר." },
      { title: "Wall angels", seconds: 60, cue: "גב וראש צמודים לקיר, ידיים בצורת W ועולות ל-Y לאט." },
      { title: "מתיחת חזה בפתח דלת", seconds: 60, cue: "אמות על המשקוף, צעד קטן קדימה עד מתיחה נעימה בחזה." },
      { title: "מתיחת הטרפז העליון", seconds: 60, cue: "יד אחת מאחורי הגב, ראש מוטה הצידה ומעט קדימה.", sides: true },
      { title: "בדיקת עמידה", seconds: 30, cue: "אוזניים מעל הכתפיים, כתפיים למטה ואחורה, נשימה רגועה." },
    ],
    honest: "יציבה זקופה משנה מיד איך הצוואר והלסת נראים בתמונה. לאורך זמן עוזרים אימוני גב וכתפיים.",
    sources: ["nhsPosture", "nhsStrength"],
  },
  {
    id: "face-relax",
    title: "הרפיית פנים (״face yoga״ בגרסה הכנה)",
    goal: "להרפות מתח במצח, בלחיים ובלסת",
    when: "any",
    tags: ["relax", "jaw"],
    steps: [
      { title: "הרמת גבות ושחרור", seconds: 30, cue: "להרים גבות, 3 שניות, לשחרר לגמרי. לחזור." },
      { title: "ניפוח לחיים", seconds: 30, cue: "לנפח לחיים, להעביר אוויר מצד לצד, לשחרר." },
      { title: "חיוך ושחרור", seconds: 30, cue: "חיוך רחב 3 שניות, ואז פנים רפויות לגמרי." },
      { title: "פתיחה וסגירה איטית של הלסת", seconds: 45, cue: "לפתוח את הפה לאט עד חצי הדרך, בקו ישר, ולסגור. בלי לפהק לרוחב." },
      { title: "פנים רפויות", seconds: 30, cue: "מצח חלק, לחיים רפויות, שיניים לא נוגעות." },
    ],
    honest: "תרגילי פנים לא מפסלים את הפנים ולא משנים עצמות. הם טובים להרפיה ולמודעות למתח.",
    caution: "כאב בלסת או נקישות: לדלג על פתיחת הלסת.",
    sources: ["leedsTMD"],
  },
];

/** Moves the live camera coach can count, using the face model's expression signals (on-device). */
export interface LiveMove {
  id: string;
  title: string;
  cue: string;
  reps: number;
  /** MediaPipe blendshape names; the score is their average */
  shapes: string[];
  up: number;
  down: number;
}

export const LIVE_MOVES: LiveMove[] = [
  { id: "jaw", title: "פתיחה וסגירה איטית של הלסת", cue: "לפתוח לאט עד חצי הדרך ולסגור. בלי לפהק לרוחב.", reps: 8, shapes: ["jawOpen"], up: 0.35, down: 0.12 },
  { id: "brow", title: "הרמת גבות ושחרור", cue: "להרים גבות ולשחרר לגמרי.", reps: 10, shapes: ["browInnerUp"], up: 0.5, down: 0.2 },
  { id: "smile", title: "חיוך ושחרור", cue: "חיוך רחב, ואז פנים רפויות.", reps: 10, shapes: ["mouthSmileLeft", "mouthSmileRight"], up: 0.55, down: 0.2 },
  { id: "cheek", title: "ניפוח לחיים", cue: "לנפח לחיים ולשחרר.", reps: 8, shapes: ["cheekPuff"], up: 0.35, down: 0.12 },
];

/** Which routine fits right now: today's morning check first, then the time of day. */
export function suggestRoutine(check: { face: number; underEye: number; ai?: { puffiness: number } } | undefined, hour: number): GuidedRoutine {
  const by = (id: string) => ROUTINES.find((r) => r.id === id)!;
  if (check) {
    const puffy = Math.max(check.face, check.underEye) >= 2 || (check.ai?.puffiness ?? 0) >= 5;
    if (puffy) return check.underEye > check.face ? by("eye-rest") : by("depuff-am");
  }
  if (hour < 11) return by("depuff-am");
  if (hour >= 19) return by("evening-release");
  return by("jaw-neck");
}


/** Hysteresis rep counter: a rep counts when the signal goes above `up` and then back below `down`. */
export function nextRep(state: { up: boolean; reps: number }, score: number, move: Pick<LiveMove, "up" | "down">) {
  if (!state.up && score >= move.up) return { up: true, reps: state.reps };
  if (state.up && score <= move.down) return { up: false, reps: state.reps + 1 };
  return state;
}
