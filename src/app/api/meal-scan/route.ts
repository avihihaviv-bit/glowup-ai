import { aiEnabled, estimateMeal } from "@/lib/ai/server";
import { errorResponse, noAI } from "@/lib/ai/http";
import { MealScanRequest } from "@/lib/schemas";

export const maxDuration = 120;

export async function POST(req: Request) {
  if (!aiEnabled()) return noAI();
  try {
    const body = MealScanRequest.parse(await req.json());
    return Response.json({ source: "ai", estimate: await estimateMeal(body.image, body.profile) });
  } catch (err) {
    return errorResponse(err);
  }
}
