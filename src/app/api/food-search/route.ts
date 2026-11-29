import { connection } from "next/server";
import { offSearch } from "@/lib/off";

export async function GET(req: Request) {
  await connection();
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return Response.json({ results: [] });
  try {
    return Response.json({ results: await offSearch(q.slice(0, 80)) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ results: [], error: "המאגר לא זמין כרגע" });
  }
}
