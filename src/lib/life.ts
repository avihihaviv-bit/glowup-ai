/** Types for the 12 lifestyle modules. All data is user-entered or user-confirmed and stored locally. */
import { addDays, parseKey } from "./utils";

export type ModuleId =
  | "sleep"
  | "nutrition"
  | "hydration"
  | "fitness"
  | "posture"
  | "stress"
  | "vitamins"
  | "hygiene"
  | "style"
  | "confidence"
  | "habits"
  | "products";

export interface SleepEntry {
  date: string; // the morning the user woke up
  bed: string; // "23:10"
  wake: string; // "07:00"
  hours: number;
  quality: number; // 1-5 self-rated
  energy?: number; // 1-5 morning energy journal
  note?: string;
}

export interface RoutineStep {
  id: string;
  title: string;
  minutes: number;
}

export interface EveningRoutine {
  id: string;
  name: string;
  minutes: 5 | 10 | 20;
  steps: RoutineStep[];
}

export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

export interface MealItem {
  name: string;
  grams?: number;
  kcal?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  fiber?: number;
}

export interface Meal {
  id: string;
  date: string;
  time: string;
  slot: MealSlot;
  title: string;
  items: MealItem[];
  source: "manual" | "food-db" | "recipe" | "photo-estimate";
  /** true when numbers are estimates (photo, generic food values) */
  estimate: boolean;
  imageId?: string;
  note?: string;
  /** user-marked or estimated as a salty meal (for the morning puffiness patterns) */
  salty?: boolean;
}

export interface FoodPrefs {
  diet: "omnivore" | "vegetarian" | "vegan" | "pescatarian";
  allergies: string[];
  avoid: string[];
  likes: string[];
  goal: "energy" | "muscle" | "balanced" | "recovery";
}

export interface GroceryItem {
  id: string;
  name: string;
  qty?: string;
  done: boolean;
}

export interface TemplateExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  restSec: number;
}

export interface WorkoutTemplate {
  id: string;
  name: string;
  focus: string;
  exercises: TemplateExercise[];
}

export interface PostureEntry {
  date: string;
  stiffness: number; // 1-5 self-reported
  minutes: number;
  note?: string;
}

export interface MoodEntry {
  date: string;
  mood: number; // 1-5
  stress: number; // 1-5
  energy: number; // 1-5
  tags: string[];
  note?: string;
}

export interface JournalEntry {
  id: string;
  date: string;
  module: ModuleId;
  prompt?: string;
  text: string;
}

export interface Reminder {
  id: string;
  module: ModuleId;
  title: string;
  time: string; // "HH:MM"
  days: number[]; // 0=Sun .. 6=Sat
  enabled: boolean;
  href: string;
}

export interface Habit {
  id: string;
  title: string;
  module?: ModuleId;
  days: number[];
  time?: string;
  createdAt: string;
  archived?: boolean;
}

export interface WeeklyGoal {
  id: string;
  week: string; // date key of the week's Sunday
  title: string;
  done: boolean;
}

export interface Challenge {
  id: string;
  title: string;
  days: number;
  start: string;
  log: string[];
  module?: ModuleId;
}

export interface ScheduleBlock {
  id: string;
  time: string;
  title: string;
  days: number[];
}

export type CatalogCategory =
  | "skincare"
  | "haircare"
  | "oral"
  | "fragrance"
  | "deodorant"
  | "sleep"
  | "fitness"
  | "clothing"
  | "hygiene"
  | "grooming";

export interface CatalogProduct {
  id: string;
  name: string;
  brand: string;
  category: CatalogCategory;
  /** Only a price the user saw and entered, with where/when. Never estimated. */
  price?: { amount: number; currency: string; where: string; checkedAt: string };
  ingredients: string[];
  materials?: string;
  purpose: string;
  howToUse: string;
  precautions: string;
  link?: string;
  /** where the information came from */
  source: "user" | "label-scan" | "open-beauty-facts";
  owned: boolean;
  wishlist: boolean;
  createdAt: string;
}

export interface PracticeEntry {
  id: string;
  date: string;
  kind: "conversation" | "speaking" | "eye-contact" | "challenge";
  minutes: number;
  rating?: number; // 1-5 how it felt
  note?: string;
}

export interface ModuleAdviceRecord {
  date: string;
  source: "ai" | "rules";
  fallback?: string;
  question?: string;
  data: {
    summary: string;
    actions: { title: string; why: string; minutes: number }[];
    routine: { step: string; minutes: number }[];
    tips: string[];
    cautions: string[];
    productTypes: string[];
  };
}

export const MODULE_IDS: ModuleId[] = ["sleep", "nutrition", "hydration", "fitness", "posture", "stress", "vitamins", "hygiene", "style", "confidence", "habits", "products"];

/** "23:30" + "07:00" -> 7.5 hours (crosses midnight when needed). */
export function hoursBetween(bed: string, wake: string): number {
  const [bh, bm] = bed.split(":").map(Number);
  const [wh, wm] = wake.split(":").map(Number);
  let mins = wh * 60 + wm - (bh * 60 + bm);
  if (mins <= 0) mins += 24 * 60;
  return Math.round((mins / 60) * 10) / 10;
}

export function timeToMinutes(t: string) {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
}

/** Sunday date key of the week containing `key`. */
export function weekKey(key: string) {
  return addDays(key, -parseKey(key).getDay());
}

/** Morning face check: self-rating plus an optional photo estimate. Puffiness only, never looks. */
export interface FaceCheck {
  id: string;
  date: string;
  time: string;
  /** self-rated 0 (none) .. 4 (a lot) */
  face: number;
  underEye: number;
  photoId?: string;
  ai?: { photoUsable: boolean; puffiness: number; underEye: number; cheeks: number; jaw: number; lighting: string; note: string; source: "ai" | "local" };
  factors: { sleepH?: number; salty: boolean; alcohol: boolean; lateMeal: boolean; workout: boolean; cried: boolean };
  routineDone?: string;
}

export type Undertone = "warm" | "cool" | "neutral";
export interface ColorProfile {
  date: string;
  undertone: Undertone;
  contrast: "low" | "medium" | "high";
  answers: Record<string, string>;
  source: "quiz" | "ai";
  note?: string;
}
