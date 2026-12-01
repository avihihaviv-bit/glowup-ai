import { aiEnabled, moduleAdvice } from "@/lib/ai/server";
import { errorResponse, noAI } from "@/lib/ai/http";
import { ModuleAIRequest } from "@/lib/schemas";

export const maxDuration = 120;

export async function POST(req: Request) {
  if (!aiEnabled()) return noAI();
  try {
    const body = ModuleAIRequest.parse(await req.json());
    return Response.json({ source: "ai", advice: await moduleAdvice(body) });
  } catch (err) {
    return errorResponse(err);
  }
}
