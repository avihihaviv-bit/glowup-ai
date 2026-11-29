import "server-only";

/** Open Food Facts search (public, no key): real label nutrition per 100 g for packaged foods. */
export interface OffFood {
  code: string;
  name: string;
  brand: string;
  kcal: number | null;
  protein: number | null;
  carbs: number | null;
  fat: number | null;
  url: string;
}

const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.round(v * 10) / 10 : null);

export async function offSearch(q: string): Promise<OffFood[]> {
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=12&fields=code,product_name,product_name_he,brands,nutriments`;
  const r = await fetch(url, { headers: { "User-Agent": "GlowupAI/1.0 (personal app)" }, signal: AbortSignal.timeout(9000) });
  if (!r.ok) return [];
  const d = (await r.json()) as { products?: Record<string, unknown>[] };
  return (d.products ?? [])
    .map((p) => {
      const n = (p.nutriments ?? {}) as Record<string, unknown>;
      const name = String(p.product_name_he || p.product_name || "").trim();
      return {
        code: String(p.code ?? ""),
        name,
        brand: String(p.brands ?? "").split(",")[0].trim(),
        kcal: num(n["energy-kcal_100g"]),
        protein: num(n.proteins_100g),
        carbs: num(n.carbohydrates_100g),
        fat: num(n.fat_100g),
        url: p.code ? `https://world.openfoodfacts.org/product/${p.code}` : "",
      };
    })
    .filter((x) => x.name && x.kcal !== null);
}
