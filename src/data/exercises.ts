/** Exercise, mobility and stretching libraries with technique guides. */

export interface ExerciseDef {
  id: string;
  name: string;
  kind: "strength" | "cardio" | "mobility" | "stretch";
  muscles: string;
  equipment: string;
  level: "beginner" | "intermediate";
  steps: string[];
  mistakes: string[];
  easier: string;
  harder: string;
  defaultReps: string;
  /** seconds for timed mobility/stretch items */
  seconds?: number;
}

const E = (x: ExerciseDef) => x;

export const EXERCISES: ExerciseDef[] = [
  E({ id: "squat", name: "סקוואט", kind: "strength", muscles: "ירכיים, ישבן", equipment: "משקל גוף", level: "beginner", steps: ["רגליים ברוחב הכתפיים, אצבעות מעט החוצה", "יורדים כאילו מתיישבים על כיסא, חזה למעלה", "ברכיים בכיוון האצבעות", "עולים בדחיפה דרך כל כף הרגל"], mistakes: ["ברכיים קורסות פנימה", "עקבים מתרוממים", "גב מתעגל"], easier: "סקוואט לכיסא", harder: "סקוואט עם משקולת מול החזה", defaultReps: "10-12" }),
  E({ id: "pushup", name: "שכיבות סמיכה", kind: "strength", muscles: "חזה, כתפיים, יד אחורית", equipment: "משקל גוף", level: "beginner", steps: ["ידיים מעט רחבות מהכתפיים", "גוף ישר מהראש לעקבים, בטן מכווצת", "יורדים עד שהחזה קרוב לרצפה", "דוחפים חזרה"], mistakes: ["אגן נופל", "מרפקים פתוחים לגמרי לצדדים", "חצי תנועה"], easier: "על הברכיים או עם ידיים על ספסל", harder: "רגליים מוגבהות", defaultReps: "6-12" }),
  E({ id: "row-band", name: "חתירה עם גומייה", kind: "strength", muscles: "גב, יד קדמית", equipment: "גומיית התנגדות", level: "beginner", steps: ["גומייה קשורה בגובה החזה", "מושכים מרפקים לאחור לצד הגוף", "מקרבים שכמות בסוף התנועה", "חוזרים לאט"], mistakes: ["משיכה עם הכתפיים למעלה", "גב מתעגל", "תנועה מהירה מדי"], easier: "גומייה קלה יותר", harder: "חתירה עם משקולת ביד אחת", defaultReps: "10-12" }),
  E({ id: "db-row", name: "חתירה עם משקולת", kind: "strength", muscles: "גב", equipment: "משקולת", level: "intermediate", steps: ["יד וברך על ספסל, גב ישר", "מושכים משקולת לכיוון המותן", "מורידים לאט"], mistakes: ["סיבוב של הגוף", "משיכה לכתף במקום למותן"], easier: "משקל קל יותר", harder: "עצירה של 2 שניות למעלה", defaultReps: "8-12" }),
  E({ id: "glute-bridge", name: "גשר ישבן", kind: "strength", muscles: "ישבן, ירך אחורית", equipment: "משקל גוף", level: "beginner", steps: ["שכיבה על הגב, ברכיים כפופות", "מרימים אגן עד קו ישר מהכתפיים לברכיים", "מכווצים ישבן שנייה ויורדים"], mistakes: ["קשת גדולה בגב התחתון", "דחיפה דרך האצבעות"], easier: "טווח קטן יותר", harder: "על רגל אחת", defaultReps: "12-15" }),
  E({ id: "lunge", name: "מכרע לאחור", kind: "strength", muscles: "ירכיים, ישבן", equipment: "משקל גוף", level: "beginner", steps: ["צעד גדול לאחור", "יורדים עד ששתי הברכיים בערך ב-90°", "חוזרים בדחיפה דרך הרגל הקדמית"], mistakes: ["ברך קדמית קורסת פנימה", "גוף נוטה קדימה מדי"], easier: "טווח קטן ואחיזה בקיר", harder: "עם משקולות בידיים", defaultReps: "8-10 לכל רגל" }),
  E({ id: "plank", name: "פלאנק", kind: "strength", muscles: "בטן, גב תחתון", equipment: "משקל גוף", level: "beginner", steps: ["מרפקים מתחת לכתפיים", "גוף ישר, בטן וישבן מכווצים", "נושמים רגיל"], mistakes: ["אגן גבוה או נופל", "עצירת נשימה"], easier: "על הברכיים", harder: "הרמת רגל לסירוגין", defaultReps: "20-40 שניות", seconds: 30 }),
  E({ id: "dead-bug", name: "דד באג", kind: "strength", muscles: "בטן עמוקה", equipment: "משקל גוף", level: "beginner", steps: ["שכיבה על הגב, ידיים למעלה, ברכיים ב-90°", "מורידים יד ורגל נגדיות לאט", "גב תחתון צמוד לרצפה"], mistakes: ["גב מתקשת", "תנועה מהירה"], easier: "רק רגליים", harder: "עם גומייה בידיים", defaultReps: "8 לכל צד" }),
  E({ id: "shoulder-press", name: "לחיצת כתפיים", kind: "strength", muscles: "כתפיים", equipment: "משקולות", level: "intermediate", steps: ["משקולות בגובה הכתפיים", "דוחפים למעלה בלי לקשת את הגב", "מורידים בשליטה"], mistakes: ["קשת בגב התחתון", "נעילת מרפקים בכוח"], easier: "בישיבה", harder: "משקל מעט גבוה יותר", defaultReps: "8-12" }),
  E({ id: "rdl", name: "דדליפט רומני", kind: "strength", muscles: "ירך אחורית, ישבן, גב", equipment: "משקולות", level: "intermediate", steps: ["ברכיים מעט כפופות", "דוחפים אגן לאחור, גב ישר", "המשקולות קרובות לרגליים", "עולים בכיווץ ישבן"], mistakes: ["גב מתעגל", "ירידה נמוכה מדי על חשבון הגב"], easier: "מקל או בלי משקל", harder: "על רגל אחת", defaultReps: "8-10" }),
  E({ id: "step-up", name: "עלייה על מדרגה", kind: "strength", muscles: "ירכיים, ישבן", equipment: "מדרגה או ספסל", level: "beginner", steps: ["כף רגל שלמה על המדרגה", "עולים בדחיפה דרך העקב", "יורדים לאט"], mistakes: ["דחיפה מהרגל התחתונה", "ברך קורסת"], easier: "מדרגה נמוכה", harder: "עם משקולות", defaultReps: "8-10 לכל רגל" }),
  E({ id: "brisk-walk", name: "הליכה מהירה", kind: "cardio", muscles: "לב-ריאה", equipment: "—", level: "beginner", steps: ["קצב שבו אפשר לדבר אבל לא לשיר", "ידיים זזות טבעית"], mistakes: ["קצב איטי מדי כדי להיחשב בינוני"], easier: "קצב נוח והליכות קצרות", harder: "עליות", defaultReps: "20-30 דקות" }),
  E({ id: "jump-rope", name: "קפיצה בחבל", kind: "cardio", muscles: "לב-ריאה, שוקיים", equipment: "חבל", level: "intermediate", steps: ["קפיצות נמוכות על כרית כף הרגל", "סיבוב מפרקי הידיים, לא הכתפיים"], mistakes: ["קפיצות גבוהות מדי", "נחיתה על העקבים"], easier: "צעדים במקום בלי חבל", harder: "סטים ארוכים יותר", defaultReps: "30 שניות × 6" }),
];

export const MOBILITY: ExerciseDef[] = [
  E({ id: "chin-tuck", name: "סנטר לאחור (chin tuck)", kind: "mobility", muscles: "צוואר", equipment: "—", level: "beginner", steps: ["יושבים זקוף", "מושכים את הסנטר אחורה בלי להוריד את הראש", "מחזיקים 3 שניות"], mistakes: ["הורדת הראש למטה"], easier: "בשכיבה", harder: "החזקה ארוכה יותר", defaultReps: "10", seconds: 45 }),
  E({ id: "shoulder-squeeze", name: "קירוב שכמות", kind: "mobility", muscles: "גב עליון", equipment: "—", level: "beginner", steps: ["כתפיים נמוכות", "מקרבים שכמות אחת לשנייה", "מחזיקים 3 שניות"], mistakes: ["הרמת כתפיים לאוזניים"], easier: "טווח קטן", harder: "עם גומייה", defaultReps: "10", seconds: 45 }),
  E({ id: "wall-angels", name: "מלאכי קיר", kind: "mobility", muscles: "כתפיים, גב עליון", equipment: "קיר", level: "beginner", steps: ["גב צמוד לקיר", "ידיים בצורת W", "מחליקים למעלה ולמטה לאט"], mistakes: ["גב תחתון מתנתק מהקיר"], easier: "טווח קטן", harder: "מרחק גדול יותר מהקיר", defaultReps: "8-10", seconds: 60 }),
  E({ id: "cat-cow", name: "חתול-פרה", kind: "mobility", muscles: "עמוד שדרה", equipment: "מזרן", level: "beginner", steps: ["על הברכיים והידיים", "מקמרים גב בנשיפה", "מקשתים בעדינות בשאיפה"], mistakes: ["תנועה מהירה"], easier: "טווח קטן", harder: "החזקה בכל צד", defaultReps: "8-10", seconds: 60 }),
  E({ id: "hip-flexor", name: "מתיחת מכופפי ירך", kind: "stretch", muscles: "ירך קדמית", equipment: "מזרן", level: "beginner", steps: ["ברך אחת על הרצפה, רגל שנייה קדימה", "מכווצים ישבן ודוחפים אגן קדימה מעט"], mistakes: ["קשת בגב"], easier: "טווח קטן", harder: "יד למעלה", defaultReps: "30 שניות לכל צד", seconds: 60 }),
  E({ id: "doorway-chest", name: "מתיחת חזה בפתח דלת", kind: "stretch", muscles: "חזה, כתפיים", equipment: "פתח דלת", level: "beginner", steps: ["אמות על משקוף, מרפקים בגובה הכתפיים", "צעד קטן קדימה עד מתיחה נעימה"], mistakes: ["מתיחה עד כאב"], easier: "יד אחת", harder: "זווית יד גבוהה יותר", defaultReps: "30 שניות × 2", seconds: 60 }),
  E({ id: "thoracic-rotation", name: "סיבוב גב עליון בשכיבה", kind: "mobility", muscles: "גב עליון", equipment: "מזרן", level: "beginner", steps: ["שכיבה על הצד, ברכיים כפופות", "פותחים יד עליונה לצד השני", "עוקבים במבט אחרי היד"], mistakes: ["ברכיים נפרדות"], easier: "טווח קטן", harder: "החזקה ארוכה", defaultReps: "6 לכל צד", seconds: 60 }),
  E({ id: "hamstring", name: "מתיחת ירך אחורית", kind: "stretch", muscles: "ירך אחורית", equipment: "—", level: "beginner", steps: ["רגל על מדרגה נמוכה", "מתכופפים מהאגן עם גב ישר"], mistakes: ["גב מתעגל"], easier: "בשכיבה עם מגבת", harder: "מעט עמוק יותר", defaultReps: "30 שניות לכל צד", seconds: 60 }),
  E({ id: "calf", name: "מתיחת שוקיים", kind: "stretch", muscles: "שוקיים", equipment: "קיר", level: "beginner", steps: ["ידיים על קיר, רגל אחת אחורה", "עקב על הרצפה, נשענים קדימה"], mistakes: ["עקב מתרומם"], easier: "רגל קרובה יותר", harder: "ברך כפופה לשריר העמוק", defaultReps: "30 שניות לכל צד", seconds: 60 }),
  E({ id: "neck-side", name: "מתיחת צוואר לצד", kind: "stretch", muscles: "צוואר", equipment: "—", level: "beginner", steps: ["מטים אוזן לכתף", "כתף נגדית למטה", "מחזיקים 20-30 שניות"], mistakes: ["משיכה בכוח עם היד"], easier: "בלי יד", harder: "יד עדינה על הראש", defaultReps: "20-30 שניות לכל צד", seconds: 50 }),
  E({ id: "childs-pose", name: "תנוחת הילד", kind: "stretch", muscles: "גב, ירכיים", equipment: "מזרן", level: "beginner", steps: ["ישיבה על העקבים", "מותחים ידיים קדימה ומניחים מצח", "נושמים לאט"], mistakes: ["כאב בברכיים: כרית מתחת"], easier: "כרית מתחת לחזה", harder: "ידיים לצד אחד", defaultReps: "45 שניות", seconds: 45 }),
  E({ id: "desk-stand", name: "לקום ולהתמתח ליד השולחן", kind: "mobility", muscles: "כל הגוף", equipment: "—", level: "beginner", steps: ["קמים", "ידיים למעלה ומתיחה", "10 סיבובי כתפיים לאחור"], mistakes: [], easier: "בישיבה", harder: "הליכה קצרה", defaultReps: "דקה", seconds: 60 }),
];

export const ALL_EXERCISES = [...EXERCISES, ...MOBILITY];
export const EXERCISE_BY_ID = Object.fromEntries(ALL_EXERCISES.map((x) => [x.id, x])) as Record<string, ExerciseDef>;

/** Starter templates (age-appropriate: technique first, no maximal lifts). */
export const STARTER_TEMPLATES = [
  { id: "full-a", name: "כל הגוף A (מתחילים)", focus: "כוח", exercises: [{ exerciseId: "squat", sets: 3, reps: "10", restSec: 60 }, { exerciseId: "pushup", sets: 3, reps: "8", restSec: 60 }, { exerciseId: "row-band", sets: 3, reps: "10", restSec: 60 }, { exerciseId: "glute-bridge", sets: 3, reps: "12", restSec: 45 }, { exerciseId: "plank", sets: 3, reps: "30 שנ׳", restSec: 45 }] },
  { id: "full-b", name: "כל הגוף B (מתחילים)", focus: "כוח", exercises: [{ exerciseId: "lunge", sets: 3, reps: "8 לרגל", restSec: 60 }, { exerciseId: "pushup", sets: 3, reps: "8", restSec: 60 }, { exerciseId: "step-up", sets: 3, reps: "8 לרגל", restSec: 60 }, { exerciseId: "dead-bug", sets: 3, reps: "8 לצד", restSec: 45 }] },
  { id: "cardio-easy", name: "קרדיו קל", focus: "לב-ריאה", exercises: [{ exerciseId: "brisk-walk", sets: 1, reps: "30 דק׳", restSec: 0 }] },
];

export const MOBILITY_ROUTINES = [
  { id: "m5", name: "5 דקות: צוואר וכתפיים", minutes: 5, items: ["chin-tuck", "shoulder-squeeze", "neck-side", "doorway-chest", "desk-stand"] },
  { id: "m8", name: "8 דקות: יציבה יומית", minutes: 8, items: ["chin-tuck", "shoulder-squeeze", "wall-angels", "cat-cow", "doorway-chest", "hip-flexor", "childs-pose"] },
  { id: "m12", name: "12 דקות: כל הגוף", minutes: 12, items: ["cat-cow", "thoracic-rotation", "wall-angels", "hip-flexor", "hamstring", "calf", "doorway-chest", "neck-side", "childs-pose"] },
];
