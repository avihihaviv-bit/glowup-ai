import type { ColorProfile, Undertone } from "@/lib/life";

export type Swatch = { name: string; hex: string };

/** Quiz: each answer adds to warm / cool. "neutral" answers add nothing. */
export const UNDERTONE_Q: { id: string; q: string; options: { value: string; label: string; warm: number; cool: number }[] }[] = [
  { id: "veins", q: "באור יום, איך נראים הוורידים בפרק כף היד?", options: [
    { value: "green", label: "ירקרקים / זיתיים", warm: 1, cool: 0 },
    { value: "blue", label: "כחולים / סגולים", warm: 0, cool: 1 },
    { value: "mixed", label: "קשה להגיד, גם וגם", warm: 0, cool: 0 },
  ] },
  { id: "jewelry", q: "איזה תכשיט ״מאיר״ לך יותר את הפנים?", options: [
    { value: "gold", label: "זהב", warm: 1, cool: 0 },
    { value: "silver", label: "כסף", warm: 0, cool: 1 },
    { value: "both", label: "שניהם בסדר", warm: 0, cool: 0 },
  ] },
  { id: "white", q: "ליד הפנים, מה מחמיא יותר?", options: [
    { value: "ivory", label: "שמנת / אוף-וויט", warm: 1, cool: 0 },
    { value: "pure", label: "לבן בוהק", warm: 0, cool: 1 },
    { value: "both", label: "אין הבדל", warm: 0, cool: 0 },
  ] },
  { id: "sun", q: "בשמש בלי הגנה, העור בדרך כלל…", options: [
    { value: "tan", label: "משתזף בקלות, כמעט לא נשרף", warm: 1, cool: 0 },
    { value: "burn", label: "נשרף / מאדים לפני שמשתזף", warm: 0, cool: 1 },
    { value: "both", label: "קצת נשרף ואז משתזף", warm: 0, cool: 0 },
  ] },
];

export const CONTRAST_Q = {
  id: "contrast",
  q: "כמה חזק ההבדל בין צבע השיער (והגבות) לצבע העור?",
  options: [
    { value: "low", label: "עדין: שיער וגוון עור קרובים (בהיר-בהיר או כהה-כהה)" },
    { value: "medium", label: "בינוני" },
    { value: "high", label: "חזק: למשל שיער כהה מאוד ועור בהיר" },
  ],
} as const;

export function scoreUndertone(answers: Record<string, string>): Undertone {
  let w = 0;
  let c = 0;
  for (const q of UNDERTONE_Q) {
    const o = q.options.find((x) => x.value === answers[q.id]);
    if (o) { w += o.warm; c += o.cool; }
  }
  if (w - c >= 2) return "warm";
  if (c - w >= 2) return "cool";
  return "neutral";
}

export const UNDERTONE_LABEL: Record<Undertone, string> = { warm: "חם", cool: "קר", neutral: "ניטרלי" };
export const CONTRAST_LABEL: Record<ColorProfile["contrast"], string> = { low: "נמוכה", medium: "בינונית", high: "גבוהה" };

export const PALETTES: Record<Undertone, { best: Swatch[]; neutrals: Swatch[]; careful: Swatch[]; metals: string; tip: string }> = {
  warm: {
    best: [
      { name: "חרדל", hex: "#C9A227" }, { name: "טרקוטה", hex: "#C8643B" }, { name: "ירוק זית", hex: "#6B7A3A" }, { name: "אלמוג", hex: "#F27D63" },
      { name: "טורקיז חם", hex: "#2A9D8F" }, { name: "חלודה", hex: "#A0522D" }, { name: "אפרסק", hex: "#F4B183" }, { name: "בורדו חם", hex: "#7B2D26" },
    ],
    neutrals: [{ name: "שמנת", hex: "#F3E9D2" }, { name: "קאמל", hex: "#C19A6B" }, { name: "חום שוקולד", hex: "#5C4033" }, { name: "חאקי", hex: "#B5A27A" }],
    careful: [{ name: "לבן בוהק", hex: "#FFFFFF" }, { name: "ורוד פוקסיה קר", hex: "#D1006F" }, { name: "אפור כחלחל", hex: "#8E9AAF" }],
    metals: "זהב, ברונזה, נחושת",
    tip: "גוונים ״אדמתיים״ ועמוקים ליד הפנים. אם אוהבים שחור, לשלב אותו רחוק מהפנים או עם צעיף/חולצה בגוון חם.",
  },
  cool: {
    best: [
      { name: "כחול רויאל", hex: "#2852B5" }, { name: "אמרלד", hex: "#0F8A5F" }, { name: "פוקסיה", hex: "#C2185B" }, { name: "לבנדר", hex: "#B39DDB" },
      { name: "אדום פטל", hex: "#B0174F" }, { name: "כחול קרח", hex: "#A8D8EA" }, { name: "סגול שזיף", hex: "#5E2A5C" }, { name: "ורוד ורדרד", hex: "#E8A0BF" },
    ],
    neutrals: [{ name: "לבן נקי", hex: "#FAFAFA" }, { name: "אפור פחם", hex: "#3C4048" }, { name: "נייבי", hex: "#1F2A44" }, { name: "אפור יונה", hex: "#A9A9B3" }],
    careful: [{ name: "כתום", hex: "#F28C28" }, { name: "חרדל", hex: "#C9A227" }, { name: "חום-צהבהב", hex: "#9C7A3C" }],
    metals: "כסף, פלטינה, זהב לבן",
    tip: "גוונים צלולים וקרירים ליד הפנים. אם אוהבים חום, לבחור חום-אפרפר או שוקולד מריר במקום קאמל.",
  },
  neutral: {
    best: [
      { name: "ירוק מרווה", hex: "#8FA98A" }, { name: "כחול ג׳ינס", hex: "#4F6D8F" }, { name: "ורוד עתיק", hex: "#C98B8B" }, { name: "טיל", hex: "#2F7F7E" },
      { name: "אדום עגבנייה רך", hex: "#C2463B" }, { name: "סגול עדין", hex: "#8C7AA9" }, { name: "צהוב חמאה", hex: "#EAD27A" }, { name: "אדום יין", hex: "#722F37" },
    ],
    neutrals: [{ name: "טאופ", hex: "#8B8178" }, { name: "אוף-וויט", hex: "#F2EFE8" }, { name: "נייבי", hex: "#1F2A44" }, { name: "אפור חם", hex: "#9A938B" }],
    careful: [{ name: "ניאון חזק", hex: "#39FF14" }, { name: "צהוב לימון בוהק", hex: "#FFF44F" }],
    metals: "גם זהב וגם כסף; זהב ורוד מתאים במיוחד",
    tip: "רוב הצבעים מתאימים בגרסה ״מושתקת״ מעט. הכי חשוב: עוצמה שמתאימה לניגודיות שלך.",
  },
};

export const CONTRAST_TIP: Record<ColorProfile["contrast"], string> = {
  low: "ניגודיות עדינה: שילובים טון-על-טון וגוונים קרובים (בז׳ עם חום בהיר) נראים הרמוניים. שחור-לבן חד עלול ״להשתלט״.",
  medium: "ניגודיות בינונית: שילוב של גוון בהיר אחד עם גוון בינוני-כהה, בלי קיצוניות.",
  high: "ניגודיות גבוהה: שילובים חדים (נייבי ולבן, שחור וצבע חזק) מתאימים לך ולא ״מעמעמים״ את הפנים.",
};
