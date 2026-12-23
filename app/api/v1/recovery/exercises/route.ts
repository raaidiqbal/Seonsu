import { z } from "zod";
import { requireApiUser } from "../../../../../server/auth";
import { apiError, isoDate, parseJson, privateJson } from "../../../../../server/http";
import { setExercise } from "../../../../../server/recovery-repository";

const schema = z.object({ exerciseId: z.string().min(1).max(80), completed: z.boolean(), completedDate: isoDate, phaseIndex: z.number().int().min(0).max(20).optional() }).strict();

export async function PATCH(request: Request) {
  try { const input = await parseJson(request, schema); return privateJson(await setExercise(await requireApiUser(request), input.exerciseId, input.completed, input.completedDate, input.phaseIndex)); }
  catch (error) { return apiError(error); }
}
