import { z } from "zod";
import { requireApiUser } from "../../../../../server/auth";
import { apiError, parseJson, privateJson } from "../../../../../server/http";
import { advancePhase } from "../../../../../server/recovery-repository";

export async function POST(request: Request) {
  try {
    const input = await parseJson(request, z.object({ phaseIndex: z.number().int().min(0).max(20) }).strict());
    return privateJson(await advancePhase(await requireApiUser(request), input.phaseIndex));
  }
  catch (error) { return apiError(error); }
}
