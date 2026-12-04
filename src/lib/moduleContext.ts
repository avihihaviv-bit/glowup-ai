"use client";
/**
 * Cross-module personalization.
 *  - lifeSummary(): compact numbers from every module (dashboard + AI context).
 *  - moduleContext(id): what the AI should know for one module, including signals from the others
 *    (e.g. sleep affects the evening routine, training affects recovery, events affect outfits).
 *  - rulesAdvice(id): labeled rules-based recommendations when AI is not available.
 * Only summaries are sent to the AI: no photos, no journal text.
 */
import { useStore } from "./store";
import { addDays, dateKey, lastNDays, parseKey } from "./utils";
import type { ModuleAdviceRecord, ModuleId } from "./life";
import { weekKey } from "./life";

type S = ReturnType<typeof useStore.getState>;

export function ageOf(s: S): number | null {
  const dob = s.profile?.dob;
  if (!dob) return s.profile?.age ?? null;
  const d = parseKey(dob);
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  if (now < new Date(now.getFullYear(), d.getMonth(), d.getDate())) a--;
  return a;
}

const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : null);

export function lifeSummary(s: S = useStore.getState()) {
  const today = dateKey();
  const week = lastNDays(7);
  const sleepWeek = week.map((d) => s.sleepLog[d]?.hours ?? s.checkins[d]?.sleepHours).filter((x): x is number => typeof x === "number");
  const waterToday = (s.water[today] ?? []).reduce((a, b) => a + b, 0);
  const waterWeek = week.map((d) => (s.water[d] ?? []).reduce((a, b) => a + b, 0)).filter((x) => x > 0);
  const workoutsWeek = s.workouts.filter((w) => week.includes(w.date));
  const moodWeek = week.map((d) => s.moods[d]).filter(Boolean);
  const habitsToday = s.habits.filter((h) => !h.archived && h.days.includes(parseKey(today).getDay()));
  const habitsDone = (s.habitLog[today] ?? []).filter((id) => habitsToday.some((h) => h.id === id)).length;
  const mealsToday = s.meals.filter((m) => m.date === today);
  const proteinToday = mealsToday.reduce((a, m) => a + m.items.reduce((b, i) => b + (i.protein ?? 0), 0), 0);
  const postureWeek = week.map((d) => s.postureLog[d]).filter(Boolean);
  const faceToday = s.faceChecks.find((c) => c.date === today);
  const faceWeek = s.faceChecks.filter((c) => week.includes(c.date));
  const upcoming = s.outings.filter((o) => o.start.slice(0, 10) >= today).sort((a, b) => a.start.localeCompare(b.start))[0];
  return {
    today,
    sleep: { lastNight: s.sleepLog[today]?.hours ?? null, avg7: avg(sleepWeek), nights: sleepWeek.length, goalBed: s.sleepGoal.bed, goalWake: s.sleepGoal.wake },
    water: { todayMl: waterToday, avg7Ml: avg(waterWeek) },
    nutrition: { mealsToday: mealsToday.length, proteinToday: Math.round(proteinToday), diet: s.foodPrefs.diet, goal: s.foodPrefs.goal },
    fitness: { workouts7: workoutsWeek.length, minutes7: workoutsWeek.reduce((a, w) => a + w.durationMin, 0), lastWorkout: s.workouts[0]?.date ?? null },
    posture: { sessions7: postureWeek.length, avgStiffness: avg(postureWeek.map((p) => p.stiffness)) },
    stress: { avgMood7: avg(moodWeek.map((m) => m.mood)), avgStress7: avg(moodWeek.map((m) => m.stress)), today: s.moods[today] ?? null },
    habits: { active: s.habits.filter((h) => !h.archived).length, today: habitsToday.length, doneToday: habitsDone },
    style: { wardrobe: s.wardrobe.length, outfits: s.outfits.length },
    confidence: { challengesDone: Object.keys(s.confidenceDone).length, practice7: s.practice.filter((p) => week.includes(p.date)).length },
    products: { saved: s.catalog.length, owned: s.catalog.filter((p) => p.owned).length + s.products.length, wishlist: s.catalog.filter((p) => p.wishlist).length },
    face: {
      checkedToday: Boolean(faceToday),
      today: faceToday ? { face: faceToday.face, underEye: faceToday.underEye, aiPuffiness: faceToday.ai?.photoUsable ? faceToday.ai.puffiness : null, routineDone: Boolean(faceToday.routineDone) } : null,
      checks7: faceWeek.length,
      routines7: week.reduce((a, d) => a + (s.moduleDone[d] ?? []).filter((k) => k.startsWith("face:")).length, 0),
    },
    colors: s.colorProfile ? { undertone: s.colorProfile.undertone, contrast: s.colorProfile.contrast } : null,
    upcomingEvent: upcoming ? { title: upcoming.title, type: upcoming.type, date: upcoming.start.slice(0, 10) } : null,
  };
}

/** Text the AI receives for one module (no photos, no free-text journals). */
export function moduleContext(id: ModuleId, s: S = useStore.getState()): string {
  const L = lifeSummary(s);
  const age = ageOf(s);
  const base = [`גיל: ${age ?? "לא ידוע"}`, `מגדר (דיווח עצמי): ${s.profile?.gender || "לא צוין"}`];
  const lastHair = s.analyses.find((a) => a.type === "hair" && a.source === "ai");
  const lastSkin = s.analyses.find((a) => a.type === "skin");
  const specific: Record<ModuleId, string[]> = {
    sleep: [
      `ממוצע שינה 7 ימים: ${L.sleep.avg7 ?? "אין נתונים"} שעות (${L.sleep.nights} לילות מתועדים)`,
      `יעד: שינה ${L.sleep.goalBed}, קימה ${L.sleep.goalWake}`,
      `אימונים השבוע: ${L.fitness.workouts7}, סטרס ממוצע: ${L.stress.avgStress7 ?? "—"}/5`,
      `שגרות ערב שמורות: ${s.eveningRoutines.map((r) => `${r.name} (${r.minutes} דק׳)`).join(", ") || "אין"}`,
    ],
    nutrition: [
      `העדפות: ${s.foodPrefs.diet}, אלרגיות: ${s.foodPrefs.allergies.join(", ") || "אין"}, להימנע: ${s.foodPrefs.avoid.join(", ") || "—"}, אוהב: ${s.foodPrefs.likes.join(", ") || "—"}, מטרה: ${s.foodPrefs.goal}`,
      `ארוחות היום: ${L.nutrition.mealsToday}, חלבון מתועד היום: ${L.nutrition.proteinToday} גרם`,
      `אימונים השבוע: ${L.fitness.workouts7} (${L.fitness.minutes7} דקות)`,
    ],
    hydration: [`שתייה היום: ${L.water.todayMl} מ״ל, ממוצע 7 ימים: ${L.water.avg7Ml ?? "—"} מ״ל`, `אימונים השבוע: ${L.fitness.workouts7}`, `בדיקת נפיחות בוקר היום: ${L.face.today ? `פנים ${L.face.today.face}/4, עיניים ${L.face.today.underEye}/4` : "לא בוצעה"}`],
    fitness: [
      `אימונים 7 ימים: ${L.fitness.workouts7}, ${L.fitness.minutes7} דקות; אחרון: ${L.fitness.lastWorkout ?? "אין"}`,
      `רמת כושר (דיווח): ${s.profile?.fitnessLevel ?? "—"}`,
      `שינה ממוצעת: ${L.sleep.avg7 ?? "—"} שעות; ממוצע נוקשות גב/צוואר: ${L.posture.avgStiffness ?? "—"}/5`,
      `תבניות אימון שמורות: ${s.workoutTemplates.map((t) => t.name).join(", ") || "אין"}`,
    ],
    posture: [`סשנים של ניידות השבוע: ${L.posture.sessions7}, נוקשות ממוצעת: ${L.posture.avgStiffness ?? "—"}/5`, `אימונים השבוע: ${L.fitness.workouts7}`],
    stress: [`מצב רוח ממוצע: ${L.stress.avgMood7 ?? "—"}/5, סטרס ממוצע: ${L.stress.avgStress7 ?? "—"}/5`, `שינה ממוצעת: ${L.sleep.avg7 ?? "—"} שעות, אימונים: ${L.fitness.workouts7}`],
    vitamins: [`העדפות תזונה: ${s.foodPrefs.diet}`],
    hygiene: [`אימונים השבוע: ${L.fitness.workouts7}`, `מוצרי גוף שמורים: ${s.catalog.filter((p) => ["hygiene", "deodorant"].includes(p.category)).map((p) => p.name).join(", ") || "—"}`],
    style: [
      `פריטים בארון: ${L.style.wardrobe} (${s.wardrobe.map((w) => `${w.slot}:${w.color}`).slice(0, 20).join(", ")})`,
      `אירוע קרוב: ${L.upcomingEvent ? `${L.upcomingEvent.title} (${L.upcomingEvent.type}) ב-${L.upcomingEvent.date}` : "אין"}`,
      `ניתוח צבעים (שאלון): ${L.colors ? `גוון ${L.colors.undertone}, ניגודיות ${L.colors.contrast}` : "לא בוצע"}`,
      `צורת פנים (אם ידועה): ${s.manualFaceShape ?? s.scans[0]?.observations?.shapeGuess ?? "—"}`,
    ],
    confidence: [`אתגרים שהושלמו: ${L.confidence.challengesDone}, תרגולים השבוע: ${L.confidence.practice7}`, `מצב רוח ממוצע: ${L.stress.avgMood7 ?? "—"}/5`],
    habits: [`הרגלים פעילים: ${L.habits.active}, היום: ${L.habits.doneToday}/${L.habits.today}`, `יעדים השבוע: ${s.weeklyGoals.filter((g) => g.week === weekKey(dateKey())).map((g) => `${g.title}${g.done ? " ✓" : ""}`).join(", ") || "אין"}`],
    products: [
      `מוצרים שמורים: ${L.products.saved}, ברשותי: ${L.products.owned}, רשימת משאלות: ${L.products.wishlist}`,
      `ניתוח שיער אחרון: ${lastHair ? JSON.stringify((lastHair.result as { texture?: string; frizzDryness?: string })?.texture ?? "") : "אין"}`,
      `שגרת עור אחרונה: ${lastSkin ? "קיימת" : "אין"}; אירוע קרוב: ${L.upcomingEvent?.title ?? "אין"}`,
    ],
  };
  return [...base, ...specific[id]].join("\n");
}

type Advice = ModuleAdviceRecord["data"];
const A = (title: string, why: string, minutes = 0) => ({ title, why, minutes });

/** Rules-based recommendations from the user's own data (used without AI). */
export function rulesAdvice(id: ModuleId, s: S = useStore.getState()): Advice {
  const L = lifeSummary(s);
  const age = ageOf(s);
  const minor = age !== null && age < 18;
  const out: Advice = { summary: "", actions: [], routine: [], tips: [], cautions: [], productTypes: [] };
  switch (id) {
    case "sleep": {
      const need = minor ? 8 : 7;
      out.summary = L.sleep.avg7 === null ? "עוד אין מספיק נתוני שינה. תעד/י כמה לילות כדי לקבל המלצה מדויקת." : L.sleep.avg7 < need ? `הממוצע שלך ${L.sleep.avg7} שעות, פחות מ-${need}. הכיוון: להקדים את שעת השינה בהדרגה.` : `הממוצע שלך ${L.sleep.avg7} שעות, בטווח המומלץ. עכשיו העבודה היא על עקביות.`;
      if (L.sleep.avg7 !== null && L.sleep.avg7 < need) out.actions.push(A("להקדים את השינה ב-15 דקות השבוע", "שינוי הדרגתי קל יותר להתמיד בו."));
      out.actions.push(A("שעת קימה קבועה, גם בסופ״ש", "עקביות עוזרת לשעון הביולוגי."));
      if (L.fitness.workouts7 >= 3) out.actions.push(A("שינה מספקת אחרי ימי אימון", `התאמנת ${L.fitness.workouts7} פעמים השבוע, והגוף מתאושש בשינה.`));
      if ((L.stress.avgStress7 ?? 0) >= 4) out.actions.push(A("2 דקות נשימה לפני השינה", "רמת הסטרס שתיעדת גבוהה השבוע.", 2));
      out.routine = [{ step: "מסכים כבויים", minutes: 0 }, { step: "מקלחת חמימה או שטיפת פנים", minutes: 5 }, { step: "הכנת בגדים למחר", minutes: 2 }, { step: "קריאה או נשימה איטית", minutes: 5 }];
      out.cautions = ["נחירות עם הפסקות נשימה או נדודי שינה ממושכים: לפנות לרופא/ה."];
      out.productTypes = ["מסכת שינה", "אטמי אוזניים", "וילון האפלה"];
      break;
    }
    case "nutrition": {
      out.summary = minor ? "בגילך המטרה היא מספיק אנרגיה לצמיחה: ארוחות סדירות, מגוון וחלבון. בלי דיאטות." : "המיקוד: ארוחות סדירות, חלבון בכל ארוחה, וירקות ופירות.";
      if (L.nutrition.mealsToday < 2) out.actions.push(A("לא לדלג על ארוחות", "ארוחות סדירות שומרות על אנרגיה לאורך היום."));
      out.actions.push(A(s.foodPrefs.diet === "vegan" ? "קטניות, טופו או אגוזים בכל ארוחה" : "מקור חלבון בכל ארוחה", "חלבון חשוב לשרירים ולהתאוששות."));
      if (L.fitness.workouts7 >= 3) out.actions.push(A("ארוחה עם חלבון ופחמימה אחרי אימון", "עוזר להתאוששות אחרי אימונים."));
      out.actions.push(A("ירקות בשתי ארוחות", "סיבים, ויטמינים ומינרלים."));
      out.cautions = minor ? ["בלי גירעון קלורי וספירת קלוריות בגיל צמיחה."] : ["בלי צומות קיצוניים או דיאטות מגבילות."];
      break;
    }
    case "hydration": {
      const range = hydrationRange(age, L.fitness.workouts7);
      out.summary = `טווח התחלתי בשבילך: בערך ${range.low}-${range.high} מ״ל ביום, ויותר בחום ובאימון. היום: ${L.water.todayMl} מ״ל.`;
      if (L.water.todayMl < range.low / 2 && new Date().getHours() >= 14) out.actions.push(A("כוס מים עכשיו", "עד עכשיו שתית פחות ממחצית הטווח."));
      out.actions.push(A("בקבוק בהישג יד", "תזכורת ויזואלית עוזרת."));
      if (L.fitness.workouts7) out.actions.push(A("לשתות לפני ואחרי אימון", "מאבדים נוזלים בזיעה."));
      out.cautions = ["אין צורך לשתות בכוח כמויות גדולות בבת אחת."];
      out.productTypes = ["בקבוק רב-פעמי עם סימוני כמות"];
      break;
    }
    case "fitness": {
      const target = minor ? "60 דקות תנועה ביום" : "150 דקות בשבוע ושני אימוני כוח";
      out.summary = `השבוע: ${L.fitness.workouts7} אימונים, ${L.fitness.minutes7} דקות. היעד הכללי: ${target}.`;
      if (L.fitness.workouts7 < 2) out.actions.push(A("אימון כוח לכל הגוף, 20-30 דקות", "שני אימוני כוח בשבוע הם הבסיס.", 25));
      if (L.fitness.workouts7 >= 4) out.actions.push(A("יום התאוששות קל", "התאמנת הרבה השבוע: הליכה ומתיחות.", 20));
      if ((L.sleep.avg7 ?? 8) < 7) out.actions.push(A("אימון קל יותר היום", "השינה השבוע נמוכה, וההתאוששות פחות טובה."));
      out.routine = [{ step: "חימום: הליכה וסיבובי כתפיים", minutes: 5 }, { step: "סקוואט 3×10", minutes: 5 }, { step: "שכיבות סמיכה 3×8", minutes: 5 }, { step: "חתירה עם גומייה 3×10", minutes: 5 }, { step: "פלאנק 3×30 שניות", minutes: 3 }, { step: "מתיחות", minutes: 5 }];
      out.cautions = ["כאב חד, סחרחורת או כאב בחזה: לעצור.", "בלי חומרים לשיפור ביצועים."];
      out.productTypes = ["גומיית התנגדות", "מזרן", "משקולות מתכווננות"];
      break;
    }
    case "posture": {
      out.summary = L.posture.avgStiffness && L.posture.avgStiffness >= 3.5 ? "דיווחת על נוקשות גבוהה השבוע: הפסקות תנועה תכופות יותר ושגרת ניידות קצרה." : "שגרת ניידות קצרה כל יום והפסקה בכל שעה של ישיבה.";
      out.actions = [A("שגרת ניידות של 8 דקות", "משפרת טווח תנועה ותחושה.", 8), A("לקום כל 45-60 דקות", "תנועה היא התנוחה הכי טובה.", 2), A("מסך בגובה העיניים", "מקטין עומס על הצוואר.")];
      out.cautions = ["התרגילים לא משנים מבנה עצם.", "כאב מתמשך, נימול או חולשה: לפנות לאיש מקצוע."];
      out.productTypes = ["מעמד למחשב נייד", "רולר עיסוי"];
      break;
    }
    case "stress": {
      const high = (L.stress.avgStress7 ?? 0) >= 4 || (L.stress.avgMood7 ?? 5) <= 2;
      out.summary = high ? "השבוע נראה עמוס. כדאי צעדים קטנים להרגעה, ולשתף מישהו קרוב." : "שגרת רוגע קצרה כל יום עוזרת לשמור על איזון.";
      out.actions = [A("2 דקות נשימה איטית", "נשיפה ארוכה מהשאיפה מרגיעה.", 2), A("הליכה קצרה בלי טלפון", "תנועה מורידה מתח.", 10), A("לכתוב 3 שורות ביומן", "עוזר לסדר מחשבות.", 3)];
      if ((L.sleep.avg7 ?? 8) < 7) out.actions.push(A("שינה מוקדמת יותר", "חוסר שינה מגביר תחושת לחץ."));
      out.cautions = ["אם הלחץ או מצב הרוח פוגעים בתפקוד לאורך זמן, לדבר עם איש מקצוע. במצוקה: ער״ן 1201."];
      break;
    }
    case "vitamins":
      out.summary = s.foodPrefs.diet === "vegan" ? "בתזונה טבעונית כדאי לבדוק עם רופא/ה או דיאטן/ית לגבי ויטמין B12 ויוד." : "רוב הוויטמינים מגיעים מתזונה מגוונת. שאלות על תוספים כדאי לברר עם איש מקצוע.";
      out.actions = [A("לבדוק מקורות מזון לוויטמין שמעניין אותך", "קודם מזון."), A("לרשום שאלות לרופא/ה", "תוספים יכולים להשפיע על תרופות.")];
      out.cautions = ["האפליקציה לא ממליצה על תוספים או מינונים."];
      break;
    case "hygiene":
      out.summary = L.fitness.workouts7 ? "בימי אימון: מקלחת אחרי האימון ובגדי ספורט לכביסה כל פעם." : "שגרת היגיינה בסיסית וקבועה היא רוב העבודה.";
      out.actions = [A("מקלחת וייבוש טוב, במיוחד בקפלי עור", "מפחית ריח."), A("דאודורנט על עור יבש", "יעיל יותר."), A("להחליף מגבת השבוע", "מגבת לחה מצברת חיידקים.")];
      out.productTypes = ["דאודורנט או antiperspirant", "סבון עדין", "קוצץ ציפורניים"];
      break;
    case "style":
      out.summary = L.upcomingEvent ? `יש לך אירוע קרוב (${L.upcomingEvent.title}): כדאי לתכנן לבוש מראש.` : L.style.wardrobe < 5 ? "הוסף/י כמה פריטים לארון הדיגיטלי כדי לקבל הצעות מדויקות." : "לבחור בגדים בערב לפני חוסך זמן בבוקר.";
      out.actions = [A("לבחור את הבגדים של מחר", "פחות החלטות בבוקר.", 5), A("לנקות נעליים", "נעליים נקיות משדרגות כל לבוש.", 5)];
      out.productTypes = ["מברשת לנעליים", "רולר מוך"];
      break;
    case "confidence":
      out.summary = "ביטחון נבנה מצעדים קטנים. אתגר אחד קטן ביום עדיף על אתגר גדול פעם בחודש.";
      out.actions = [A("אתגר קטן אחד היום", "התנסות בונה ביטחון.", 5), A("לרשום הצלחה אחת", "מאמן את המוח לשים לב למה שעובד.", 2), A("דקה של דיבור בקול על נושא שאוהבים", "תרגול דיבור.", 1)];
      break;
    case "habits":
      out.summary = L.habits.active === 0 ? "עוד אין הרגלים. התחל/י בשלושה קטנים." : `היום: ${L.habits.doneToday}/${L.habits.today} הרגלים.`;
      out.actions = [A("לבחור 3 הרגלים בלבד", "יותר מדי בבת אחת מתפרק."), A("לחבר הרגל חדש להרגל קיים", "הופך אותו לאוטומטי.")];
      break;
    case "products":
      out.summary = "לפני קנייה: לבדוק מה כבר יש לך, להשוות רכיבים, ולבדוק על אזור קטן.";
      out.actions = [A("לסמן מוצרים שיש לך", "כדי להימנע מכפילויות."), A("לסרוק תווית של מוצר לפני קנייה", "רכיבים מהתווית עצמה.")];
      break;
  }
  return out;
}

/** A starting range, not a target: adjusted for age and activity. Weather is applied on the page. */
export function hydrationRange(age: number | null, workouts7: number) {
  let low = age !== null && age < 14 ? 1200 : 1500;
  let high = age !== null && age < 14 ? 1800 : 2200;
  if (workouts7 >= 3) {
    low += 300;
    high += 500;
  }
  return { low, high };
}

export function dayIndex(key = dateKey()) {
  return parseKey(key).getDay();
}

export function streakOf(dates: Set<string>, end = dateKey()) {
  let n = 0;
  let d = dates.has(end) ? end : addDays(end, -1);
  while (dates.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}
