import type { SourceKey } from "./sources";
import type { ModuleId } from "@/lib/life";

export interface Article {
  id: string;
  title: string;
  body: string[];
  sources: SourceKey[];
}

export interface DailyAction {
  id: string;
  title: string;
  minutes: number;
}

export interface ModuleDef {
  id: ModuleId;
  title: string;
  subtitle: string;
  href: string;
  /** tip library categories shown in the module */
  tipCats: string[];
  actions: DailyAction[];
  reminders: { title: string; time: string; days: number[] }[];
  education: Article[];
  /** what the module never does (shown under the AI card) */
  boundary: string;
}

const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [0, 1, 2, 3, 4];

export const MODULES: ModuleDef[] = [
  {
    id: "sleep",
    title: "שינה והתאוששות",
    subtitle: "שעות שינה, לוח זמנים קבוע ושגרת ערב",
    href: "/sleep",
    tipCats: ["sleep"],
    actions: [
      { id: "log", title: "לתעד את השינה של הלילה", minutes: 1 },
      { id: "screens", title: "מסכים כבויים 30 דקות לפני השינה", minutes: 0 },
      { id: "routine", title: "לבצע את שגרת הערב", minutes: 10 },
      { id: "light", title: "אור יום בבוקר, כמה דקות", minutes: 5 },
    ],
    reminders: [{ title: "להתחיל את שגרת הערב", time: "22:30", days: ALL }],
    education: [
      { id: "how-much", title: "כמה שינה צריך", body: ["מבוגרים צריכים בדרך כלל 7 שעות או יותר בלילה. בני נוער צריכים יותר, בערך 8-10 שעות.", "עקביות חשובה כמעט כמו כמות: שעת קימה קבועה עוזרת לשעון הביולוגי, גם בסופי שבוע."], sources: ["cdcSleep"] },
      { id: "habits", title: "הרגלים שעוזרים להירדם", body: ["חדר חשוך, שקט וקריר.", "בלי קפאין אחרי הצהריים ובלי ארוחה כבדה ממש לפני השינה.", "שגרה קבועה של 5-20 דקות לפני השינה מאותתת לגוף שהיום נגמר.", "אם לא נרדמים אחרי בערך 20 דקות, לקום לפעילות רגועה ולחזור כשמרגישים ישנוניות."], sources: ["nhsSleep", "cdcSleep"] },
      { id: "when-help", title: "מתי לפנות לעזרה", body: ["האפליקציה לא מאבחנת הפרעות שינה.", "נחירות חזקות עם הפסקות נשימה, נדודי שינה שנמשכים שבועות, או עייפות קיצונית במהלך היום הם סיבה לדבר עם רופא/ה."], sources: ["nhsSleep"] },
    ],
    boundary: "לא מאבחן הפרעות שינה ולא ממליץ על תרופות שינה.",
  },
  {
    id: "nutrition",
    title: "תזונה",
    subtitle: "רעיונות לארוחות, מתכונים, יומן ורשימת קניות",
    href: "/nutrition",
    tipCats: ["nutrition"],
    actions: [
      { id: "protein", title: "מקור חלבון בכל ארוחה", minutes: 0 },
      { id: "veg", title: "ירקות או פירות בשתי ארוחות לפחות", minutes: 0 },
      { id: "log", title: "לתעד את הארוחות של היום", minutes: 3 },
      { id: "plan", title: "לתכנן את הארוחות של מחר", minutes: 5 },
    ],
    reminders: [{ title: "לתעד ארוחת צהריים", time: "14:00", days: ALL }],
    education: [
      { id: "plate", title: "הצלחת המאוזנת", body: ["מדריך Eatwell של ה-NHS: כשליש מהצלחת פירות וירקות, כשליש פחמימות עמילניות (עדיף מלאות), ועוד מקורות חלבון, מוצרי חלב או תחליפים, ומעט שמנים.", "לא צריך לאזן כל ארוחה בנפרד. מסתכלים על היום והשבוע."], sources: ["nhsEatwell", "nhsBalanced"] },
      { id: "protein", title: "חלבון: למה ואיפה", body: ["חלבון חשוב לבנייה ולתיקון של שרירים ורקמות, ובעיקר בגיל צמיחה ובאימונים.", "מקורות: קטניות, ביצים, דגים, עוף, מוצרי חלב, טופו, אגוזים וזרעים.", "בתזונה צמחונית או טבעונית מגוון מקורות חלבון חשוב במיוחד."], sources: ["nhsEatwell", "nhsVegetarian", "nhsVegan"] },
      { id: "teens", title: "מתחת לגיל 18", body: ["בגיל ההתבגרות הגוף צריך מספיק אנרגיה לצמיחה. האפליקציה לא ממליצה לבני נוער על גירעון קלורי, דיאטות מגבילות או תוכניות ירידה במשקל.", "הדגש: ארוחות סדירות, מגוון, חלבון, סידן, ברזל ושתייה."], sources: ["nhsEatwell"] },
      { id: "photo", title: "הערכה מתמונה", body: ["ניתוח תמונה של ארוחה הוא הערכה בלבד. גודל המנה, השמן והרטבים כמעט אף פעם לא נראים בדיוק בתמונה.", "המספרים מוצגים כטווח משוער וכדאי להתייחס אליהם ככיוון, לא כמדידה."], sources: [] },
    ],
    boundary: "בלי דיאטות קיצוניות, בלי צומות ובלי גירעון קלורי לבני נוער. הערכות מתמונה מסומנות כהערכה.",
  },
  {
    id: "hydration",
    title: "שתייה",
    subtitle: "מעקב שתייה יומי לפי הגוף, מזג האוויר והפעילות",
    href: "/hydration",
    tipCats: ["hydration"],
    actions: [
      { id: "morning", title: "כוס מים אחרי הקימה", minutes: 0 },
      { id: "bottle", title: "בקבוק מים בהישג יד", minutes: 0 },
      { id: "workout", title: "לשתות לפני, במהלך ואחרי אימון", minutes: 0 },
    ],
    reminders: [
      { title: "כוס מים", time: "11:00", days: ALL },
      { title: "כוס מים", time: "16:00", days: ALL },
    ],
    education: [
      { id: "how-much", title: "כמה לשתות", body: ["אין מספר אחד שמתאים לכולם. הצורך משתנה לפי גיל, גודל גוף, חום ופעילות.", "ה-NHS ממליץ על 6-8 כוסות נוזלים ביום כנקודת התחלה, ויותר בחום ובפעילות. מים, חלב דל שומן ומשקאות לא ממותקים נחשבים.", "סימן פשוט: שתן בהיר בדרך כלל אומר שהשתייה מספיקה."], sources: ["nhsWater"] },
      { id: "activity", title: "שתייה ופעילות", body: ["בפעילות ובחום מאבדים יותר נוזלים בזיעה. שותים לפני, במהלך ואחרי.", "אין צורך לשתות בכוח כמויות גדולות בבת אחת. שתייה מוגזמת בזמן קצר יכולה להזיק."], sources: ["nhsWater"] },
    ],
    boundary: "בלי יעד קשיח: טווח מותאם לגיל, למזג האוויר ולפעילות.",
  },
  {
    id: "fitness",
    title: "כושר ואימונים",
    subtitle: "מתכנן אימונים, ספריית תרגילים, יומן והתאוששות",
    href: "/training",
    tipCats: ["fitness", "posture"],
    actions: [
      { id: "move", title: "30 דקות תנועה (הליכה מהירה נחשבת)", minutes: 30 },
      { id: "train", title: "אימון כוח לפי התוכנית", minutes: 30 },
      { id: "log", title: "לתעד את האימון", minutes: 2 },
    ],
    reminders: [{ title: "זמן אימון", time: "18:00", days: [0, 2, 4] }],
    education: [
      { id: "guidelines", title: "כמה להתאמן", body: ["מבוגרים: לפחות 150 דקות בשבוע של פעילות בעצימות בינונית, ואימון כוח לכל קבוצות השריר ביומיים או יותר בשבוע.", "סט אחד הוא בערך 8-12 חזרות. זמן אימון כוח לא נספר בתוך 150 הדקות.", "בני נוער: בממוצע לפחות 60 דקות ביום של פעילות בינונית עד מאומצת, עם פעילות לחיזוק שרירים ועצמות."], sources: ["nhsStrength", "cdcActivityAdults", "cdcActivity"] },
      { id: "technique", title: "טכניקה לפני משקל", body: ["מתחילים במשקל גוף או במשקל קל, ומוסיפים בהדרגה רק כשהטכניקה יציבה.", "כאב חד, סחרחורת או כאב בחזה: עוצרים. כאב שרירים קל יום-יומיים אחרי אימון הוא נורמלי.", "בני נוער יכולים להתאמן בכוח בבטחה עם הדרכה וטכניקה נכונה, בלי לחפש משקל מקסימלי."], sources: ["nhsStrength"] },
      { id: "recovery", title: "התאוששות", body: ["השרירים מתחזקים בזמן המנוחה. יום מנוחה או יום קל בין אימונים קשים לאותה קבוצת שריר.", "שינה, ארוחות עם חלבון ושתייה הם חלק מהאימון."], sources: ["cdcSleep", "nhsEatwell"] },
    ],
    boundary: "בלי חומרים לשיפור ביצועים, בלי עומסים מסוכנים ובלי הבטחות לשינוי מהיר.",
  },
  {
    id: "posture",
    title: "יציבה וניידות",
    subtitle: "מתיחות, ניידות ותזכורות לישיבה נכונה",
    href: "/posture",
    tipCats: ["posture"],
    actions: [
      { id: "routine", title: "שגרת ניידות יומית", minutes: 8 },
      { id: "breaks", title: "לקום ולהתמתח פעם בשעה בישיבה", minutes: 2 },
      { id: "journal", title: "לרשום איך הגב והצוואר מרגישים", minutes: 1 },
    ],
    reminders: [
      { title: "הפסקת יציבה: לקום ולהתמתח", time: "10:30", days: WEEKDAYS },
      { title: "הפסקת יציבה: לקום ולהתמתח", time: "14:30", days: WEEKDAYS },
    ],
    education: [
      { id: "basics", title: "מה יציבה טובה עושה", body: ["יציבה טובה מקטינה עומס על הגב והצוואר ומשפיעה על איך שנראים ומרגישים.", "אין תנוחה אחת ״מושלמת״. הכי חשוב לזוז ולהחליף תנוחה לעיתים קרובות."], sources: ["nhsPosture"] },
      { id: "desk", title: "ישיבה מול מחשב", body: ["מסך בגובה העיניים, כתפיים רפויות, גב נשען וכפות רגליים על הרצפה.", "הפסקה קצרה כל 30-60 דקות: לקום, ללכת, להתמתח."], sources: ["nhsPosture"] },
      { id: "limits", title: "מה התרגילים לא עושים", body: ["תרגילי ניידות ויציבה משפרים תחושה, טווח תנועה ומודעות. הם לא משנים מבנה עצם ולא ״מתקנים״ עקמת.", "כאב מתמשך, נימול או חולשה: פונים לרופא/ה או לפיזיותרפיסט/ית."], sources: ["nhsStrength", "nhsPosture"] },
    ],
    boundary: "לא מבטיח שינוי מבני קבוע ולא מאבחן כאבי גב.",
  },
  {
    id: "stress",
    title: "סטרס ורוגע",
    subtitle: "נשימות, הפסקות קצרות, יומן ומצב רוח יומי",
    href: "/stress",
    tipCats: ["stress"],
    actions: [
      { id: "checkin", title: "צ׳ק-אין מצב רוח", minutes: 1 },
      { id: "breathe", title: "2 דקות נשימה", minutes: 2 },
      { id: "break", title: "הפסקה קצרה בלי מסך", minutes: 5 },
      { id: "journal", title: "כתיבה קצרה ביומן", minutes: 3 },
    ],
    reminders: [{ title: "2 דקות נשימה", time: "17:00", days: ALL }],
    education: [
      { id: "what", title: "מה זה סטרס", body: ["סטרס הוא תגובה טבעית ללחץ. במינון קטן הוא יכול לעזור להתרכז, אבל לאורך זמן הוא משפיע על שינה, מצב רוח וריכוז.", "שינה, תנועה, קשר עם אנשים וזמן לעצמך עוזרים להתמודד."], sources: ["nhsStress"] },
      { id: "breathing", title: "נשימה איטית", body: ["נשימה איטית ועמוקה יכולה לעזור להירגע: יד אחת על הבטן, שאיפה איטית מהאף, נשיפה איטית מהפה.", "נשיפה ארוכה יותר מהשאיפה מרגיעה את רוב האנשים."], sources: ["nhsWorkStress"] },
      { id: "help", title: "מתי לבקש עזרה", body: ["האפליקציה לא מאבחנת ולא מחליפה טיפול.", "אם הלחץ או מצב הרוח מקשים על התפקוד לאורך זמן, כדאי לדבר עם מישהו קרוב ועם איש מקצוע.", "במצוקה רגשית אפשר לפנות ל-ער״ן בטלפון 1201 (24/7). במקרה חירום: 101."], sources: ["nhsAnxiety", "nhsStress"] },
    ],
    boundary: "תומך ולא מאבחן. לא מחליף טיפול נפשי.",
  },
  {
    id: "vitamins",
    title: "ויטמינים ותוספים",
    subtitle: "מידע לימודי: תפקיד, מקורות מזון ובטיחות",
    href: "/vitamins",
    tipCats: ["vitamins"],
    actions: [
      { id: "food-first", title: "לבדוק מקור מזון לוויטמין שמעניין אותך", minutes: 3 },
      { id: "questions", title: "לרשום שאלות לרופא/ה או לרוקח/ת", minutes: 3 },
    ],
    reminders: [],
    education: [
      { id: "food-first", title: "קודם מזון", body: ["רוב האנשים שאוכלים מגוון מקבלים את רוב הוויטמינים והמינרלים מהמזון.", "תוספים יכולים להתאים במצבים מסוימים, אבל ההחלטה צריכה להיות עם רופא/ה, רוקח/ת או דיאטן/ית."], sources: ["odsWYNTK", "odsMultivitamin"] },
      { id: "safety", title: "בטיחות", body: ["״טבעי״ לא אומר בטוח. מינונים גבוהים מעלים את הסיכון לתופעות לוואי, ותוספים יכולים להשפיע על תרופות.", "בארה״ב תוספים לא עוברים אישור FDA לפני מכירה, והאחריות על הבטיחות היא של החברה.", "לכמה ויטמינים ומינרלים יש ״רמה עליונה״ שלא כדאי לעבור בלי השגחה."], sources: ["odsWYNTK", "odsBackground"] },
    ],
    boundary: "לא ממליץ על תוספים, מינונים גבוהים, הורמונים או חומרים לשיפור ביצועים. מידע לימודי בלבד.",
  },
  {
    id: "hygiene",
    title: "היגיינה אישית",
    subtitle: "מקלחת, דאודורנט, ציפורניים, כביסה ורשימת בדיקה",
    href: "/hygiene",
    tipCats: ["body", "oral"],
    actions: [
      { id: "shower", title: "מקלחת ושגרת גוף", minutes: 10 },
      { id: "deo", title: "דאודורנט על עור נקי ויבש", minutes: 1 },
      { id: "clothes", title: "בגדים נקיים, גרביים ותחתונים חדשים", minutes: 0 },
      { id: "teeth", title: "צחצוח פעמיים ביום", minutes: 4 },
    ],
    reminders: [{ title: "להחליף מגבת ומצעים השבוע", time: "19:00", days: [5] }],
    education: [
      { id: "odour", title: "ריח גוף", body: ["ריח גוף נוצר כשחיידקים על העור מפרקים זיעה. מקלחת קבועה, ייבוש טוב ובגדים נקיים מפחיתים אותו.", "דאודורנט מטפל בריח, ו-antiperspirant מפחית הזעה."], sources: ["nhsBodyOdour", "nhsSweating"] },
      { id: "laundry", title: "כביסה ובגדים", body: ["מגבות ומצעים מחליפים בערך פעם בשבוע. בגדי ספורט מכבסים אחרי כל אימון.", "בגדים צריכים להתייבש היטב לפני שמקפלים אותם, אחרת נוצר ריח."], sources: ["nhsBodyOdour"] },
    ],
    boundary: "הזעה מוגזמת או ריח שלא עובר למרות היגיינה: לבדוק אצל רופא/ה.",
  },
  {
    id: "style",
    title: "סטייל ואופנה",
    subtitle: "ארון, נעליים, אקססוריז, לבוש לאירוע ולמזג האוויר",
    href: "/fashion",
    tipCats: ["style", "oOutfit"],
    actions: [
      { id: "tomorrow", title: "לבחור את הבגדים של מחר", minutes: 5 },
      { id: "shoes", title: "לנקות את הנעליים", minutes: 5 },
      { id: "add", title: "להוסיף פריט לארון הדיגיטלי", minutes: 2 },
    ],
    reminders: [{ title: "לבחור בגדים למחר", time: "21:00", days: ALL }],
    education: [
      { id: "fit", title: "מידה לפני מותג", body: ["בגד במידה הנכונה משנה את המראה יותר מהמותג. בודקים קו כתפיים, אורך שרוול ואורך מכנס.", "חייט יכול לקצר ולהצר בזול."], sources: [] },
      { id: "colors", title: "התאמת צבעים", body: ["בסיס ניטרלי (לבן, שחור, אפור, נייבי, בז׳) מתאים כמעט להכול, ופריט צבעוני אחד מוסיף עניין.", "ניגוד בין חלק עליון לתחתון יוצר מראה מסודר."], sources: [] },
    ],
    boundary: "סטייל הוא העדפה אישית. ההמלצות הן כיוון, לא חוקים.",
  },
  {
    id: "confidence",
    title: "ביטחון ותקשורת",
    subtitle: "שפת גוף, תרגול שיחה, דיבור מול קהל ואתגרים",
    href: "/confidence",
    tipCats: ["confidence"],
    actions: [
      { id: "challenge", title: "אתגר ביטחון אחד קטן", minutes: 5 },
      { id: "win", title: "לרשום הצלחה אחת מהיום", minutes: 2 },
      { id: "practice", title: "דקה אחת של דיבור בקול", minutes: 1 },
    ],
    reminders: [{ title: "לרשום הצלחה מהיום", time: "21:30", days: ALL }],
    education: [
      { id: "self-talk", title: "איך מדברים לעצמך", body: ["כשתופסים את עצמך מבקר/ת את עצמך, שואלים: ״הייתי אומר/ת את זה לחבר טוב?״ ומנסחים מחדש.", "רשימה של לפחות חמש תכונות טובות ודברים טובים שאמרו לך, במקום שרואים, עוזרת."], sources: ["nhsSelfEsteem", "nhsHappier"] },
      { id: "body-language", title: "שפת גוף", body: ["כתפיים לאחור, ראש מעל הכתפיים, קשר עין טבעי ודיבור לא מהיר משדרים ביטחון.", "לא צריך ״להעמיד פנים״. מתרגלים בהדרגה ובמצבים קלים."], sources: ["nhsPosture"] },
      { id: "steps", title: "צעדים קטנים", body: ["ביטחון נבנה מהתנסות: אתגרים קטנים שגדלים בהדרגה.", "אין אישיות ״נכונה״. מופנמות היא לא בעיה שצריך לתקן."], sources: ["nhsSelfEsteem"] },
    ],
    boundary: "בלי שיפוט על אישיות או מראה. מופנמות היא לא בעיה.",
  },
  {
    id: "habits",
    title: "הרגלים ומשמעת",
    subtitle: "מעקב הרגלים, רצפים, יעדים שבועיים ואתגרים",
    href: "/habits",
    tipCats: ["habits"],
    actions: [
      { id: "review", title: "לסמן את ההרגלים של היום", minutes: 1 },
      { id: "plan", title: "לתכנן את מחר בשלושה צעדים", minutes: 3 },
    ],
    reminders: [{ title: "סיכום יום: לסמן הרגלים", time: "21:00", days: ALL }],
    education: [
      { id: "small", title: "להתחיל קטן", body: ["הרגל קטן שמבצעים כל יום עדיף על הרגל גדול שנזנח.", "כדאי לחבר הרגל חדש להרגל קיים: ״אחרי הצחצוח בבוקר, דקה של מתיחות״."], sources: ["nhsOnTop"] },
      { id: "plan", title: "לתכנן ולפרק", body: ["משימה גדולה מפרקים לצעדים קטנים, ומסמנים כל צעד שהושלם.", "רשימה קצרה ומציאותית ליום מורידה לחץ."], sources: ["nhsOnTop"] },
    ],
    boundary: "פספוס יום הוא חלק מהדרך. חוזרים מחר בלי ענישה.",
  },
  {
    id: "products",
    title: "מוצרים והמלצות",
    subtitle: "כל המוצרים במקום אחד: שמורים, ברשותי, רשימת משאלות והשוואה",
    href: "/products",
    tipCats: ["skin", "hairCare", "fragrance"],
    actions: [
      { id: "own", title: "לסמן מוצר שיש לך", minutes: 1 },
      { id: "check", title: "לבדוק תווית לפני קנייה", minutes: 3 },
    ],
    reminders: [],
    education: [
      { id: "verify", title: "איך האפליקציה מטפלת במידע על מוצרים", body: ["רכיבים מגיעים מהתווית שצילמת או ממאגר Open Beauty Facts. מחיר מופיע רק אם הזנת אותו, עם מקום ותאריך.", "האפליקציה לא ממציאה מחירים, רכיבים, זמינות או ביקורות."], sources: [] },
      { id: "test", title: "לפני שמשתמשים במוצר חדש", body: ["מוצר חדש בודקים על אזור קטן כמה ימים.", "מכניסים מוצר חדש אחד בכל פעם."], sources: ["aadTestProducts"] },
    ],
    boundary: "לא ממציא מחירים, רכיבים, זמינות או ביקורות.",
  },
];

export const MODULE_BY_ID = Object.fromEntries(MODULES.map((m) => [m.id, m])) as Record<ModuleId, ModuleDef>;
