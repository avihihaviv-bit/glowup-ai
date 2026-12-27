import { aiEnabled, estimateMeal } from "@/lib/ai/server";
import { errorResponse, noAI, readJSON } from "@/lib/ai/http";
import { MealScanRequest } from "@/lib/schemas";
import { withUserAI } from "@/lib/ai/userKeys";

export const maxDuration = 120;

async function handlePOST(req: Request) {
  if (!aiEnabled()) return noAI();
  try {
    const body = MealScanRequest.parse(await readJSON(req));
    return Response.json({ source: "ai", estimate: await estimateMeal(body.image, body.profile) });
  } catch (err) {
    return errorResponse(err);
  }
}

export const POST = withUserAI(handlePOST);
