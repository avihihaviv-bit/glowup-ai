/** The coach's system prompt is grounded in the app's own checked knowledge. */
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { coachSystemPrompt, knowledgeBlock } from "../../src/lib/ai/server";

describe("coach grounding", () => {
  test("a trend question brings that trend's verdict and source into the prompt", () => {
    const p = coachSystemPrompt({ name: "נועם", age: 20 }, "{}", undefined, "האם שמן רוזמרין עובד לשיער?");
    assert.match(p, /ידע מאומת מהאפליקציה/);
    assert.match(p, /שמן רוזמרין/);
    assert.match(p, /פסיקה: עובד חלקית/);
    assert.match(p, /אל תמציא מקורות/);
  });
  test("a harmful trend is labeled harmful", () => {
    assert.match(coachSystemPrompt({}, "{}", undefined, "ספריי שיזוף לאף"), /מסוכן, לא לעשות/);
  });
  test("no knowledge block when nothing matches, and safety rules always stay", () => {
    const p = coachSystemPrompt({}, "{}", undefined, "capital of France xyzzy");
    assert.doesNotMatch(p, /ידע מאומת מהאפליקציה/);
    assert.match(p, /עקרונות בטיחות ואתיקה/);
  });
  test("the shared knowledge block serves concerns and modules too", () => {
    assert.match(knowledgeBlock("נשירת שיער ושמן רוזמרין"), /שמן רוזמרין/);
    assert.match(knowledgeBlock("שינה"), /שינה/);
    assert.equal(knowledgeBlock("capital of France xyzzy"), "");
  });
});
