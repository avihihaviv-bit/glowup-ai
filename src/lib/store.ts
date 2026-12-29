"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  AnalysisRecord,
  Checkin,
  CoachMessage,
  Concern,
  FaceScan,
  OutingPlan,
  WardrobeItem,
  Outfit,
  BarberBrief,
  ScannedProduct,
  ConcernStatus,
  DebloatEntry,
  Fragrance,
  FragranceLog,
  OralDay,
  HaircutTried,
  Lang,
  Plan,
  PlanTask,
  Product,
  Profile,
  ProgressPhoto,
  Workout,
} from "./types";
import { addDays, dateKey } from "./utils";
import type { AdvisorPref, AdviceEntry } from "./advisor";
import type { CatalogProduct, Challenge, ColorProfile, EveningRoutine, FaceCheck, FoodPrefs, GroceryItem, Habit, JournalEntry, Meal, MealSlot, ModuleAdviceRecord, ModuleId, MoodEntry, PostureEntry, PracticeEntry, Reminder, ScheduleBlock, SleepEntry, WeeklyGoal, WorkoutTemplate } from "./life";
import type { AdvisorCat } from "@/data/advisor";
import { tasksForDate, XP } from "./plan";
import { clearImages, deleteImage } from "./images";

interface State {
  profile: Profile | null;
  plan: Plan | null;
  completions: Record<string, string[]>;
  customTasks: Record<string, PlanTask[]>;
  checkins: Record<string, Checkin>;
  workouts: Workout[];
  analyses: AnalysisRecord[];
  favorites: string[];
  haircuts: HaircutTried[];
  products: Product[];
  photos: ProgressPhoto[];
  coach: CoachMessage[];
  manualFaceShape: string | null;
  theme: "dark" | "light";
  lang: Lang;
  concerns: Concern[];
  priorityPins: string[];
  advancedRatings: boolean;
  sidebarCollapsed: boolean;
  hiddenWidgets: string[];
  bodyMetrics: BodyMetric[];
  scans: FaceScan[];
  groomingLog: Record<string, string>; // grooming task id -> last done date
  oral: Record<string, OralDay>;
  dentist: { lastVisit?: string; intervalMonths: number };
  debloat: DebloatEntry[];
  fragrances: Fragrance[];
  fragranceLog: FragranceLog[];
  tipFavorites: string[];
  tipHidden: string[];
  tipDone: Record<string, string[]>; // tip id -> dates completed
  outings: OutingPlan[];
  location: { name: string; lat: number; lon: number } | null;
  wardrobe: WardrobeItem[];
  outfits: Outfit[];
  barberBriefs: BarberBrief[];
  scannedProducts: ScannedProduct[];
  advisorCat: AdvisorCat;
  advisorPrefs: Partial<Record<AdvisorCat, AdvisorPref>>;
  adviceHistory: AdviceEntry[];
  // ---- lifestyle modules ----
  sleepLog: Record<string, SleepEntry>;
  sleepGoal: { bed: string; wake: string };
  eveningRoutines: EveningRoutine[];
  sleepEnv: string[];
  water: Record<string, number[]>;
  cupMl: number;
  meals: Meal[];
  foodPrefs: FoodPrefs;
  mealPlan: Record<string, Partial<Record<MealSlot, string>>>;
  groceries: GroceryItem[];
  workoutTemplates: WorkoutTemplate[];
  trainingCalendar: Record<string, string>;
  postureLog: Record<string, PostureEntry>;
  moods: Record<string, MoodEntry>;
  journal: JournalEntry[];
  reminders: Reminder[];
  remindersFired: Record<string, string[]>;
  habits: Habit[];
  habitLog: Record<string, string[]>;
  weeklyGoals: WeeklyGoal[];
  challenges: Challenge[];
  schedule: ScheduleBlock[];
  catalog: CatalogProduct[];
  practice: PracticeEntry[];
  confidenceDone: Record<string, string>;
  moduleDone: Record<string, string[]>;
  favs: string[];
  moduleAdvice: Partial<Record<ModuleId, ModuleAdviceRecord>>;
  faceChecks: FaceCheck[];
  colorProfile: ColorProfile | null;
}

export interface BodyMetric {
  id: string;
  date: string;
  weightKg?: number;
  bodyFatPct?: number; // user-measured (scale, caliper, DEXA) — never estimated by the app
  waistCm?: number;
  chestCm?: number;
  armCm?: number;
  thighCm?: number;
  note?: string;
}

interface Actions {
  setSidebarCollapsed: (v: boolean) => void;
  toggleWidget: (id: string) => void;
  addBodyMetric: (m: BodyMetric) => void;
  removeBodyMetric: (id: string) => void;
  addOuting: (o: OutingPlan) => void;
  updateOuting: (id: string, patch: Partial<OutingPlan>) => void;
  removeOuting: (id: string) => void;
  setLocation: (l: { name: string; lat: number; lon: number } | null) => void;
  upsertWardrobe: (w: WardrobeItem) => void;
  removeWardrobe: (id: string) => void;
  upsertOutfit: (o: Outfit) => void;
  removeOutfit: (id: string) => void;
  addBarberBrief: (b: BarberBrief) => void;
  removeBarberBrief: (id: string) => void;
  addScannedProduct: (p: ScannedProduct) => void;
  removeScannedProduct: (id: string) => void;
  setAdvisorCat: (c: AdvisorCat) => void;
  setAdvisorPref: (c: AdvisorCat, p: AdvisorPref) => void;
  addAdvice: (a: AdviceEntry) => void;
  /** Generic updater for the lifestyle modules (keeps the store API small). */
  patch: (fn: (s: State) => Partial<State>) => void;
  toggleModuleDone: (key: string, date?: string) => void;
  /** mark an action done today (idempotent, unlike toggle) */
  markModuleDone: (key: string, date?: string) => void;
  toggleFav: (key: string) => void;
  removeAdvice: (id: string) => void;
  toggleTipFavorite: (id: string) => void;
  toggleTipHidden: (id: string) => void;
  toggleTipDone: (id: string, date?: string) => void;
  markGroomed: (taskId: string, date?: string) => void;
  toggleOral: (key: keyof OralDay, date?: string) => void;
  setDentist: (d: { lastVisit?: string; intervalMonths: number }) => void;
  addDebloat: (e: DebloatEntry) => void;
  removeDebloat: (id: string) => void;
  upsertFragrance: (f: Fragrance) => void;
  removeFragrance: (id: string) => void;
  addFragranceLog: (l: FragranceLog) => void;
  removeFragranceLog: (id: string) => void;
  addScan: (s: FaceScan) => void;
  updateScan: (id: string, patch: Partial<FaceScan>) => void;
  removeScan: (id: string) => void;
  setAdvancedRatings: (v: boolean) => void;
  setLang: (l: Lang) => void;
  addConcern: (c: Concern) => void;
  updateConcern: (id: string, patch: Partial<Concern>) => void;
  setConcernStatus: (id: string, status: ConcernStatus) => void;
  removeConcern: (id: string) => void;
  addConcernMessage: (id: string, m: CoachMessage) => void;
  updateConcernMessage: (id: string, mid: string, content: string) => void;
  addConcernProgress: (id: string, entry: Concern["progress"][number]) => void;
  setPriorityPins: (ids: string[]) => void;
  setProfile: (p: Profile) => void;
  updateProfile: (p: Partial<Profile>) => void;
  setPlan: (p: Plan | null) => void;
  toggleTask: (taskId: string, date?: string) => void;
  addCustomTasks: (tasks: PlanTask[], date?: string) => void;
  removeCustomTask: (taskId: string, date: string) => void;
  saveCheckin: (c: Checkin) => void;
  addWorkout: (w: Workout) => void;
  removeWorkout: (id: string) => void;
  addAnalysis: (a: AnalysisRecord) => void;
  removeAnalysis: (id: string) => void;
  toggleFavorite: (id: string) => void;
  addHaircut: (h: HaircutTried) => void;
  removeHaircut: (id: string) => void;
  upsertProduct: (p: Product) => void;
  removeProduct: (id: string) => void;
  addPhoto: (p: ProgressPhoto) => void;
  removePhoto: (id: string) => void;
  addCoachMessage: (m: CoachMessage) => void;
  updateCoachMessage: (id: string, content: string) => void;
  clearCoach: () => void;
  setManualFaceShape: (s: string | null) => void;
  setTheme: (t: "dark" | "light") => void;
  deleteAllPhotos: () => Promise<void>;
  resetAll: () => Promise<void>;
  importData: (data: Partial<State>) => void;
}

/** Every saved field with its empty value. Backup export/import is driven by this list. */
export const initial: State = {
  profile: null,
  plan: null,
  completions: {},
  customTasks: {},
  checkins: {},
  workouts: [],
  analyses: [],
  favorites: [],
  haircuts: [],
  products: [],
  photos: [],
  coach: [],
  manualFaceShape: null,
  theme: "light",
  lang: "he",
  concerns: [],
  priorityPins: [],
  advancedRatings: false,
  sidebarCollapsed: false,
  hiddenWidgets: [],
  bodyMetrics: [],
  scans: [],
  groomingLog: {},
  oral: {},
  dentist: { intervalMonths: 6 },
  debloat: [],
  fragrances: [],
  fragranceLog: [],
  tipFavorites: [],
  tipHidden: [],
  tipDone: {},
  outings: [],
  location: null,
  wardrobe: [],
  outfits: [],
  barberBriefs: [],
  scannedProducts: [],
  advisorCat: "fragrance",
  advisorPrefs: {},
  adviceHistory: [],
  sleepLog: {},
  sleepGoal: { bed: "23:00", wake: "07:00" },
  eveningRoutines: [],
  sleepEnv: [],
  water: {},
  cupMl: 250,
  meals: [],
  foodPrefs: { diet: "omnivore", allergies: [], avoid: [], likes: [], goal: "balanced" },
  mealPlan: {},
  groceries: [],
  workoutTemplates: [],
  trainingCalendar: {},
  postureLog: {},
  moods: {},
  journal: [],
  reminders: [],
  remindersFired: {},
  habits: [],
  habitLog: {},
  weeklyGoals: [],
  challenges: [],
  schedule: [],
  catalog: [],
  practice: [],
  confidenceDone: {},
  moduleDone: {},
  favs: [],
  moduleAdvice: {},
  faceChecks: [],
  colorProfile: null,
};

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      ...initial,
      setLang: (lang) => set({ lang }),
      setAdvancedRatings: (advancedRatings) => set({ advancedRatings }),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleWidget: (id) => set((s) => ({ hiddenWidgets: s.hiddenWidgets.includes(id) ? s.hiddenWidgets.filter((w) => w !== id) : [...s.hiddenWidgets, id] })),
      addBodyMetric: (m) => set((s) => ({ bodyMetrics: [...s.bodyMetrics, m].sort((a, b) => a.date.localeCompare(b.date)) })),
      addOuting: (o) => set((s) => ({ outings: [o, ...s.outings].slice(0, 50) })),
      updateOuting: (id, patch) => set((s) => ({ outings: s.outings.map((o) => (o.id === id ? { ...o, ...patch } : o)) })),
      removeOuting: (id) => set((s) => ({ outings: s.outings.filter((o) => o.id !== id) })),
      setLocation: (location) => set({ location }),
      upsertWardrobe: (w) => set((s) => ({ wardrobe: s.wardrobe.some((x) => x.id === w.id) ? s.wardrobe.map((x) => (x.id === w.id ? w : x)) : [w, ...s.wardrobe] })),
      removeWardrobe: (id) => {
        const w = get().wardrobe.find((x) => x.id === id);
        if (w?.imageId) deleteImage(w.imageId);
        set((s) => ({ wardrobe: s.wardrobe.filter((x) => x.id !== id), outfits: s.outfits.map((o) => ({ ...o, items: o.items.filter((i) => i !== id) })) }));
      },
      upsertOutfit: (o) => set((s) => ({ outfits: s.outfits.some((x) => x.id === o.id) ? s.outfits.map((x) => (x.id === o.id ? o : x)) : [o, ...s.outfits] })),
      removeOutfit: (id) => set((s) => ({ outfits: s.outfits.filter((x) => x.id !== id) })),
      addBarberBrief: (b) => set((s) => ({ barberBriefs: [b, ...s.barberBriefs].slice(0, 30) })),
      removeBarberBrief: (id) => {
        const b = get().barberBriefs.find((x) => x.id === id);
        if (b?.imageId) deleteImage(b.imageId);
        set((s) => ({ barberBriefs: s.barberBriefs.filter((x) => x.id !== id) }));
      },
      addScannedProduct: (p) => set((s) => ({ scannedProducts: [p, ...s.scannedProducts].slice(0, 60) })),
      removeScannedProduct: (id) => {
        const p = get().scannedProducts.find((x) => x.id === id);
        if (p?.imageId) deleteImage(p.imageId);
        set((s) => ({ scannedProducts: s.scannedProducts.filter((x) => x.id !== id) }));
      },
      toggleTipFavorite: (id) => set((s) => ({ tipFavorites: s.tipFavorites.includes(id) ? s.tipFavorites.filter((x) => x !== id) : [...s.tipFavorites, id] })),
      toggleTipHidden: (id) => set((s) => ({ tipHidden: s.tipHidden.includes(id) ? s.tipHidden.filter((x) => x !== id) : [...s.tipHidden, id] })),
      toggleTipDone: (id, date = dateKey()) =>
        set((s) => {
          const cur = s.tipDone[id] ?? [];
          return { tipDone: { ...s.tipDone, [id]: cur.includes(date) ? cur.filter((d) => d !== date) : [...cur, date] } };
        }),
      markGroomed: (taskId, date = dateKey()) => set((s) => ({ groomingLog: { ...s.groomingLog, [taskId]: date } })),
      toggleOral: (key, date = dateKey()) =>
        set((s) => ({ oral: { ...s.oral, [date]: { ...s.oral[date], [key]: !s.oral[date]?.[key] } } })),
      setDentist: (dentist) => set({ dentist }),
      addDebloat: (e) => set((s) => ({ debloat: [e, ...s.debloat].slice(0, 500) })),
      removeDebloat: (id) => set((s) => ({ debloat: s.debloat.filter((x) => x.id !== id) })),
      upsertFragrance: (f) =>
        set((s) => ({ fragrances: s.fragrances.some((x) => x.id === f.id) ? s.fragrances.map((x) => (x.id === f.id ? f : x)) : [f, ...s.fragrances] })),
      removeFragrance: (id) =>
        set((s) => ({ fragrances: s.fragrances.filter((x) => x.id !== id), fragranceLog: s.fragranceLog.filter((l) => l.fragranceId !== id) })),
      patch: (fn) => set((s) => fn(s)),
      markModuleDone: (key, date = dateKey()) =>
        set((s) => ((s.moduleDone[date] ?? []).includes(key) ? {} : { moduleDone: { ...s.moduleDone, [date]: [...(s.moduleDone[date] ?? []), key] } })),
      toggleModuleDone: (key, date = dateKey()) =>
        set((s) => {
          const cur = s.moduleDone[date] ?? [];
          return { moduleDone: { ...s.moduleDone, [date]: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key] } };
        }),
      toggleFav: (key) => set((s) => ({ favs: s.favs.includes(key) ? s.favs.filter((k) => k !== key) : [...s.favs, key] })),
      setAdvisorCat: (advisorCat) => set({ advisorCat }),
      setAdvisorPref: (c, p) => set((s) => ({ advisorPrefs: { ...s.advisorPrefs, [c]: p } })),
      addAdvice: (a) => set((s) => ({ adviceHistory: [a, ...s.adviceHistory].slice(0, 30) })),
      removeAdvice: (id) => set((s) => ({ adviceHistory: s.adviceHistory.filter((x) => x.id !== id) })),
      addFragranceLog: (l) => set((s) => ({ fragranceLog: [l, ...s.fragranceLog].slice(0, 500) })),
      removeFragranceLog: (id) => set((s) => ({ fragranceLog: s.fragranceLog.filter((x) => x.id !== id) })),
      addScan: (scan) => set((s) => ({ scans: [scan, ...s.scans].slice(0, 40) })),
      updateScan: (id, patch) => set((s) => ({ scans: s.scans.map((x) => (x.id === id ? { ...x, ...patch } : x)) })),
      removeScan: (id) => {
        const sc = get().scans.find((x) => x.id === id);
        Object.values(sc?.images ?? {}).forEach((img) => deleteImage(img));
        set((s) => ({ scans: s.scans.filter((x) => x.id !== id) }));
      },
      removeBodyMetric: (id) => set((s) => ({ bodyMetrics: s.bodyMetrics.filter((m) => m.id !== id) })),
      addConcern: (c) => set((s) => ({ concerns: [c, ...s.concerns] })),
      updateConcern: (id, patch) => set((s) => ({ concerns: s.concerns.map((c) => (c.id === id ? { ...c, ...patch } : c)) })),
      setConcernStatus: (id, status) => set((s) => ({ concerns: s.concerns.map((c) => (c.id === id ? { ...c, status } : c)) })),
      removeConcern: (id) => {
        const c = get().concerns.find((x) => x.id === id);
        if (c?.imageId) deleteImage(c.imageId);
        set((s) => ({ concerns: s.concerns.filter((x) => x.id !== id), priorityPins: s.priorityPins.filter((p) => p !== `concern:${id}`) }));
      },
      addConcernMessage: (id, m) =>
        set((s) => ({ concerns: s.concerns.map((c) => (c.id === id ? { ...c, thread: [...c.thread, m].slice(-60) } : c)) })),
      updateConcernMessage: (id, mid, content) =>
        set((s) => ({
          concerns: s.concerns.map((c) => (c.id === id ? { ...c, thread: c.thread.map((m) => (m.id === mid ? { ...m, content } : m)) } : c)),
        })),
      addConcernProgress: (id, entry) =>
        set((s) => ({ concerns: s.concerns.map((c) => (c.id === id ? { ...c, progress: [...c.progress, entry] } : c)) })),
      setPriorityPins: (priorityPins) => set({ priorityPins }),
      setProfile: (profile) => set({ profile }),
      updateProfile: (p) => set((s) => (s.profile ? { profile: { ...s.profile, ...p } } : {})),
      setPlan: (plan) => set({ plan }),
      toggleTask: (taskId, date = dateKey()) =>
        set((s) => {
          const cur = new Set(s.completions[date] ?? []);
          if (cur.has(taskId)) cur.delete(taskId);
          else cur.add(taskId);
          return { completions: { ...s.completions, [date]: [...cur] } };
        }),
      addCustomTasks: (tasks, date = dateKey()) =>
        set((s) => {
          // Same title on the same day = the same task (re-tapping "add" after a reload must not duplicate it).
          const cur = s.customTasks[date] ?? [];
          const seen = new Set(cur.map((t) => t.title));
          const fresh = tasks.filter((t) => !seen.has(t.title) && seen.add(t.title));
          return fresh.length ? { customTasks: { ...s.customTasks, [date]: [...cur, ...fresh] } } : s;
        }),
      removeCustomTask: (taskId, date) =>
        set((s) => ({
          customTasks: { ...s.customTasks, [date]: (s.customTasks[date] ?? []).filter((t) => t.id !== taskId) },
        })),
      saveCheckin: (c) => set((s) => ({ checkins: { ...s.checkins, [c.date]: c } })),
      addWorkout: (w) => set((s) => ({ workouts: [w, ...s.workouts] })),
      removeWorkout: (id) => set((s) => ({ workouts: s.workouts.filter((w) => w.id !== id) })),
      addAnalysis: (a) => set((s) => ({ analyses: [a, ...s.analyses].slice(0, 60) })),
      removeAnalysis: (id) => {
        const a = get().analyses.find((x) => x.id === id);
        if (a?.imageId) deleteImage(a.imageId);
        set((s) => ({ analyses: s.analyses.filter((x) => x.id !== id) }));
      },
      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id) ? s.favorites.filter((f) => f !== id) : [...s.favorites, id],
        })),
      addHaircut: (h) => set((s) => ({ haircuts: [h, ...s.haircuts] })),
      removeHaircut: (id) => {
        const h = get().haircuts.find((x) => x.id === id);
        if (h?.imageId) deleteImage(h.imageId);
        set((s) => ({ haircuts: s.haircuts.filter((x) => x.id !== id) }));
      },
      upsertProduct: (p) =>
        set((s) => {
          const exists = s.products.some((x) => x.id === p.id);
          return { products: exists ? s.products.map((x) => (x.id === p.id ? p : x)) : [p, ...s.products] };
        }),
      removeProduct: (id) => set((s) => ({ products: s.products.filter((x) => x.id !== id) })),
      addPhoto: (p) => set((s) => ({ photos: [p, ...s.photos] })),
      removePhoto: (id) => {
        const p = get().photos.find((x) => x.id === id);
        if (p) deleteImage(p.imageId);
        set((s) => ({ photos: s.photos.filter((x) => x.id !== id) }));
      },
      addCoachMessage: (m) => set((s) => ({ coach: [...s.coach, m].slice(-100) })),
      updateCoachMessage: (id, content) =>
        set((s) => ({ coach: s.coach.map((m) => (m.id === id ? { ...m, content } : m)) })),
      clearCoach: () => set({ coach: [] }),
      setManualFaceShape: (manualFaceShape) => set({ manualFaceShape }),
      setTheme: (theme) => set({ theme }),
      deleteAllPhotos: async () => {
        await clearImages();
        set((s) => ({
          photos: [],
          analyses: s.analyses.map((a) => ({ ...a, imageId: undefined })),
          haircuts: s.haircuts.map((h) => ({ ...h, imageId: undefined })),
          concerns: s.concerns.map((c) => ({ ...c, imageId: undefined })),
          scans: [],
          profile: s.profile ? { ...s.profile, avatarImageId: undefined } : null,
        }));
      },
      resetAll: async () => {
        await clearImages();
        set({ ...initial, theme: get().theme, lang: get().lang });
      },
      importData: (data) => set((s) => ({ ...s, ...data })),
    }),
    {
      name: "glowup-ai-v1",
      version: 2,
      migrate: (persisted, version) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const st = persisted as any;
        if (version < 2) {
          const legacy: Record<string, string> = { hair: "haircut", fitness: "muscle" };
          if (st.profile) {
            st.profile.goals = (st.profile.goals ?? []).map((g: string) => legacy[g] ?? g);
            st.profile.units ??= "metric";
            st.profile.growthSex ??= "";
            st.profile.lifestyle ??= {};
          }
          st.lang ??= "he";
          st.concerns ??= [];
          st.priorityPins ??= [];
        }
        return st;
      },
    },
  ),
);

/* ---------- Derived selectors ---------- */

export function useTodayTasks(date: string = dateKey()) {
  const plan = useStore((s) => s.plan);
  const custom = useStore((s) => s.customTasks);
  return tasksForDate(plan, date, custom);
}

export function dayScore(
  s: Pick<State, "plan" | "customTasks" | "completions" | "checkins">,
  date: string,
) {
  const tasks = tasksForDate(s.plan, date, s.customTasks);
  const done = new Set(s.completions[date] ?? []);
  const doneCount = tasks.filter((t) => done.has(t.id)).length;
  const checkin = s.checkins[date] ? 1 : 0;
  const total = tasks.length + 1; // + daily check-in
  return {
    total: tasks.length,
    done: doneCount,
    checkin: Boolean(checkin),
    score: total > 0 ? Math.round(((doneCount + checkin) / total) * 100) : 0,
  };
}

export function computeXP(s: Pick<State, "completions" | "checkins" | "workouts" | "analyses" | "photos"> & Partial<Pick<State, "moduleDone" | "habitLog" | "challenges">>) {
  const tasks = Object.values(s.completions).reduce((a, b) => a + b.length, 0);
  const moduleActions = Object.values(s.moduleDone ?? {}).reduce((a, b) => a + b.length, 0);
  const habits = Object.values(s.habitLog ?? {}).reduce((a, b) => a + b.length, 0);
  const challengeDays = (s.challenges ?? []).reduce((a, c) => a + c.log.length, 0);
  return (
    tasks * XP.task +
    moduleActions * XP.moduleAction +
    habits * XP.habit +
    challengeDays * XP.challengeDay +
    Object.keys(s.checkins).length * XP.checkin +
    s.workouts.length * XP.workout +
    s.analyses.length * XP.analysis +
    s.photos.length * XP.photo
  );
}

export function computeStreak(s: Pick<State, "completions" | "checkins"> & Partial<Pick<State, "moduleDone" | "habitLog">>) {
  const active = (d: string) => (s.completions[d]?.length ?? 0) > 0 || Boolean(s.checkins[d]) || (s.moduleDone?.[d]?.length ?? 0) > 0 || (s.habitLog?.[d]?.length ?? 0) > 0;
  let day = dateKey();
  if (!active(day)) day = addDays(day, -1); // today not done yet doesn't break the streak
  let streak = 0;
  while (active(day)) {
    streak++;
    day = addDays(day, -1);
  }
  // best streak
  const all = new Set([...Object.keys(s.completions).filter((d) => s.completions[d].length), ...Object.keys(s.checkins)]);
  let best = 0;
  for (const d of all) {
    if (all.has(addDays(d, -1))) continue;
    let len = 0;
    let cur = d;
    while (all.has(cur)) {
      len++;
      cur = addDays(cur, 1);
    }
    best = Math.max(best, len);
  }
  return { current: streak, best: Math.max(best, streak) };
}
