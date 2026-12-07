import { aiEnabled, analyze } from "@/lib/ai/server";
import { errorResponse, noAI } from "@/lib/ai/http";
import { AnalyzeRequest } from "@/lib/schemas";
import { withUserAI } from "@/lib/ai/userKeys";

export const maxDuration = 120;

async function handlePOST(req: Request) {
  if (!aiEnabled()) return noAI();
  try {
    const body = AnalyzeRequest.parse(await req.json());
    return Response.json(await analyze(body));
  } catch (err) {
    return errorResponse(err);
  }
}

export const POST = withUserAI(handlePOST);
