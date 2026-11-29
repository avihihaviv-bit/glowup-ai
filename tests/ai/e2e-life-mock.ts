/** Mock providers for the lifestyle-module e2e test: answers module advice or meal estimates by request type. */
import http from "node:http";
import { startMock } from "./mockProviders";

async function main() {
  const m = await startMock();
  m.setAnswer((p, body) => {
    const sys = JSON.stringify(body ?? {});
    if (sys.includes("מתחת לגיל 18")) console.log("MINOR_RULE_SENT");
    if (sys.includes("ער״ן")) console.log("CRISIS_RESOURCE_SENT");
    if (sys.includes("מעריך ארוחות")) return { recognizable: true, description: `ארוחה (${p})`, items: [{ name: "אורז", portion: "כוס", grams: 150, kcal: 195, protein: 4, carbs: 42, fat: 0.5 }, { name: "חזה עוף", portion: "מנה", grams: 120, kcal: 198, protein: 37, carbs: 0, fat: 4 }], confidence: "medium", uncertainty: ["כמות השמן"], suggestions: ["להוסיף ירק"] };
    return { summary: `המלצה מ-${p}`, actions: [{ title: "להקדים שינה ב-15 דקות", why: "ממוצע שינה נמוך", minutes: 0 }], routine: [{ step: "מסכים כבויים", minutes: 1 }], tips: ["עקביות"], cautions: [], productTypes: ["מסכת שינה"] };
  });
  const port = Number(process.env.MOCK_PORT || 4011);
  const target = new URL(m.url);
  http.createServer((req, res) => {
    const up = http.request({ host: target.hostname, port: target.port, path: req.url, method: req.method, headers: req.headers }, (r) => {
      res.writeHead(r.statusCode ?? 500, r.headers);
      r.pipe(res);
    });
    req.pipe(up);
  }).listen(port, () => console.log(`life mock on ${port}`));
  setInterval(() => {}, 1 << 30);
}
main();
