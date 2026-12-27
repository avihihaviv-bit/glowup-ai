import { z } from "zod";
import { aiEnabled, generatePlan } from "@/lib/ai/server";
import { errorResponse, noAI, readJSON } from "@/lib/ai/http";
import { ProfileContext } from "@/lib/schemas";
import { withUserAI } from "@/lib/ai/userKeys";

export const maxDuration = 300;

const Body = z.object({ profile: ProfileContext, context: z.string().max(4000).default("") });

async function handlePOST(req: Request) {
  if (!aiEnabled()) return noAI();
  try {
    const { profile, context } = Body.parse(await readJSON(req));
    return Response.json({ source: "ai", plan: await generatePlan(profile, context) });
  } catch (err) {
    return errorResponse(err);
  }
}

export const POST = withUserAI(handlePOST);
