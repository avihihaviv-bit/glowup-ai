/** Pure logic behind the face routines, morning check and color quiz. Run: npm run test:unit */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { LIVE_MOVES, ROUTINES, nextRep, routineSeconds, suggestRoutine } from "../../src/data/routines";
import { facePatterns, puffScore, yesterdayMealFactors } from "../../src/lib/faceCheck";
import { PALETTES, UNDERTONE_Q, scoreUndertone } from "../../src/data/colors";
import type { FaceCheck, Meal } from "../../src/lib/life";

const fc = (date: string, face: number, f: Partial<FaceCheck["factors"]> = {}, ai?: FaceCheck["ai"]): FaceCheck => ({
  id: date, date, time: "08:00", face, underEye: face, ai,
  factors: { salty: false, alcohol: false, lateMeal: false, workout: false, cried: false, ...f },
});

describe("live rep counter", () => {
  const jaw = LIVE_MOVES.find((m) => m.id === "jaw")!;
  test("counts one rep only after going up then down", () => {
    let s = { up: false, reps: 0 };
    for (const v of [0.05, 0.2, 0.4, 0.3, 0.2, 0.1, 0.05]) s = nextRep(s, v, jaw);
    assert.equal(s.reps, 1);
  });
  test("jitter between thresholds does not count", () => {
    let s = { up: false, reps: 0 };
    for (const v of [0.2, 0.3, 0.2, 0.3, 0.15]) s = nextRep(s, v, jaw);
    assert.equal(s.reps, 0);
  });
  test("every move has down < up", () => { for (const m of LIVE_MOVES) assert.ok(m.down < m.up, m.id); });
});

describe("routines", () => {
  test("all routines have steps, sources and honest text", () => {
    for (const r of ROUTINES) {
      assert.ok(r.steps.length > 0 && routineSeconds(r) > 0, r.id);
      assert.ok(r.sources.length > 0 && r.honest.length > 10, r.id);
    }
  });
  test("suggestion follows the morning check and the hour", () => {
    assert.equal(suggestRoutine({ face: 1, underEye: 3 }, 9).id, "eye-rest");
    assert.equal(suggestRoutine({ face: 3, underEye: 1 }, 15).id, "depuff-am");
    assert.equal(suggestRoutine(undefined, 21).id, "evening-release");
    assert.equal(suggestRoutine(undefined, 14).id, "jaw-neck");
  });
});

describe("morning face check", () => {
  test("score uses usable AI estimate, else self-rating", () => {
    assert.equal(puffScore(fc("2026-01-01", 2)), 5);
    assert.equal(puffScore(fc("2026-01-01", 2, {}, { photoUsable: true, puffiness: 3, underEye: 1, cheeks: 1, jaw: 0, lighting: "", note: "", source: "ai" })), 3);
    assert.equal(puffScore(fc("2026-01-01", 4, {}, { photoUsable: false, puffiness: 0, underEye: 0, cheeks: 0, jaw: 0, lighting: "", note: "", source: "ai" })), 10);
  });
  test("patterns need 3 mornings with and without", () => {
    const few = [fc("d1", 3, { salty: true }), fc("d2", 3, { salty: true }), fc("d3", 1), fc("d4", 1), fc("d5", 1)];
    assert.equal(facePatterns(few).find((p) => p.key === "salty"), undefined);
    const enough = [...few, fc("d6", 3, { salty: true })];
    const p = facePatterns(enough).find((x) => x.key === "salty")!;
    assert.equal(p.nWith, 3);
    assert.ok(p.withAvg > p.withoutAvg);
  });
  test("sleep pattern ignores mornings without sleep data", () => {
    const xs = [1, 2, 3].map((i) => fc(`a${i}`, 3, { sleepH: 5 })).concat([1, 2, 3].map((i) => fc(`b${i}`, 0, { sleepH: 8 })), [fc("c", 4)]);
    const p = facePatterns(xs).find((x) => x.key === "sleep")!;
    assert.equal(p.nWith + p.nWithout, 6);
  });
  test("yesterday meals give salty / late factors", () => {
    const meals = [{ date: "2026-01-01", time: "21:30", salty: true }, { date: "2026-01-02", time: "08:00" }] as Meal[];
    assert.deepEqual(yesterdayMealFactors(meals, "2026-01-01"), { salty: true, lateMeal: true });
    assert.deepEqual(yesterdayMealFactors(meals, "2026-01-02"), { salty: false, lateMeal: false });
  });
});

describe("color quiz", () => {
  test("clear answers give warm / cool, mixed gives neutral", () => {
    const pick = (i: number) => Object.fromEntries(UNDERTONE_Q.map((q) => [q.id, q.options[i].value]));
    assert.equal(scoreUndertone(pick(0)), "warm");
    assert.equal(scoreUndertone(pick(1)), "cool");
    assert.equal(scoreUndertone(pick(2)), "neutral");
    assert.equal(scoreUndertone({ veins: "green", jewelry: "silver" }), "neutral");
  });
  test("palettes have valid hex colors", () => {
    for (const p of Object.values(PALETTES)) for (const s of [...p.best, ...p.neutrals, ...p.careful]) assert.match(s.hex, /^#[0-9A-F]{6}$/i);
  });
});

describe("pattern scale", () => {
  test("patterns use self-ratings even when some mornings have AI estimates", () => {
    const ai = (n: number) => ({ photoUsable: true, puffiness: n, underEye: 0, cheeks: 0, jaw: 0, lighting: "", note: "", source: "ai" as const });
    // Salty mornings feel puffy (self 3/4) but have low AI scores; non-salty mornings feel fine.
    const xs = [1, 2, 3].map((i) => fc(`s${i}`, 3, { salty: true }, ai(1))).concat([1, 2, 3].map((i) => fc(`n${i}`, 1)));
    const p = facePatterns(xs).find((x) => x.key === "salty")!;
    assert.ok(p.withAvg > p.withoutAvg, `${p.withAvg} vs ${p.withoutAvg}`);
  });
});

import { TRENDS, VIDEOS } from "../../src/data/trends";
describe("trend data", () => {
  test("ids are unique and every video reference exists and is used", () => {
    const vids = new Set(VIDEOS.map((v) => v.id));
    assert.equal(vids.size, VIDEOS.length);
    assert.equal(new Set(TRENDS.map((t) => t.id)).size, TRENDS.length);
    for (const t of TRENDS) for (const v of t.videos) assert.ok(vids.has(v), `${t.id} -> ${v}`);
    const used = new Set(TRENDS.flatMap((t) => t.videos));
    for (const v of VIDEOS) assert.ok(used.has(v.id), `unused video ${v.id}`);
  });
  test("harmful items never offer an 'add to routine' task", () => {
    for (const t of TRENDS) if (t.verdict === "harmful" || t.verdict === "careful") assert.equal(t.task, undefined, t.id);
  });
});

import { TIPS, TIP_CATEGORY } from "../../src/data/tips";
describe("tip library", () => {
  test("tip ids are unique and every category has a label", () => {
    const ids = TIPS.map((t) => t.id);
    assert.deepEqual(ids.filter((x, i) => ids.indexOf(x) !== i), []);
    for (const t of TIPS) assert.ok(TIP_CATEGORY[t.category], `no label for ${t.category}`);
  });
});

import { kbAnswer, kbContext, searchKB, tokens } from "../../src/lib/kb";
describe("coach knowledge search", () => {
  const top = (q: string) => {
    const h = searchKB(q, 5)[0];
    return h ? (h.kind === "trend" ? h.trend.id : h.tip.id) : null;
  };
  test("finds the checked trend for 'does X work' questions", () => {
    assert.equal(top("האם שמן רוזמרין עובד?"), "rosemary-oil");
    assert.equal(top("bone smashing עובד?"), "bone-smashing");
    assert.equal(top("ספריי שיזוף לאף"), "nasal-tanning");
    assert.equal(top("mewing"), "mewing");
  });
  test("Hebrew prefixes and English synonyms connect", () => {
    assert.ok(tokens("בשינה").includes("שינה"));
    const ids = searchKB("איך להעלות טסטוסטרון?", 6).map((h) => h.id);
    assert.ok(ids.includes("TS12"), ids.join(","));
  });
  test("short words do not match inside other words", () => {
    const ids = searchKB("תרגילים לגב רחב", 6).map((h) => h.id);
    assert.ok(ids.includes("VS03"), ids.join(","));
  });
  test("nothing relevant gives no answer", () => {
    assert.deepEqual(searchKB("capital of France xyzzy", 5), []);
    assert.equal(kbAnswer([]), null);
  });
  test("prompt context carries the verdict and source org, answers carry links", () => {
    const hits = searchKB("ספריי שיזוף לאף", 3);
    assert.match(kbContext(hits), /מסוכן, לא לעשות/);
    assert.match(kbAnswer(hits) ?? "", /\]\(https:\/\//);
  });
});

import { kbConcern } from "../../src/lib/kb";
describe("concerns demo from the knowledge base", () => {
  test("a concern's own words bring matching steps and checked verdicts", () => {
    const r = kbConcern("נפיחות בבטן אחרי אוכל");
    assert.ok(r.count > 0);
    assert.ok(r.steps.some((s) => /נפיחות|Debloat/.test(s.title)), JSON.stringify(r.steps.map((s) => s.title)));
    const lash = kbConcern("רוצה לגדל ריסים עם שמן קיק");
    assert.ok(lash.verdicts.some((v) => v.includes("שמן קיק") && v.includes("לא מוכח")), lash.verdicts.join(" | "));
  });
  test("unrelated text gives nothing to add", () => {
    assert.equal(kbConcern("capital of France xyzzy").count, 0);
  });
});

import { exactAge } from "../../src/lib/utils";
describe("age from date of birth", () => {
  test("counts birthdays exactly", () => {
    const now = new Date(2026, 2, 1); // 1 March 2026
    assert.equal(exactAge("2013-03-02", now)?.years, 12);
    assert.equal(exactAge("2013-03-01", now)?.years, 13);
    assert.equal(exactAge("2027-01-01", now), null);
    assert.equal(exactAge("bad", now), null);
  });
});

import { buildBackup, parseBackup } from "../../src/lib/backup";
import { initial } from "../../src/lib/store";
describe("backup export and import", () => {
  const profile = { name: "נועם", age: 13, dob: "2013-03-02", goals: ["skin"], minutesPerDay: 30, lifestyle: {}, units: "metric", growthSex: "", gender: "", budget: "low", skinType: "dry", fitnessLevel: "beginner", createdAt: "x" };
  test("every saved field survives a round trip", () => {
    const state = { ...initial, profile, sleepLog: { "2026-01-01": { hours: 8 } }, water: { "2026-01-01": [250] }, habits: [{ id: "h1" }], journal: [{ id: "j1" }], wardrobe: [{ id: "w1" }], tipFavorites: ["TS01"], cupMl: 300 };
    const file = JSON.parse(JSON.stringify(buildBackup(state, initial)));
    const res = parseBackup(file, initial)!;
    assert.deepEqual(res.skipped, []);
    const skip = ["theme", "sidebarCollapsed", "remindersFired", "advancedRatings"];
    for (const k of Object.keys(initial)) if (!skip.includes(k)) assert.deepEqual(res.data[k], JSON.parse(JSON.stringify((state as Record<string, unknown>)[k])), k);
  });
  test("damaged fields are left out, not saved", () => {
    const res = parseBackup({ profile, habits: "oops", water: { a: 5, b: [1] }, plan: { startDate: "2026-01-01" }, concerns: [null, { id: "c" }], sleepGoal: { bed: 5 }, lang: "xx" }, initial)!;
    assert.deepEqual(res.skipped.sort(), ["habits", "lang", "plan"]);
    assert.deepEqual(res.data.water, { b: [1] });
    assert.deepEqual(res.data.concerns, [{ id: "c" }]);
    assert.deepEqual(res.data.sleepGoal, initial.sleepGoal);
  });
  test("a file that isn't a backup is refused, and consent is never imported", () => {
    for (const bad of [null, [], {}, { profile: {} }, { profile: { name: "x", age: "old" } }]) assert.equal(parseBackup(bad, initial), null);
    assert.equal("advancedRatings" in parseBackup({ profile, advancedRatings: true }, initial)!.data, false);
  });
  test("an old backup (version 1) still imports", () => {
    const res = parseBackup({ version: 1, profile, favorites: ["a"], manualFaceShape: "oval", lang: "he" }, initial)!;
    assert.deepEqual(res.skipped, []);
    assert.equal(res.data.manualFaceShape, "oval");
  });
});
