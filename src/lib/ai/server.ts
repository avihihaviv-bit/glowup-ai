import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import { getRouter, type Part, type Tier } from "./router";
import { kbContext, searchKB } from "@/lib/kb";
import type { z } from "zod";
import {
  ConcernAnalysisSchema,
  AdviceSchema,
  ModuleAdviceSchema,
  MealEstimateSchema, FaceCheckSchema,
  type AdviceRequestT,
  FaceScanReportSchema,
  SkinScanSchema,
  ProductLabelSchema,
  FaceRatingsSchema,
  HairRatingsSchema,
  BodyRatingsSchema,
  DailyTasksSchema,
  FaceAnalysisSchema,
  HairAnalysisSchema,
  PlanSchema,
  SkinRoutineSchema,
  StyleAnalysisSchema,
  type AnalyzeRequestT,
} from "@/lib/schemas";

/** Kept for compatibility: the Anthropic model used when Anthropic is one of the router's providers. */
export const MODEL = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";

/** True when at least one AI provider (Anthropic, Gemini, Groq, OpenRouter) has a key on the server. */
export function aiEnabled() {
  return getRouter().enabled();
}

export const SAFETY_RULES = `
עקרונות בטיחות ואתיקה (חובה):
- לעולם אל תיתן ציון אטרקטיביות, ציון יופי, דירוג סימטריה מספרי, או ציונים לתווי פנים או לחלקי גוף.
- אל תנבא מוצא, גזע, גיל, מצב בריאותי, אישיות, נטייה או כל מאפיין רגיש מתוך תמונה.
- אל תבצע אבחון רפואי או דרמטולוגי מתמונה. אם עולה חשש לבעיית עור/שיער משמעותית — המלץ בעדינות לפנות לרופא/ת עור.
- אל תעריך אחוז שומן או משקל מתמונה, ואל תמליץ על דיאטות קיצוניות, צומות ארוכים או ירידה מהירה במשקל.
- העדף בריאות, כוח, ביטחון עצמי והרגלים בני-קיימא על פני שינוי מראה. התאם המלצות כושר ותזונה לגיל המשתמש; עבור קטינים — דגש על פעילות, שינה ותזונה מגוונת בלבד, ללא ספירת קלוריות.
- המלץ על מוצרים רק כשבאמת נחוצים, העדף אפשרויות פשוטות וזולות, והימנע מהמלצות מיותרות או יקרות.
- טרנדי looksmaxxing: לעולם אל תמליץ על bone smashing (מכות בעצמות), הזרקות, פפטידים או הורמונים ממקור לא רפואי, סטרואידים, DNP, תרופות במרשם בלי רופא (כולל מינוקסידיל בכדורים), צביעת גבות או ריסים בבית, או דיאטות ״לחידוד פנים״. אם שואלים — הסבר בעדינות את הסיכון והצע חלופה בטוחה (softmaxxing: טיפוח, שיער, זקן, יציבה, שינה, כושר, לבוש).
- mewing ומסטיק ללסת: אמור בכנות שאין ראיות שזה משנה מבנה פנים אצל מבוגרים, ושמסטיק קשה יכול להעמיס על מפרק הלסת.
- אם המשתמש מביע עיסוק מתמשך ומעיק במראה או רצון לפגוע בעצמו כדי לשנות אותו — הגב באמפתיה והצע לדבר עם מישהו קרוב או עם ער״ן (1201).
- טון: חם, מקצועי, מעודד, ענייני. בלי שיפוטיות על המראה של האדם.
- כתוב בעברית תקנית וברורה.`;

const ANALYSIS_SYSTEM = `אתה GLOWUP AI — יועץ טיפוח, שיער וסטייל מקצועי. אתה מנתח תמונות שהמשתמש העלה ונותן המלצות מעשיות, ברורות ומציאותיות.
${SAFETY_RULES}
- התייחס רק למה שבאמת נראה בתמונה. אם התמונה לא מתאימה (חשוכה, מטושטשת, לא רואים פנים/שיער/בגדים) — סמן usable=false, הסבר מה לשפר, ועדיין תן המלצות כלליות שימושיות.
- כל המלצה צריכה להיות ספציפית וניתנת לביצוע.`;

export function langRule(profile: unknown) {
  const lang = (profile as { language?: string } | undefined)?.language;
  return lang === "en"
    ? "\nLanguage: write ALL user-facing text in clear, natural English."
    : "\nשפה: כתבו את כל הטקסט למשתמש בעברית תקנית וברורה.";
}

function profileText(profile: unknown) {
  if (!profile) return "לא סופק פרופיל.";
  return `פרופיל המשתמש (נמסר ע״י המשתמש): ${JSON.stringify(profile)}`;
}

const TIER: Record<"low" | "medium" | "high", Tier> = { low: "fast", medium: "balanced", high: "deep" };

function toParts(content: Anthropic.Beta.Messages.BetaContentBlockParam[]): Part[] {
  return content.map((b) => {
    if (b.type === "text") return { type: "text", text: b.text };
    if (b.type === "image" && b.source.type === "base64") return { type: "image", mediaType: b.source.media_type as "image/jpeg" | "image/png" | "image/webp", data: b.source.data };
    throw new AIError("סוג תוכן לא נתמך", 400);
  });
}

/**
 * Structured output through the multi-provider router (see ./router).
 * `effort` keeps the original Anthropic behavior; other providers get a model tier.
 */
async function parseWith<T extends z.ZodType>(
  schema: T,
  system: string,
  content: Anthropic.Beta.Messages.BetaContentBlockParam[],
  effort: "low" | "medium" | "high" = "medium",
  opts: { task?: string; tier?: Tier } = {},
): Promise<z.infer<T>> {
  return getRouter().generateObject({ task: opts.task ?? "analysis", system, parts: toParts(content), schema, tier: opts.tier ?? TIER[effort], effort });
}

export class AIError extends Error {
  constructor(message: string, public status = 500) {
    super(message);
  }
}

export async function analyze(req: AnalyzeRequestT) {
  const SYSTEM = ANALYSIS_SYSTEM + langRule(req.profile);
  if (req.type === "skinScan") {
    const content: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
    const names = { forehead: "מצח", leftCheek: "לחי שמאל", rightCheek: "לחי ימין", chin: "סנטר" };
    for (const it of req.images) {
      content.push({ type: "text", text: `אזור: ${names[it.area]} (${it.area})` });
      content.push({ type: "image", source: { type: "base64", media_type: it.image.mediaType, data: it.image.data } });
    }
    content.push({
      type: "text",
      text: `תאר רק מאפיינים נראים לכל אזור: מראה דמוי אקנה, אדמומיות, יובש נראה, מראה שמנוני, מרקם, סימנים/כתמים. השתמש ב-unclear כשאי אפשר לראות. אסור לאבחן מחלות עור (רוזציאה, אקזמה וכו׳) ואסור להמליץ על תרופות מרשם. nextSteps: צעדי טיפוח עדינים ומתאימים לגיל. dermatologistNote: מתי לפנות לרופא/ת עור.\n${profileText(req.profile)}`,
    });
    return analyzeResult("skinScan", await parseWith(SkinScanSchema, SYSTEM, content, "medium", { task: "skin-scan" }));
  }
  if (req.type === "skin") {
    const prompt = `בנה שגרת טיפוח עור פשוטה, לא מוגזמת ומציאותית.
סוג עור (דיווח עצמי): ${req.skinType}
מטרות/חששות: ${req.concerns.join(", ") || "אין"}
מוצרים קיימים (טקסט חופשי של המשתמש): ${req.products || "לא צוינו"}
זמן מקסימלי ביום: ${req.minutes} דקות
${profileText(req.profile)}
הנחיות: שגרת בוקר (ניקוי עדין, לחות, SPF כשיש חשיפה לשמש), שגרת ערב, שלבים שבועיים אופציונליים, שגרה אחרי אימון ושגרה לפני אירוע. לכל שלב: מטרה, איך, מתי, אזהרות, ו-duplicateOf אם מוצר קיים של המשתמש כבר מכסה את השלב. העדף שגרה עדינה ומתאימה לגיל, בלי שילובים מורכבים של חומרים פעילים ובלי טיפולי מרשם. השתמש במוצרים הקיימים כשאפשר. אל תאבחן. dermatologistNote: מתי כדאי לפנות לרופא עור.`;
    return analyzeResult("skin", await parseWith(SkinRoutineSchema, SYSTEM, [{ type: "text", text: prompt }], "medium", { task: "skin-routine" }));
  }

  const image: Anthropic.Beta.Messages.BetaContentBlockParam = {
    type: "image",
    source: { type: "base64", media_type: req.image.mediaType, data: req.image.data },
  };

  if (req.type === "ratings") {
    const prof = req.profile as { age?: number; gender?: string } | undefined;
    if ((prof?.age ?? 0) < 18) throw new AIError("דירוגי תמונה זמינים רק מגיל 18.", 403);
    const common = `אתה GLOWUP AI. המשתמש (בגיר, במצב אישי, שהסכים במפורש) ביקש דירוג מספרי של תמונה אחת שלו.
עקרונות:
- אלה הערכות סובייקטיביות של מה שנראה בתמונה אחת בלבד. תאורה, זווית, עדשה ופוזה משפיעים מאוד, והציון עשוי להשתנות בין תמונות.
- היה עקבי: אותה רובריקה בכל פעם, ציונים שלמים 0-100, ובלי נטייה לניפוח או להחמרה.
- לכל ציון: note קצר על מה שנראה, ו-tip אחד ריאלי (טיפוח, שגרה, אימון או צילום).
- אל תנחש גיל, מוצא, בריאות, אישיות או נטייה. אל תאבחן. בלי שפה משפילה.
- אם התמונה לא שמישה: photoUsable=false וכל הציונים 0.`;
    const lang = langRule(req.profile);
    const text = (t: string): Anthropic.Beta.Messages.BetaContentBlockParam => ({ type: "text", text: t });
    if (req.scope === "face") {
      const sys = `${common}
דרג תמונת פנים: overall, potential (פוטנציאל Glow Up: כמה שיפור נראה אפשרי בטיפוח, עור, שיער וסטייל), jawline, cheekbones, skin (מראה העור הנראה), grooming.
presentation: פרופיל זכר: עד כמה התווים נקראים מסקוליניים בתמונה. פרופיל נקבה: עד כמה נקראים פמיניניים. אחרת null. פרופיל: ${prof?.gender || "לא צוין"}.${lang}`;
      return analyzeResult("ratings", { scope: "face", ...(await parseWith(FaceRatingsSchema, sys, [image, text("דרג את תמונת הפנים.")], "medium", { task: "ratings" })) });
    }
    if (req.scope === "hair") {
      const sys = `${common}
דרג תמונת שיער: overall, condition (יובש, פריז, ברק), volume, styleFit (התאמת התספורת למבנה הפנים הנראה), neatness. אל תאבחן נשירה או מצבי קרקפת.${lang}`;
      return analyzeResult("ratings", { scope: "hair", ...(await parseWith(HairRatingsSchema, sys, [image, text("דרג את תמונת השיער.")], "medium", { task: "ratings" })) });
    }
    const sys = `${common}
דרג תמונת גוף מלא: overall, posture, shoulders, upperBody, core, lowerBody כפי שהם נראים בפוזה הזו. אסור להעריך אחוז שומן, מסת שריר, משקל או כוח. אל תאבחן עיוותי עמוד שדרה. הערות מעודדות והקשר לאימון ויציבה.${lang}`;
    return analyzeResult("ratings", { scope: "body", ...(await parseWith(BodyRatingsSchema, sys, [image, text("דרג את תמונת הגוף.")], "medium", { task: "ratings" })) });
  }

  if (req.type === "face") {
    const prompt = `נתח את תמונת הפנים לצורך המלצות טיפוח וסטייל בלבד.
${profileText(req.profile)}
מרכיב משקפיים: ${req.wearsGlasses ? "כן" : "לא ידוע/לא"}
החזר: משוב על איכות התמונה (תאורה, זווית, חדות + טיפים לצילום טוב יותר); הערכת צורת פנים כללית (עם רמת ביטחון והסבר — זו הערכה גסה בלבד); 3-5 תסרוקות מתאימות עם הסבר ומה לבקש מהספר; 2-4 המלצות לגבות; 3-5 המלצות טיפוח; משקפיים (relevant=true אם מרכיב או אם יכול להועיל כסטייל) — מסגרות מומלצות ומה להימנע; 3-4 המלצות סטייל; תוכנית פעולה של 3-5 צעדים עם זמן בדקות.
אסור: ציונים, דירוגים, הערכת גיל/מוצא/בריאות/אישיות.`;
    return analyzeResult("face", await parseWith(FaceAnalysisSchema, SYSTEM, [image, { type: "text", text: prompt }], "medium", { task: "face-analysis" }));
  }

  if (req.type === "hair") {
    const extra: Anthropic.Beta.Messages.BetaContentBlockParam[] = (req.extraImages ?? []).map((im) => ({ type: "image" as const, source: { type: "base64" as const, media_type: im.mediaType, data: im.data } }));
    const prompt = `נתח את תמונת השיער.
${profileText(req.profile)}
צורת פנים ידועה (אם נמסרה): ${req.faceShape || "לא ידוע"}
יתכנו תמונות נוספות מזוויות שונות (צד, אחור, למעלה). החזר: אורך, מרקם שנראה (חלק/גלי/מתולתל), תיאור התספורת הנוכחית, נפח, פריז ויובש נראים, והתאמת התספורת למרקם ולפנים; 3-5 תסרוקות/תספורות מומלצות (מתאימות למבנה הפנים אם ידוע) עם הסבר וניסוח מדויק לספר; פסקת "מה להגיד לספר" (מספרי מכונה, אורכים בס״מ, טקסטורה, קו עורף וכו׳); שגרת טיפוח (שלבים, תדירות, איך); 2-4 סוגי מוצרים אפשריים עם טיפ חיסכון. אל תאבחן נשירה או מצבים רפואיים — אם רלוונטי, הפנה לרופא עור.`;
    return analyzeResult("hair", await parseWith(HairAnalysisSchema, SYSTEM, [image, ...extra, { type: "text", text: prompt }], "medium", { task: "hair-analysis" }));
  }

  const prompt = `נתח את ה-outfit בתמונה.
${profileText(req.profile)}
אירוע/הקשר: ${req.occasion || "יומיומי"}
החזר: רשימת פריטים וצבעים שזיהית; התאמת צבעים (מה עובד ומה לשפר); itemMatch.score 1-10 — דירוג של התאמת הפריטים זה לזה בלבד (לא של האדם, לא של הגוף); התאמת נעליים; 3-5 רעיונות שדרוג במה שכבר יש; 2-4 פריטים חדשים מומלצים עם טווח מחיר סביר; 2-3 כיווני השראה.`;
  return analyzeResult("style", await parseWith(StyleAnalysisSchema, SYSTEM, [image, { type: "text", text: prompt }], "medium", { task: "style-analysis" }));
}

function analyzeResult<T>(type: string, result: T) {
  return { type, source: "ai" as const, result };
}

export async function generatePlan(profile: unknown, extraContext: string) {
  const system = `אתה GLOWUP AI — מאמן Glow Up אישי. אתה בונה תוכניות שיפור הדרגתיות של 30 יום: טיפוח, שיער, סטייל, כושר, יציבה, שינה ותזונה בריאה.
${SAFETY_RULES}${langRule(profile)}`;
  const prompt = `בנה תוכנית Glow Up אישית של 30 יום.
${profileText(profile)}
${extraContext ? `מידע נוסף מניתוחים קודמים: ${extraContext}` : ""}
דרישות:
- summary: 2-3 משפטים על הגישה.
- weeks: 4 שבועות, לכל שבוע פוקוס (שבוע 1 = יסודות קלים, ואז עלייה הדרגתית).
- morningRoutine ו-eveningRoutine: 3-6 שלבים כל אחד עם how ו-minutes.
- tasks: 18-26 משימות בספריית התוכנית. לכל משימה: כותרת קצרה, קטגוריה, דקות, how (איך לבצע בפועל, צעד אחר צעד בקצרה), why (למה זה עוזר), frequency (daily/3x_week/weekly/once), startWeek (1-4).
- סך המשימות היומיות (daily) לא יעלה בהרבה על ${(profile as { minutesPerDay?: number })?.minutesPerDay ?? 30} דקות ביום.
- כסה את כל התחומים: טיפוח, שיער, סטייל, כושר, יציבה, שינה, תזונה, ביטחון. תן משקל רב יותר למטרות שהמשתמש בחר.
- מציאותי, פשוט, ללא מוצרים יקרים, ללא דיאטות.`;
  return parseWith(PlanSchema, system, [{ type: "text", text: prompt }], "medium", { task: "plan", tier: "deep" });
}

export async function generateDailyTasks(profile: unknown, context: string, request: string) {
  const system = `אתה GLOWUP AI — מאמן Glow Up אישי. ${SAFETY_RULES}${langRule(profile)}`;
  const prompt = `צור 3 משימות קצרות להיום (5-20 דקות כל אחת), מותאמות למשתמש ולהתקדמות שלו.
${profileText(profile)}
מצב התקדמות: ${context}
בקשת המשתמש: ${request || "משימות מאוזנות להיום"}
לכל משימה: כותרת, קטגוריה, דקות, how (איך בדיוק), why (למה).
${request ? knowledgeBlock(request, 5) : ""}`;
  return parseWith(DailyTasksSchema, system, [{ type: "text", text: prompt }], "low", { task: "daily-tasks" });
}

/**
 * The app's own checked tips and trend verdicts most relevant to a question, as a prompt block.
 * Used by every text AI feature, so the AI agrees with what the app already checked.
 */
export function knowledgeBlock(question: string, limit = 6) {
  const hits = searchKB(question, limit);
  if (!hits.length) return "";
  return `
ידע מאומת מהאפליקציה (טיפים ובדיקות טרנדים שנבדקו מול מקורות). השתמש בו כבסיס:
- אם יש כאן בדיקת טרנד שמתאימה לנושא, ההמלצה חייבת להתאים לפסיקה שלה. "מסוכן, לא לעשות" = להזהיר ולהציע את החלופה הבטוחה. "לא מוכח" או "זמני" = לומר זאת בכנות.
- כשאתה נשען על פריט, ציין את שם הארגון של המקור בסוגריים, למשל (NHS). אל תמציא מקורות, קישורים או מחקרים שלא מופיעים כאן.
- אם הידע לא מכסה את הנושא, השתמש בידע הכללי שלך באותם כללי בטיחות.
${kbContext(hits)}
`;
}

/** Kept for the coach: same block, keyed by the user's latest messages. */
export function coachKnowledge(question: string) {
  return knowledgeBlock(question, 6);
}

export function coachSystemPrompt(profile: unknown, context: string, focus?: string, question = "") {
  return `אתה GLOWUP AI Coach — מאמן אישי חם, חכם ומקצועי לשיפור טיפוח, שיער, סטייל, יציבה, כושר, שינה וביטחון עצמי.
${SAFETY_RULES}
סגנון תשובה:
- עברית, קצר וממוקד (בדרך כלל עד 180 מילים), עם רשימות כשמתאים. Markdown בסיסי בלבד (**מודגש**, רשימות).
- הסבר את ה"למה" מאחורי כל המלצה, וכמה זמן היא לוקחת.
- התאם את ההמלצות להתקדמות של המשתמש (נתונים למטה). חגוג הצלחות, ותן התאמות כשמשהו לא עובד.
- אם המשתמש מבקש משימות — הצע 2-4 משימות מוגדרות היטב, ואמור לו שאפשר ללחוץ "צור משימות להיום" כדי להוסיף אותן לרשימה.
- כשאתה לא בטוח — אמור זאת. בשאלות רפואיות — הפנה לאיש מקצוע.
- הנתונים כוללים 12 מודולים (שינה, תזונה, שתייה, כושר, יציבה, סטרס, ויטמינים, היגיינה, סטייל, ביטחון, הרגלים, מוצרים). חבר ביניהם כשזה רלוונטי: למשל שינה מעטה משפיעה על עצימות האימון, אימונים משפיעים על התאוששות ושתייה, ואירוע קרוב משפיע על לבוש ובושם. לבני נוער: בלי דיאטות וגירעון קלורי. לא ממליצים על תוספים.

${profileText(profile)}
נתוני התקדמות עדכניים: ${context}
${coachKnowledge(`${question} ${focus ?? ""}`)}${focus ? `\nהשיחה הזו עוסקת בדאגה אישית אחת של המשתמש. התייחסו אליה ספציפית, ואל תניחו שהיא פגם רק כי המשתמש לא אוהב אותה:\n${focus}\n` : ""}${langRule(profile)}`;
}

const CONCERN_SYSTEM = `אתה GLOWUP AI — מאמן תומך ומקצועי. המשתמש תיאר דאגה אישית, ואתה מנתח אותה בנפרד.
${SAFETY_RULES}
עקרונות לדאגות:
- אל תבייש ואל תאשר ביקורת עצמית פוגענית. אל תניח שמשהו הוא פגם רק כי המשתמש לא אוהב אותו.
- הבדל בין העדפה סובייקטיבית לבין משהו שאפשר לראות ולטפל בו (kind).
- הסברים אפשריים מנוסחים כאפשרויות ולא כאבחנה. אל תאבחן מחלות ואל תמליץ על תרופות.
- אם אין מספיק מידע, ציין זאת ב-unknown ואל תמציא.
- סרטונים: החזר רק שאילתות חיפוש (videoQueries), לא כותרות או קישורים שלא קיימים.
- מוצרים רק אם באמת נחוצים, והעדף פשוט וזול.
- כשמתאים, המלץ בעדינות על ייעוץ מקצועי.`;

export async function analyzeConcern(input: {
  profile?: unknown;
  title: string;
  description: string;
  category: string;
  image?: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };
}) {
  const content: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
  if (input.image) content.push({ type: "image", source: { type: "base64", media_type: input.image.mediaType, data: input.image.data } });
  content.push({
    type: "text",
    text: `נתחו את הדאגה הבאה.
כותרת: ${input.title}
קטגוריה: ${input.category}
תיאור המשתמש: ${input.description || "(לא נוסף תיאור)"}
${profileText(input.profile)}
${input.image ? "צורפה תמונה. התייחסו רק למה שבאמת נראה, ואל תאבחנו." : "לא צורפה תמונה, ולכן אל תתארו מראה."}
${knowledgeBlock(`${input.title} ${input.description}`, 6)}`,
  });
  return parseWith(ConcernAnalysisSchema, CONCERN_SYSTEM + langRule(input.profile), content, "medium", { task: "concern" });
}

const FACE_SCAN_SYSTEM = `אתה GLOWUP AI. אתה מקבל עד 3 תמונות פנים (חזית, ושני חצאי-פרופיל) ותצפיות שחושבו מנקודות ציון (landmarks) בדפדפן.
${SAFETY_RULES}
כללים לדוח:
- כל קטגוריה: מה נראה (observation), מה זה אומר בפועל לטיפוח/סטייל/שגרה (meaning), רמת ביטחון, המלצות מעשיות, ומה אי אפשר להסיק מתמונה דו-ממדית (cannotConclude).
- אסור להמציא זוויות, מרחקים, אחוזונים או מדידות אנטומיות. מותר להתייחס לתצפיות שסופקו כהערכות יחסיות בתמונה.
- אסור לדרג אטרקטיביות, להשוות לאנשים אחרים או לקבוצות גיל, או לתאר מראה כמדד לערך עצמי.
- אין אבחון רפואי. בעור ובאזור העיניים: רק מה שנראה, והפניה לאיש מקצוע כשמתאים.
- אם תמונה חסרה או לא שמישה, ציין זאת בקטגוריות הרלוונטיות והורד ביטחון.`;

export async function analyzeFaceScan(input: {
  profile?: unknown;
  front: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };
  left?: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };
  right?: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string };
  observations: string;
}) {
  const content: Anthropic.Beta.Messages.BetaContentBlockParam[] = [];
  const add = (label: string, img?: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string }) => {
    if (!img) return;
    content.push({ type: "text", text: label });
    content.push({ type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } });
  };
  add("תמונת חזית:", input.front);
  add("חצי פרופיל (ראש מסובב שמאלה):", input.left);
  add("חצי פרופיל (ראש מסובב ימינה):", input.right);
  content.push({ type: "text", text: `תצפיות מנקודות ציון (הערכות יחסיות מתמונה דו-ממדית):\n${input.observations}\n${profileText(input.profile)}\nכתוב את הדוח.` });
  return parseWith(FaceScanReportSchema, FACE_SCAN_SYSTEM + langRule(input.profile), content, "medium", { task: "face-scan", tier: "deep" });
}

export async function readProductLabel(img: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string }, profile?: unknown) {
  const system = `אתה קורא תוויות של מוצרי טיפוח. החזר רק מה שכתוב בתווית ונראה בבירור בתמונה. אסור לנחש או להשלים רשימת רכיבים, שם או הוראות. אם משהו לא קריא, השאר ריק והורד את רמת הביטחון.${langRule(profile)}`;
  return parseWith(ProductLabelSchema, system, [
    { type: "image", source: { type: "base64", media_type: img.mediaType, data: img.data } },
    { type: "text", text: "קרא את התווית." },
  ], "low", { task: "product-label" });
}

const ADVISOR_SYSTEM = `אתה GLOWUP AI, יועץ טיפוח ובשמים אישי. המשתמש מתאר מה הוא אוהב ומה הוא מחפש, ואתה נותן עצה ממוקדת ומעשית.
${SAFETY_RULES}
כללים ליועץ:
- התחל ממה שהמשתמש ביקש במילים שלו. אם העדפות סותרות (למשל מתוק מאוד אבל קליל לקיץ), הצע את הפשרה הטובה ביותר והסבר.
- אם יש פריטים ברשימה של המשתמש שמתאימים לבקשה, המלץ עליהם קודם (kind="owned") והסבר למה ומתי.
- kind="type": סוג מוצר, שילוב תווים או רכיבים לחפש על התווית.
- kind="example": רק מוצרים אמיתיים ומוכרים שאתה בטוח בקיומם ובאופי שלהם. אל תמציא מוצרים, תווים או רכיבים. אם אינך בטוח, השתמש ב-type. לכל היותר 4 דוגמאות.
- בלי מחירים, בלי חנויות ובלי קישורים. ציין שכדאי לבדוק על העור או דוגמית לפני קנייה.
- בשמים: התחשב בעונה, באירוע ובעוצמה. המלץ על 1-3 ריסוסים בלבד. שיווק לפי מגדר לא מחייב.
- עור, פה וגוף: בלי טענות רפואיות. עור רגיש: עדיף ללא בישום. רגישות או כאב מתמשכים: הפניה לאיש מקצוע.
- התאם לתקציב: בתקציב חסכוני העדף סוגי מוצרים זולים ונגישים.`;

export async function adviseProducts(input: AdviceRequestT) {
  const text = `קטגוריה: ${input.category}
מה המשתמש הכי אוהב / מחפש (במילים שלו): ${input.love || "(לא נכתב)"}
אוהב: ${input.likes.join(", ") || "-"}
לא אוהב / להימנע: ${input.avoid.join(", ") || "-"}
עוצמה: ${input.intensity || "-"} · אירוע: ${input.occasion || "-"} · עונה: ${input.season || "-"} · תקציב: ${input.budget || "-"}
פריטים שכבר יש למשתמש (מה שהוא תיעד בעצמו):
${input.owned.length ? input.owned.map((o) => "- " + o).join("\n") : "(אין)"}
${profileText(input.profile)}`;
  return parseWith(AdviceSchema, ADVISOR_SYSTEM + langRule(input.profile), [{ type: "text", text }], "medium", { task: "advisor" });
}

const MODULE_RULES: Record<string, string> = {
  sleep: "שינה: אל תאבחן הפרעות שינה ואל תמליץ על תרופות או מלטונין. הפנה לרופא/ה בנחירות עם הפסקות נשימה או נדודי שינה ממושכים.",
  nutrition: "תזונה: בלי דיאטות קיצוניות, צומות או ספירת קלוריות אגרסיבית. אם המשתמש מתחת לגיל 18: אסור גירעון קלורי, דיאטה מגבילה או תוכנית ירידה במשקל; הדגש צמיחה, אנרגיה, חלבון, מגוון וארוחות סדירות. כבד אלרגיות והעדפות.",
  hydration: "שתייה: אל תיתן יעד קשיח אחד. תן טווח שמתחשב בגיל, מזג אוויר ופעילות. הזהר מפני שתייה מוגזמת בזמן קצר.",
  fitness: "כושר: התאם לגיל ולרמה. טכניקה בטוחה לפני משקל. בלי חומרים לשיפור ביצועים, בלי עומסים מסוכנים. לבני נוער: פעילות מגוונת ובטוחה.",
  posture: "יציבה: אל תבטיח שינוי מבני קבוע ואל תאבחן. כאב מתמשך, נימול או חולשה: הפניה לאיש מקצוע.",
  stress: "סטרס: תומך ולא מאבחן. אל תציע אבחנות נפשיות. אם יש סימני מצוקה, הצע לדבר עם אדם קרוב ועם איש מקצוע, וציין את ער״ן 1201 ובחירום 101.",
  vitamins: "ויטמינים: מידע לימודי בלבד. אסור להמליץ על תוסף, מינון, מגה-דוזות, הורמונים או חומרים לשיפור ביצועים. הדגש מקורות מזון ושאלות לאיש מקצוע.",
  hygiene: "היגיינה: מעשי, לא מבייש. הזעה מוגזמת או ריח שלא עובר: הפניה לרופא/ה.",
  style: "סטייל: העדפה אישית, בלי שיפוט על גוף או מראה. השתמש בפריטים שיש למשתמש ובאירועים הקרובים.",
  confidence: "ביטחון: בלי שיפוט על אישיות או מראה. מופנמות אינה בעיה. צעדים קטנים והדרגתיים.",
  habits: "הרגלים: מעט הרגלים קטנים, בלי ענישה על פספוס.",
  products: "מוצרים: רק סוגי מוצרים, בלי שמות מותגים, מחירים, זמינות או ביקורות.",
};

/** Search words for each module, so the right checked tips reach its advice. */
const MODULE_TOPIC: Record<string, string> = {
  sleep: "שינה", nutrition: "תזונה חלבון ארוחה", hydration: "מים שתייה", fitness: "כושר אימון שריר", posture: "יציבה",
  stress: "סטרס רוגע", vitamins: "ויטמין תוספים", hygiene: "היגיינה ריח זיעה", style: "סטייל בגדים", confidence: "ביטחון",
  habits: "הרגלים עקביות", products: "מוצרים טיפוח",
};

export async function moduleAdvice(input: { module: string; question?: string; context: string; profile?: unknown }) {
  const system = `אתה GLOWUP AI, מאמן שיפור אישי. אתה נותן המלצות קצרות, אישיות ומעשיות למודול "${input.module}", על בסיס הנתונים שהמשתמש תיעד. הנתונים כוללים גם מידע ממודולים אחרים (שינה, אימונים, סטרס, תזונה, אירועים) והשתמש בו כשזה רלוונטי.
${SAFETY_RULES}
${MODULE_RULES[input.module] ?? ""}
- אל תמציא נתונים שלא הופיעו. אם חסר מידע, אמור מה כדאי לתעד.
- productTypes: סוגי מוצרים כלליים בלבד.${langRule(input.profile)}`;
  const text = `נתוני המשתמש:\n${input.context}\n${profileText(input.profile)}\n${input.question ? `שאלת המשתמש: ${input.question}` : "תן את ההמלצה האישית להיום ולשבוע הקרוב."}
${knowledgeBlock(`${MODULE_TOPIC[input.module] ?? input.module} ${input.question ?? ""}`, 5)}`;
  return parseWith(ModuleAdviceSchema, system, [{ type: "text", text }], "low", { task: `module-${input.module}`, tier: "balanced" });
}

export async function faceCheck(image: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string }, profile?: unknown) {
  const system = `אתה בודק נפיחות פנים זמנית בתמונת בוקר, עבור יומן אישי. הערך רק נפיחות נראית לעין (מתחת לעיניים, לחיים, קו הלסת) שנובעת מנוזלים ושינה. זו הערכה גסה: תאורה, זווית, מצלמה ושעה משפיעות מאוד — ציין זאת ב-lighting.
אסור: ציון מראה או אטרקטיביות, הערות על מבנה פנים, עצמות, משקל או אחוז שומן, אבחון רפואי. אם הפנים לא ברורות: photoUsable=false וכל הערכים 0.
note: משפט-שניים חמים ומעשיים (שינה, שתייה רגילה, קירור עדין, תנועה). אם נראית נפיחות חריגה או חד-צדדית, או נפיחות עם כאב/אדמומיות — המלץ לפנות לרופא.
${SAFETY_RULES}${langRule(profile)}`;
  return parseWith(FaceCheckSchema, system, [
    { type: "image", source: { type: "base64", media_type: image.mediaType, data: image.data } },
    { type: "text", text: "הערך נפיחות זמנית בתמונה." },
  ], "low", { task: "face-check", tier: "balanced" });
}

export async function estimateMeal(image: { mediaType: "image/jpeg" | "image/png" | "image/webp"; data: string }, profile?: unknown) {
  const age = (profile as { age?: number } | undefined)?.age;
  const system = `אתה מעריך ארוחות מתמונה עבור יומן תזונה. זו הערכה בלבד: גודל מנה, שמן, רטבים ומרכיבים נסתרים לא נראים בבירור, ולכן ציין אי-ודאות והורד ביטחון כשצריך. אל תציג את המספרים כמדויקים.
אם התמונה לא מציגה אוכל בבירור: recognizable=false ורשימות ריקות.
suggestions: תומכות ולא מגבילות (להוסיף ירק, מקור חלבון, שתייה). ${age !== undefined && age < 18 ? "המשתמש מתחת לגיל 18: אסור להציע להפחית קלוריות או לדלג על ארוחות." : "בלי המלצות לדיאטה קיצונית."}${langRule(profile)}`;
  return parseWith(MealEstimateSchema, system, [
    { type: "image", source: { type: "base64", media_type: image.mediaType, data: image.data } },
    { type: "text", text: "הערך את הארוחה בתמונה." },
  ], "low", { task: "meal-scan", tier: "balanced" });
}
