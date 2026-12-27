import { aiEnabled, analyzeFaceScan } from "@/lib/ai/server";
import { errorResponse, noAI, readJSON } from "@/lib/ai/http";
import { FaceScanRequest } from "@/lib/schemas";
import { withUserAI } from "@/lib/ai/userKeys";

export const maxDuration = 180;

async function handlePOST(req: Request) {
  if (!aiEnabled()) return noAI();
  try {
    const body = FaceScanRequest.parse(await readJSON(req));
    return Response.json({ source: "ai", report: await analyzeFaceScan(body) });
  } catch (err) {
    return errorResponse(err);
  }
}

export const POST = withUserAI(handlePOST);
