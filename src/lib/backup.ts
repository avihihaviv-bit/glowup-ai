/**
 * Backup export/import. The list of fields comes from the store's own defaults, so a field added to the
 * store later is backed up automatically. Import checks the shape of every field, because a damaged file
 * would otherwise be saved and break the app on every load.
 */

/** Not user data, or a consent that has to be given again on each device. */
const SKIP = new Set(["theme", "sidebarCollapsed", "remindersFired", "advancedRatings"]);

/** Maps from a date or id to a list. */
const LIST_MAPS = new Set(["completions", "customTasks", "tipDone", "water", "habitLog", "moduleDone"]);
/** Lists of plain ids. Every other list holds objects. */
const ID_LISTS = new Set(["favorites", "priorityPins", "hiddenWidgets", "tipFavorites", "tipHidden", "sleepEnv", "favs"]);

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);

export function buildBackup(state: object, defaults: object): Obj {
  const out: Obj = { version: 2, exportedAt: new Date().toISOString(), note: "התמונות עצמן לא נכללות בייצוא (נשמרות רק במכשיר)." };
  for (const k of Object.keys(defaults)) if (!SKIP.has(k)) out[k] = (state as Obj)[k];
  return out;
}

const PROFILE_DEFAULTS: Obj = {
  units: "metric", growthSex: "", gender: "", goals: [], minutesPerDay: 30, budget: "low",
  skinType: "unknown", fitnessLevel: "beginner", lifestyle: {}, createdAt: "",
};

function cleanProfile(v: unknown): Obj | null {
  if (!isObj(v) || typeof v.name !== "string" || !v.name.trim()) return null;
  const age = Number(v.age);
  if (!Number.isFinite(age) || age < 10 || age > 100) return null;
  const p: Obj = { ...v, name: v.name.slice(0, 40), age };
  for (const [k, d] of Object.entries(PROFILE_DEFAULTS)) {
    if (Array.isArray(d) ? !Array.isArray(p[k]) : isObj(d) ? !isObj(p[k]) : typeof p[k] !== typeof d) p[k] = d;
  }
  if (typeof p.dob !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(p.dob)) delete p.dob;
  return p;
}

function cleanPlan(v: unknown): Obj | null {
  if (!isObj(v) || typeof v.startDate !== "string") return null;
  return ["weeks", "morningRoutine", "eveningRoutine", "tasks", "days"].every((k) => Array.isArray(v[k]) && (v[k] as unknown[]).every(isObj)) ? v : null;
}

/** The valid fields of a backup file, or null when it isn't one. Fields of the wrong shape are left out. */
export function parseBackup(raw: unknown, defaults: object): { data: Obj; skipped: string[] } | null {
  if (!isObj(raw)) return null;
  const profile = cleanProfile(raw.profile);
  if (!profile) return null;
  const data: Obj = { profile };
  const skipped: string[] = [];
  for (const [k, d] of Object.entries(defaults)) {
    if (k === "profile" || SKIP.has(k) || !(k in raw)) continue;
    const v = raw[k];
    if (k === "lang") {
      if (v === "he" || v === "en") data[k] = v;
      else skipped.push(k);
    } else if (k === "plan") {
      const plan = cleanPlan(v);
      if (plan || v === null) data[k] = plan;
      else skipped.push(k);
    } else if (Array.isArray(d)) {
      if (Array.isArray(v)) data[k] = v.filter((x) => (ID_LISTS.has(k) ? typeof x === "string" : isObj(x)));
      else skipped.push(k);
    } else if (LIST_MAPS.has(k)) {
      if (isObj(v)) data[k] = Object.fromEntries(Object.entries(v).filter(([, x]) => Array.isArray(x)));
      else skipped.push(k);
    } else if (isObj(d)) {
      if (isObj(v)) data[k] = { ...d, ...Object.fromEntries(Object.entries(v).filter(([f, x]) => x !== null && (!(f in d) || (Array.isArray((d as Obj)[f]) === Array.isArray(x) && typeof (d as Obj)[f] === typeof x)))) };
      else skipped.push(k);
    } else if (d === null) {
      if (v === null || (k === "manualFaceShape" ? typeof v === "string" : isObj(v))) data[k] = v;
      else skipped.push(k);
    } else if (typeof v === typeof d) data[k] = v;
    else skipped.push(k);
  }
  return { data, skipped };
}
