import clsx, { type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-4)}`;
}

/** Local date key yyyy-mm-dd */
export function dateKey(d: Date = new Date()) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseKey(key: string) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Exact age (years + months) from a yyyy-mm-dd date of birth. */
export function exactAge(dob: string, now = new Date()) {
  const [y, m, d] = dob.split("-").map(Number);
  if (!y || !m || !d) return null;
  let months = (now.getFullYear() - y) * 12 + (now.getMonth() + 1 - m);
  if (now.getDate() < d) months -= 1;
  if (months < 0) return null;
  return { years: Math.floor(months / 12), months: months % 12 };
}

export function addDays(key: string, n: number) {
  const d = parseKey(key);
  d.setDate(d.getDate() + n);
  return dateKey(d);
}

export function daysBetween(a: string, b: string) {
  return Math.round((parseKey(b).getTime() - parseKey(a).getTime()) / 86400000);
}

export function lastNDays(n: number, end: string = dateKey()) {
  return Array.from({ length: n }, (_, i) => addDays(end, i - (n - 1)));
}

const HE_DAYS = ["א׳", "ב׳", "ג׳", "ד׳", "ה׳", "ו׳", "ש׳"];
export function heDayShort(key: string) {
  return HE_DAYS[parseKey(key).getDay()];
}

export function heDate(key: string) {
  return parseKey(key).toLocaleDateString("he-IL", { day: "numeric", month: "short" });
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return "לילה טוב";
  if (h < 12) return "בוקר טוב";
  if (h < 17) return "צהריים טובים";
  if (h < 21) return "ערב טוב";
  return "לילה טוב";
}

export const CATEGORY_META: Record<string, { label: string; color: string; emoji: string }> = {
  skin: { label: "טיפוח עור", color: "#1068eb", emoji: "" },
  hair: { label: "שיער", color: "#174ea6", emoji: "" },
  style: { label: "סטייל", color: "#1a70cb", emoji: "" },
  fitness: { label: "כושר", color: "#1f6ecf", emoji: "" },
  posture: { label: "יציבה", color: "#1873ba", emoji: "" },
  sleep: { label: "שינה", color: "#446dbc", emoji: "" },
  nutrition: { label: "תזונה", color: "#2974af", emoji: "" },
  mindset: { label: "ביטחון ותודעה", color: "#4f6fa8", emoji: "" },
};
export const now = () => Date.now();

/** A query parameter of the current page. Also reads one after the hash ("#/coach?q=..."), as the static preview routes that way. */
export function queryParam(name: string): string | null {
  if (typeof window === "undefined") return null;
  const direct = new URLSearchParams(window.location.search).get(name);
  if (direct !== null) return direct;
  const i = window.location.hash.indexOf("?");
  return i >= 0 ? new URLSearchParams(window.location.hash.slice(i + 1)).get(name) : null;
}
