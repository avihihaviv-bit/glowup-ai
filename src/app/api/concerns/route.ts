import { aiEnabled, analyzeConcern } from "@/lib/ai/server";
import { errorResponse, noAI } from "@/lib/ai/http";
import { ConcernAnalyzeRequest } from "@/lib/schemas";
import { withUserAI } from "@/lib/ai/userKeys";

export const maxDuration = 120;

async function handlePOST(req: Request) {
  if (!aiEnabled()) return noAI();
  try {
    const body = ConcernAnalyzeRequest.parse(await req.json());
    return Response.json({ source: "ai", analysis: await analyzeConcern(body) });
  } catch (err) {
    return errorResponse(err);
  }
}

export const POST = withUserAI(handlePOST);
