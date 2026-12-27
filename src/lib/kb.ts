/**
 * Search over the app's own checked knowledge: the tip library and the trend checks.
 * Pure and dependency-free, so it runs in the browser (demo coach) and on the server (grounding the AI coach).
 */
import { TIPS, TIP_CATEGORY, EVIDENCE_LABEL, type Tip } from "@/data/tips";
import { TRENDS, VERDICT, type TrendItem } from "@/data/trends";
import { SOURCES, type SourceKey } from "@/data/sources";

export type KBHit =
  | { kind: "tip"; id: string; score: number; tip: Tip }
  | { kind: "trend"; id: string; score: number; trend: TrendItem };

/** Words that tie Hebrew questions to English titles in the data and back. Each group is one meaning. */
const SYNONYMS: string[][] = [
  ["טסטוסטרון", "testosterone", "הורמון", "הורמונים", "בוסטר", "booster"],
  ["שריר", "שרירים", "מסה", "muscle", "bulk", "גדול", "להתנפח"],
  ["גב", "כתפיים", "כתף", "v shape", "vshape", "רחב", "lat", "pulldown", "מתח"],
  ["נפיחות", "נפוח", "בטן", "debloat", "bloat", "בלואט"],
  ["לסת", "jawline", "jaw", "סנטר", "mewing", "מיואינג", "מסטיק"],
  ["שינה", "לישון", "עייף", "עייפות", "sleep"],
  ["עור", "פנים", "skin", "acne", "אקנה", "פצעון", "פצעונים", "פצע"],
  ["שיער", "קרקפת", "hair", "נשירה", "התקרחות", "תספורת"],
  ["ריח", "בושם", "דאודורנט", "זיעה", "fragrance"],
  ["יציבה", "posture", "גב תחתון", "צוואר"],
  ["כושר", "אימון", "אימונים", "חדר כושר", "gym", "workout", "כוח"],
  ["תזונה", "אוכל", "ארוחה", "מאכלים", "חלבון", "protein", "diet", "דיאטה"],
  ["שומן", "לרדת", "חיטוב", "הרזיה", "fat", "אתלטי"],
  ["שיניים", "הלבנה", "נשימה", "ריח מהפה", "teeth"],
  ["ביטחון", "ביטחון עצמי", "בטוח", "confidence", "חרדה"],
  ["looksmax", "looksmaxxing", "לוקסמקס", "softmax", "softmaxxing", "סופטמקס", "glow up", "גלואפ", "גלו אפ"],
  ["סטרואידים", "steroids", "sarms", "פפטידים", "peptides"],
  ["רוזמרין", "rosemary"],
  ["קולגן", "collagen"],
  ["ויטמין", "ויטמינים", "תוסף", "תוספים", "vitamin", "supplement"],
  ["זקן", "beard", "גילוח", "shave", "מינוקסידיל", "minoxidil"],
  ["בוקר", "morning", "שגרת בוקר"],
  ["מים", "שתייה", "water", "hydration"],
  ["סטרס", "לחץ", "stress", "רוגע"],
];

const STOP = new Set(
  "של את על עם זה זו מה איך למה כמה יש אין אני אתה את אנחנו הם לי לך שלי שלך גם או אם כי רק יותר פחות מאוד הכי טוב טובים טובה כדאי צריך רוצה אפשר עושים לעשות להעלות לשפר לקבל לבנות לעזור עובד עובדת עובדים האם באמת מהר משהו דבר דברים תן תני תגיד ממליץ המלצה טיפ טיפים the a an to of and or is are for how what why do i my can does work best".split(" "),
);
const PREFIXES = ["ו", "ה", "ב", "ל", "מ", "ש", "כ"];

export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[״"׳'`]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Tokens of a query, with one leading Hebrew prefix letter also tried off (״בשינה״ → ״שינה״). */
export function tokens(q: string): string[] {
  const out = new Set<string>();
  for (const w of normalize(q).split(" ")) {
    if (w.length < 2 || STOP.has(w)) continue;
    out.add(w);
    if (w.length > 3 && PREFIXES.includes(w[0])) out.add(w.slice(1));
    if (w.length > 4 && PREFIXES.includes(w[0]) && PREFIXES.includes(w[1])) out.add(w.slice(2));
  }
  return [...out];
}

/** Query tokens plus the members of any synonym group they touch. Synonyms weigh less than the user's own words. */
function expand(q: string): { term: string; w: number }[] {
  const toks = tokens(q);
  const norm = ` ${normalize(q)} `;
  const terms = new Map<string, number>();
  for (const t of toks) terms.set(t, 1);
  for (const group of SYNONYMS) {
    const hit = group.some((g) => (g.includes(" ") ? norm.includes(` ${g} `) : toks.includes(g)));
    if (hit) for (const g of group) if (!terms.has(g)) terms.set(g, 0.6);
  }
  return [...terms].map(([term, w]) => ({ term, w }));
}

interface Doc {
  hit: Omit<KBHit, "score">;
  title: string;
  /** Category and subcategory: weighs between title and body. */
  topic: string;
  body: string;
  boost: number;
}

let DOCS: Doc[] | null = null;
function docs(): Doc[] {
  if (DOCS) return DOCS;
  const tipDocs: Doc[] = TIPS.filter((t) => !t.outing).map((tip) => ({
    hit: { kind: "tip", id: tip.id, tip },
    title: normalize(tip.title),
    topic: normalize(`${TIP_CATEGORY[tip.category] ?? ""} ${tip.category} ${tip.subcategory}`),
    body: normalize(`${tip.description} ${tip.warning ?? ""}`),
    boost: tip.importance === "high" ? 1.15 : tip.evidence === "evidence" ? 1.05 : 1,
  }));
  const trendDocs: Doc[] = TRENDS.map((trend) => ({
    hit: { kind: "trend", id: trend.id, trend },
    title: normalize(trend.title),
    topic: normalize(trend.scene ?? ""),
    body: normalize(`${trend.claim} ${trend.why} ${trend.how.join(" ")} ${trend.scene ?? ""}`),
    // Trend checks answer "does X work?" questions directly, so they rank slightly higher.
    boost: 1.2,
  }));
  DOCS = [...trendDocs, ...tipDocs];
  return DOCS;
}

/** Words that look like prefix + term but mean something else (״מגבות״ is towels, not ״גבות״ eyebrows). */
const FALSE_FRIENDS: Record<string, string[]> = { גבות: ["מגבות", "מגבת"], גב: ["מגב"], עור: ["בעורף"], ריח: ["בריח"] };

/** Long terms match inside words (״שינה״ in ״בשינה״). Short ones (״גב״) only as a whole word, maybe with a prefix letter, so they skip ״גבות״. */
function has(text: string, term: string) {
  const ff = FALSE_FRIENDS[term];
  if (ff) text = ff.reduce((t, w) => t.split(w).join(" "), text);
  if (term.length > 4 || term.includes(" ")) return text.includes(term);
  const padded = ` ${text} `;
  // Up to 4 letters: the word must start with it (after at most one prefix letter); short ones must be the whole word.
  const end = term.length <= 3 ? " " : "";
  return padded.includes(` ${term}${end}`) || PREFIXES.some((p) => padded.includes(` ${p}${term}${end}`));
}

/** Rarer words say more about what was asked (״רוזמרין״ beats ״שמן״). */
const IDF = new Map<string, number>();
function idf(term: string) {
  let v = IDF.get(term);
  if (v === undefined) {
    const all = docs();
    const df = all.filter((d) => has(d.title, term) || has(d.topic, term) || has(d.body, term)).length;
    v = Math.log(1 + all.length / (1 + df));
    IDF.set(term, v);
  }
  return v;
}

/** Best matching tips and trend checks for a free-text question. */
export function searchKB(query: string, limit = 6): KBHit[] {
  const terms = expand(query);
  if (!terms.length) return [];
  const scored: KBHit[] = [];
  for (const d of docs()) {
    let s = 0;
    for (const { term, w } of terms) {
      if (has(d.title, term)) s += 3 * w * idf(term);
      else if (has(d.topic, term)) s += 2 * w * idf(term);
      else if (has(d.body, term)) s += 1 * w * idf(term);
    }
    if (s > 0) scored.push({ ...(d.hit as KBHit), score: s * d.boost });
  }
  scored.sort((a, b) => b.score - a.score);
  // Keep the answer focused: drop weak tail hits far below the best one.
  const top = scored[0]?.score ?? 0;
  return scored.filter((h) => h.score >= top * 0.35).slice(0, limit);
}

function src(key?: SourceKey) {
  const s = key ? SOURCES[key] : undefined;
  return s ? { org: s.org, url: s.url } : undefined;
}

/** Compact text for the AI coach's system prompt. Numbered so the model can refer to them. */
export function kbContext(hits: KBHit[]): string {
  return hits
    .map((h, i) => {
      if (h.kind === "trend") {
        const t = h.trend;
        const s = src(t.source);
        return `[${i + 1}] בדיקת טרנד: ${t.title} — פסיקה: ${VERDICT[t.verdict].label}. ${t.why} איך נכון: ${t.how.join("; ")}.${t.warning ? ` אזהרה: ${t.warning}` : ""}${s ? ` מקור: ${s.org}` : ""}`;
      }
      const t = h.tip;
      const s = src(t.source);
      return `[${i + 1}] טיפ (${TIP_CATEGORY[t.category] ?? t.category}, ${EVIDENCE_LABEL[t.evidence]}): ${t.title}. ${t.description}${t.warning ? ` אזהרה: ${t.warning}` : ""}${s ? ` מקור: ${s.org}` : ""}`;
    })
    .join("\n");
}

/** Markdown answer built only from the knowledge base (used when no AI key is set). */
export function kbAnswer(hits: KBHit[]): string | null {
  if (!hits.length) return null;
  const trends = hits.filter((h): h is Extract<KBHit, { kind: "trend" }> => h.kind === "trend").slice(0, 2);
  const tips = hits.filter((h): h is Extract<KBHit, { kind: "tip" }> => h.kind === "tip").slice(0, 4);
  const lines: string[] = [];
  const link = (key?: SourceKey) => {
    const s = src(key);
    return s ? ` ([${s.org}](${s.url}))` : "";
  };
  for (const { trend: t } of trends) {
    lines.push(`**${t.title}: ${VERDICT[t.verdict].label}.**`);
    lines.push(`${t.why}${link(t.source)}`);
    if (t.how.length) lines.push(...t.how.slice(0, 3).map((x) => `- ${x}`));
    if (t.warning) lines.push(`⚠️ ${t.warning}`);
    lines.push("");
  }
  if (tips.length) {
    lines.push(trends.length ? "**עוד מהספרייה:**" : "**מה שעובד, מספריית הטיפים:**");
    for (const { tip: t } of tips) {
      lines.push(`- **${t.title}**: ${t.description}${t.minutes ? ` (${t.minutes} דק׳)` : ""}${link(t.source)}`);
      if (t.warning) lines.push(`  ⚠️ ${t.warning}`);
    }
  }
  return lines.join("\n").trim();
}

/** Steps, tasks and checked verdicts for a free-text concern, from the knowledge base. Used by the concerns demo. */
export function kbConcern(text: string) {
  const hits = searchKB(text, 8);
  const trends = hits.filter((h): h is Extract<KBHit, { kind: "trend" }> => h.kind === "trend").slice(0, 2).map((h) => h.trend);
  const tips = hits.filter((h): h is Extract<KBHit, { kind: "tip" }> => h.kind === "tip").map((h) => h.tip);
  const cite = (key?: SourceKey) => (src(key) ? ` (${src(key)!.org})` : "");
  return {
    count: hits.length,
    steps: tips.slice(0, 4).map((t) => ({ title: t.title, how: `${t.description}${t.warning ? ` ⚠️ ${t.warning}` : ""}${cite(t.source)}`, minutes: t.minutes })),
    tasks: tips.filter((t) => t.minutes > 0 && !t.warning).slice(0, 2).map((t) => ({ title: t.title, how: t.description, minutes: t.minutes })),
    verdicts: trends.map((t) => `${t.title}: ${VERDICT[t.verdict].label}. ${t.why.split(". ")[0]}.${t.warning ? ` ⚠️ ${t.warning}` : ""}${cite(t.source)}`),
    seeDoctor: hits.some((h) => (h.kind === "tip" ? `${h.tip.title} ${h.tip.warning ?? ""}` : h.trend.warning ?? "").includes("רופא")),
  };
}

/** Relevance of each tip in a list to a query (same matching as the coach search). Missing = no match. */
export function rankTips(query: string, list: Tip[]): Map<string, number> {
  const terms = expand(query);
  const out = new Map<string, number>();
  if (!terms.length) return out;
  for (const t of list) {
    const title = normalize(t.title);
    const topic = normalize(`${TIP_CATEGORY[t.category] ?? ""} ${t.subcategory} ${t.products.join(" ")}`);
    const body = normalize(`${t.description} ${t.warning ?? ""}`);
    let s = 0;
    for (const { term, w } of terms) {
      if (has(title, term)) s += 3 * w * idf(term);
      else if (has(topic, term)) s += 2 * w * idf(term);
      else if (has(body, term)) s += w * idf(term);
    }
    if (s > 0) out.set(t.id, s);
  }
  // Drop the weak tail (a synonym only in the body) when there are strong matches.
  const top = Math.max(0, ...out.values());
  for (const [id, v] of out) if (v < top * 0.25) out.delete(id);
  return out;
}
