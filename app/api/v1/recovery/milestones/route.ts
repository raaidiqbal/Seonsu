import { z } from "zod";
import { requireApiUser } from "../../../../../server/auth";
import { apiError, parseJson } from "../../../../../server/http";
import { setMilestone } from "../../../../../server/recovery-repository";

const schema = z.object({ milestoneIndex: z.number().int().min(0).max(20), completed: z.boolean() }).strict();

export async function PATCH(request: Request) {
  try { const input = await parseJson(request, schema); return Response.json(await setMilestone(await requireApiUser(request), input.milestoneIndex, input.completed)); }
  catch (error) { return apiError(error); }
}
