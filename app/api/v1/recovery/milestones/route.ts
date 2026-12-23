import { z } from "zod";
import { requireApiUser } from "../../../../../server/auth";
import { apiError, parseJson, privateJson } from "../../../../../server/http";
import { setMilestone } from "../../../../../server/recovery-repository";

const schema = z.object({ milestoneIndex: z.number().int().min(0).max(20), completed: z.boolean(), phaseIndex: z.number().int().min(0).max(20).optional() }).strict();

export async function PATCH(request: Request) {
  try { const input = await parseJson(request, schema); return privateJson(await setMilestone(await requireApiUser(request), input.milestoneIndex, input.completed, input.phaseIndex)); }
  catch (error) { return apiError(error); }
}
