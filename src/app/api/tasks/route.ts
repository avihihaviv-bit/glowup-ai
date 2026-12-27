import { z } from "zod";
import { aiEnabled, generateDailyTasks } from "@/lib/ai/server";
import { errorResponse, noAI, readJSON } from "@/lib/ai/http";
import { ProfileContext } from "@/lib/schemas";
import { withUserAI } from "@/lib/ai/userKeys";

export const maxDuration = 120;

const Body = z.object({
  profile: ProfileContext,
  context: z.string().max(4000).default(""),
  request: z.string().max(1000).default(""),
});

async function handlePOST(req: Request) {
  if (!aiEnabled()) return noAI();
  try {
    const { profile, context, request } = Body.parse(await readJSON(req));
    return Response.json({ source: "ai", ...(await generateDailyTasks(profile, context, request)) });
  } catch (err) {
    return errorResponse(err);
  }
}

export const POST = withUserAI(handlePOST);
