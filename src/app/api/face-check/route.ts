import { aiEnabled, faceCheck } from "@/lib/ai/server";
import { errorResponse, noAI, readJSON } from "@/lib/ai/http";
import { FaceCheckRequest } from "@/lib/schemas";
import { withUserAI } from "@/lib/ai/userKeys";

export const maxDuration = 120;

async function handlePOST(req: Request) {
  if (!aiEnabled()) return noAI();
  try {
    const body = FaceCheckRequest.parse(await readJSON(req));
    return Response.json({ source: "ai", result: await faceCheck(body.image, body.profile) });
  } catch (err) {
    return errorResponse(err);
  }
}

export const POST = withUserAI(handlePOST);
