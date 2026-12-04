import { z } from "zod";

/* ---------- Shared pieces ---------- */

export const PhotoFeedback = z.object({
  usable: z.boolean().describe("false if the photo is too dark/blurry or doesn't show what is needed"),
  issue: z.string().describe("If not usable, what is wrong. Empty string otherwise."),
  lighting: z.string(),
  angle: z.string(),
  clarity: z.string(),
  tips: z.array(z.string()),
});

const Suggestion = z.object({
  name: z.string(),
  why: z.string(),
  howToAsk: z.string().describe("Exact wording to tell the barber/stylist"),
});

const ActionItem = z.object({
  title: z.string(),
  how: z.string(),
  minutes: z.number(),
});

/* ---------- Face ---------- */

export const FACE_SHAPES = ["oval", "round", "square", "rectangle", "heart", "diamond", "triangle"] as const;

export const FaceAnalysisSchema = z.object({
  photo: PhotoFeedback,
  faceShape: z.object({
    shape: z.enum(FACE_SHAPES),
    confidence: z.enum(["low", "medium", "high"]),
    explanation: z.string(),
  }),
  hairstyles: z.array(Suggestion),
  eyebrows: z.array(z.string()),
  grooming: z.array(z.string()),
  glasses: z.object({
    relevant: z.boolean(),
    recommendedFrames: z.array(z.string()),
    avoid: z.array(z.string()),
  }),
  style: z.array(z.string()),
  actionPlan: z.array(ActionItem),
});
export type FaceAnalysis = z.infer<typeof FaceAnalysisSchema>;

/* ---------- Hair ---------- */

export const HairAnalysisSchema = z.object({
  photo: PhotoFeedback,
  length: z.string(),
  texture: z.string().describe("Only what is visible, e.g. straight / wavy / curly / coily"),
  currentCut: z.string(),
  volume: z.string(),
  frizzDryness: z.string().describe("Visible frizz/dryness only"),
  cutCompatibility: z.string().describe("How well the current cut suits the texture and face"),
  recommendedStyles: z.array(Suggestion),
  barberScript: z.string().describe("A short paragraph the user can read/show to the barber"),
  routine: z.array(z.object({ step: z.string(), frequency: z.string(), how: z.string() })),
  products: z.array(z.object({ type: z.string(), why: z.string(), budgetTip: z.string() })),
});
export type HairAnalysis = z.infer<typeof HairAnalysisSchema>;

/* ---------- Style ---------- */

export const StyleAnalysisSchema = z.object({
  photo: PhotoFeedback,
  items: z.array(z.object({ item: z.string(), color: z.string() })),
  colorHarmony: z.object({
    summary: z.string(),
    works: z.array(z.string()),
    improve: z.array(z.string()),
  }),
  itemMatch: z.object({
    score: z.number().describe("1-10: how well the clothing items work together. Rates the outfit only, never the person."),
    explanation: z.string(),
  }),
  shoes: z.string(),
  upgrades: z.array(z.string()),
  newPieces: z.array(z.object({ item: z.string(), why: z.string(), priceRange: z.string() })),
  inspiration: z.array(z.object({ name: z.string(), description: z.string() })),
});
export type StyleAnalysis = z.infer<typeof StyleAnalysisSchema>;

/* ---------- Skin routine (from questionnaire, no photo diagnosis) ---------- */

const RoutineItem = z.object({
  step: z.string(),
  product: z.string(),
  purpose: z.string().describe("Why this step exists"),
  how: z.string(),
  when: z.string().describe("Time of day / situation"),
  precautions: z.string().describe("Safety notes; empty string if none"),
  duplicateOf: z.string().describe("Name of a saved product that already covers this step, or empty string"),
  minutes: z.number(),
});

export const SkinRoutineSchema = z.object({
  summary: z.string(),
  morning: z.array(RoutineItem),
  evening: z.array(RoutineItem),
  weekly: z.array(RoutineItem),
  afterWorkout: z.array(RoutineItem),
  beforeEvent: z.array(RoutineItem),
  productNotes: z.array(
    z.object({
      product: z.string(),
      verdict: z.enum(["keep", "optional", "replace", "unknown"]),
      note: z.string(),
    }),
  ),
  tips: z.array(z.string()),
  dermatologistNote: z.string(),
});
export type SkinRoutine = z.infer<typeof SkinRoutineSchema>;

/* ---------- Skin scan (4 areas, visible characteristics only) ---------- */

const Visible = z.enum(["none", "mild", "noticeable", "unclear"]);
export const SkinScanSchema = z.object({
  areas: z.array(
    z.object({
      area: z.enum(["forehead", "leftCheek", "rightCheek", "chin"]),
      usable: z.boolean(),
      acneLike: Visible,
      redness: Visible,
      dryness: Visible,
      oiliness: Visible,
      texture: Visible,
      marks: Visible,
      note: z.string(),
      confidence: z.enum(["low", "medium", "high"]),
    }),
  ),
  overall: z.string(),
  nextSteps: z.array(z.string()),
  dermatologistNote: z.string(),
});
export type SkinScan = z.infer<typeof SkinScanSchema>;

/* ---------- Plan ---------- */

export const CATEGORIES = ["skin", "hair", "style", "fitness", "posture", "sleep", "nutrition", "mindset"] as const;

export const PlanSchema = z.object({
  summary: z.string(),
  weeks: z.array(z.object({ week: z.number(), focus: z.string() })),
  morningRoutine: z.array(z.object({ step: z.string(), how: z.string(), minutes: z.number() })),
  eveningRoutine: z.array(z.object({ step: z.string(), how: z.string(), minutes: z.number() })),
  tasks: z.array(
    z.object({
      title: z.string(),
      category: z.enum(CATEGORIES),
      minutes: z.number(),
      how: z.string(),
      why: z.string(),
      frequency: z.enum(["daily", "3x_week", "weekly", "once"]),
      startWeek: z.number().describe("1-4"),
    }),
  ),
});
export type PlanAI = z.infer<typeof PlanSchema>;

export const DailyTasksSchema = z.object({
  tasks: z.array(
    z.object({
      title: z.string(),
      category: z.enum(CATEGORIES),
      minutes: z.number(),
      how: z.string(),
      why: z.string(),
    }),
  ),
});
export type DailyTasksAI = z.infer<typeof DailyTasksSchema>;

/* ---------- Request bodies (validated on the server) ---------- */

/* ---------- Photo ratings (adults, opt-in personal mode) ---------- */

const RatingItem = z.object({
  score: z.number().int().min(0).max(100),
  note: z.string().describe("One short sentence: what this score reflects in THIS photo"),
  tip: z.string().describe("One realistic thing to try (grooming, routine, training, lighting)"),
});
const base = {
  photoUsable: z.boolean().describe("false if the photo is too dark/blurry/cropped/angled to rate; then every score is 0"),
  photoQuality: z.enum(["low", "ok", "good"]),
  summary: z.string().describe("Two warm, realistic sentences. Say these are subjective estimates from one photo and shift with lighting, angle and pose."),
};
export const FaceRatingsSchema = z.object({
  ...base,
  overall: RatingItem,
  potential: RatingItem.describe("Glow-up potential: how much visible grooming, skin, hair and style changes could improve this photo"),
  jawline: RatingItem,
  cheekbones: RatingItem,
  skin: RatingItem,
  grooming: RatingItem,
  presentation: RatingItem.nullable().describe("How strongly the features read as masculine (male profile) or feminine (female profile) in this photo. null for other profiles"),
});
export const HairRatingsSchema = z.object({
  ...base,
  overall: RatingItem,
  condition: RatingItem.describe("Visible dryness, frizz, shine, scalp visibility"),
  volume: RatingItem,
  styleFit: RatingItem.describe("How well the current cut/style suits the visible face shape"),
  neatness: RatingItem,
});
export const BodyRatingsSchema = z.object({
  ...base,
  overall: RatingItem,
  posture: RatingItem,
  shoulders: RatingItem,
  upperBody: RatingItem.describe("Visible chest/back/arm development in this pose"),
  core: RatingItem,
  lowerBody: RatingItem,
});
export type FaceRatings = z.infer<typeof FaceRatingsSchema>;
export type HairRatings = z.infer<typeof HairRatingsSchema>;
export type BodyRatings = z.infer<typeof BodyRatingsSchema>;
export type PhotoRatings = FaceRatings | HairRatings | BodyRatings;

/* ---------- Face scan report (no scores) ---------- */

export const FACE_CATEGORIES = [
  "faceShape", "proportions", "symmetry", "jawline", "chin", "cheekbones", "brows",
  "eyeArea", "underEye", "nose", "lips", "skin", "facialPosture", "photoQuality",
] as const;

const FaceCard = z.object({
  observation: z.string().describe("What is visible in the photos, neutral wording"),
  meaning: z.string().describe("What this practically means for grooming/style/routine"),
  confidence: z.enum(["low", "medium", "high"]),
  recommendations: z.array(z.string()),
  cannotConclude: z.string().describe("What cannot be concluded from 2D photos"),
});

export const FaceScanReportSchema = z.object({
  summary: z.string(),
  cards: z.object(Object.fromEntries(FACE_CATEGORIES.map((k) => [k, FaceCard])) as Record<(typeof FACE_CATEGORIES)[number], typeof FaceCard>),
  hairstyleIdeas: z.array(z.string()),
  groomingPriorities: z.array(z.string()),
});
export type FaceScanReport = z.infer<typeof FaceScanReportSchema>;

const Img = z.object({ mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]), data: z.string().max(7_000_000) });
export const FaceScanRequest = z.object({
  profile: z.lazy(() => ProfileContext).optional(),
  front: Img,
  left: Img.optional(),
  right: Img.optional(),
  observations: z.string().max(3000),
});

/* ---------- Product label reading ---------- */

export const ProductLabelSchema = z.object({
  readable: z.boolean().describe("false if the label cannot be read"),
  name: z.string().describe("Product name exactly as printed, or empty"),
  brand: z.string(),
  type: z.enum(["cleanser", "moisturizer", "spf", "serum", "exfoliant", "shampoo", "conditioner", "styling", "deodorant", "toothpaste", "mouthwash", "fragrance", "other"]),
  barcode: z.string().describe("Digits of the barcode if clearly visible, else empty"),
  ingredientsOnLabel: z.array(z.string()).describe("ONLY ingredients that are clearly legible in the photo. Empty array if not visible. Never guess."),
  purpose: z.string().describe("Intended use as stated on the label, or empty"),
  howToUse: z.string().describe("Directions as printed, or empty"),
  warnings: z.array(z.string()).describe("Warnings as printed on the label"),
  confidence: z.enum(["low", "medium", "high"]),
});
export type ProductLabel = z.infer<typeof ProductLabelSchema>;

/* ---------- Concerns ---------- */

export const ConcernAnalysisSchema = z.object({
  understanding: z.string().describe("What the user is describing, in neutral words"),
  kind: z.enum(["observable", "subjective_preference", "mixed", "unclear"]).describe(
    "Is this an objectively observable matter, a subjective preference, both, or unclear. Never assume a feature is a flaw just because the user dislikes it.",
  ),
  known: z.array(z.string()).describe("What is known from the text/photo"),
  unknown: z.array(z.string()).describe("What is NOT known and would be needed"),
  possibleExplanations: z.array(z.string()).describe("Possible explanations, phrased as possibilities, never as diagnoses"),
  realisticOutlook: z.string().describe("What can realistically be improved and what cannot"),
  steps: z.array(z.object({ title: z.string(), how: z.string(), minutes: z.number() })),
  products: z.array(z.object({ type: z.string(), why: z.string(), budgetTip: z.string() })).describe("Only if truly useful; empty array otherwise"),
  videoQueries: z.array(z.string()).describe("Search queries for educational videos. Do not invent video titles or URLs."),
  dailyTasks: z.array(z.object({ title: z.string(), how: z.string(), minutes: z.number() })),
  trackingMetrics: z.array(z.string()),
  seeProfessional: z.object({ recommended: z.boolean(), when: z.string() }),
  supportiveNote: z.string().describe("One short, warm, realistic sentence. No shaming, no validation of harsh self-criticism."),
});
export type ConcernAnalysisAI = z.infer<typeof ConcernAnalysisSchema>;

export const ConcernAnalyzeRequest = z.object({
  profile: z.lazy(() => ProfileContext).optional(),
  title: z.string().min(1).max(120),
  description: z.string().max(2000),
  category: z.string().max(20),
  image: z
    .object({ mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]), data: z.string().max(7_000_000) })
    .optional(),
});

export const ProfileContext = z
  .object({
    name: z.string().max(60).optional(),
    age: z.number().min(10).max(100).optional(),
    gender: z.string().max(20).optional(),
    goals: z.array(z.string().max(30)).max(10).optional(),
    minutesPerDay: z.number().min(5).max(240).optional(),
    budget: z.string().max(20).optional(),
    skinType: z.string().max(20).optional(),
    fitnessLevel: z.string().max(20).optional(),
    language: z.enum(["he", "en"]).optional(),
    heightCm: z.number().min(50).max(260).optional(),
  })
  .passthrough();

const ImagePayload = z.object({
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  data: z.string().max(7_000_000), // base64, ~5MB
});

export const AnalyzeRequest = z.discriminatedUnion("type", [
  z.object({ type: z.literal("face"), image: ImagePayload, profile: ProfileContext.optional(), wearsGlasses: z.boolean().optional() }),
  z.object({ type: z.literal("ratings"), scope: z.enum(["face", "hair", "body"]), image: ImagePayload, profile: ProfileContext.optional() }),
  z.object({ type: z.literal("hair"), image: ImagePayload, extraImages: z.array(ImagePayload).max(3).optional(), profile: ProfileContext.optional(), faceShape: z.string().max(30).optional() }),
  z.object({ type: z.literal("skinScan"), images: z.array(z.object({ area: z.enum(["forehead", "leftCheek", "rightCheek", "chin"]), image: ImagePayload })).min(1).max(4), profile: ProfileContext.optional() }),
  z.object({ type: z.literal("style"), image: ImagePayload, profile: ProfileContext.optional(), occasion: z.string().max(100).optional() }),
  z.object({
    type: z.literal("skin"),
    profile: ProfileContext.optional(),
    skinType: z.string().max(30),
    concerns: z.array(z.string().max(40)).max(10),
    products: z.string().max(2000),
    minutes: z.number().min(1).max(60),
  }),
]);
export type AnalyzeRequestT = z.infer<typeof AnalyzeRequest>;

// ---------- Product & fragrance advisor ----------
export const AdviceSchema = z.object({
  summary: z.string().describe("2-3 sentences: what the user is asking for, in their terms, and the recommended direction"),
  lookFor: z.array(z.string()).describe("Notes / ingredients / label words / attributes to look for"),
  picks: z
    .array(
      z.object({
        title: z.string(),
        kind: z.enum(["owned", "type", "example"]).describe("owned = an item from the user's own list; type = a product type or note combination; example = a real, well-known product to test"),
        why: z.string(),
        how: z.string().describe("How/when to use it; empty string if not relevant"),
      }),
    )
    .describe("3-7 recommendations, owned items first when they fit"),
  avoid: z.array(z.string()).describe("What to avoid given the user's preferences"),
  general: z.array(z.string()).describe("3-5 general tips for this category"),
  testing: z.array(z.string()).describe("How to test before buying"),
});
export type AdviceAI = z.infer<typeof AdviceSchema>;

export const AdviceRequest = z.object({
  category: z.enum(["fragrance", "deodorant", "skin", "hair", "body", "oral"]),
  likes: z.array(z.string().max(40)).max(20),
  avoid: z.array(z.string().max(40)).max(20),
  love: z.string().max(1500),
  intensity: z.string().max(30).optional(),
  occasion: z.string().max(30).optional(),
  season: z.string().max(30).optional(),
  budget: z.string().max(30).optional(),
  owned: z.array(z.string().max(400)).max(40),
  profile: z.lazy(() => ProfileContext).optional(),
});
export type AdviceRequestT = z.infer<typeof AdviceRequest>;

// ---------- Lifestyle modules ----------
export const MODULE_IDS_Z = ["sleep", "nutrition", "hydration", "fitness", "posture", "stress", "vitamins", "hygiene", "style", "confidence", "habits", "products"] as const;

export const ModuleAdviceSchema = z.object({
  summary: z.string().describe("2-3 sentences, personal, based on the user's data"),
  actions: z.array(z.object({ title: z.string(), why: z.string(), minutes: z.number().describe("0 if not timed") })).describe("2-5 concrete actions for today/this week"),
  routine: z.array(z.object({ step: z.string(), minutes: z.number() })).describe("Optional short routine; empty if not relevant"),
  tips: z.array(z.string()).describe("1-4 short educational tips"),
  cautions: z.array(z.string()).describe("Safety notes and when to see a professional; empty if none"),
  productTypes: z.array(z.string()).describe("Generic product TYPES only (no brands, no prices); empty if not relevant"),
});
export type ModuleAdviceAI = z.infer<typeof ModuleAdviceSchema>;

export const ModuleAIRequest = z.object({
  module: z.enum(MODULE_IDS_Z),
  question: z.string().max(500).optional(),
  context: z.string().max(4000),
  profile: z.lazy(() => ProfileContext).optional(),
});

export const MealEstimateSchema = z.object({
  recognizable: z.boolean().describe("false if the photo does not clearly show food"),
  description: z.string().describe("What the meal appears to be"),
  items: z.array(
    z.object({
      name: z.string(),
      portion: z.string().describe("Estimated portion in plain words, e.g. 'about 1 cup'"),
      grams: z.number().describe("Estimated grams"),
      kcal: z.number(),
      protein: z.number(),
      carbs: z.number(),
      fat: z.number(),
    }),
  ),
  confidence: z.enum(["low", "medium", "high"]),
  saltLevel: z.enum(["low", "medium", "high"]).describe("Rough guess of how salty the meal looks (processed meat, cheese, sauces, pickles, fried/fast food = high). An estimate only."),
  uncertainty: z.array(z.string()).describe("What can't be known from a photo (oil, sauces, hidden ingredients, exact portion)"),
  suggestions: z.array(z.string()).describe("1-3 supportive, non-restrictive suggestions (e.g. add vegetables or protein)"),
});
export type MealEstimate = z.infer<typeof MealEstimateSchema>;

export const MealScanRequest = z.object({
  image: z.object({ mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]), data: z.string().max(7_000_000) }),
  profile: z.lazy(() => ProfileContext).optional(),
});

/** Morning face check: visible temporary puffiness only. Never looks, attractiveness or diagnosis. */
export const FaceCheckSchema = z.object({
  photoUsable: z.boolean().describe("false if the face is not clearly visible, too dark, blurry or at a strong angle"),
  puffiness: z.number().min(0).max(10).describe("Visible temporary puffiness overall, 0 = none visible, 10 = very puffy. A rough visual estimate."),
  underEye: z.number().min(0).max(3).describe("Visible under-eye puffiness 0-3"),
  cheeks: z.number().min(0).max(3).describe("Visible cheek/face puffiness 0-3"),
  jaw: z.number().min(0).max(3).describe("Visible softness/puffiness along the jaw 0-3 (water retention only, not bone structure)"),
  lighting: z.string().describe("Short note on lighting/angle that limits the estimate"),
  note: z.string().describe("One or two kind, practical sentences in the user's language. No judgement of looks."),
});
export type FaceCheckResult = z.infer<typeof FaceCheckSchema>;

export const FaceCheckRequest = z.object({
  image: z.object({ mediaType: z.enum(["image/jpeg", "image/png", "image/webp"]), data: z.string().max(7_000_000) }),
  profile: z.lazy(() => ProfileContext).optional(),
});
