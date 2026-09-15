import { z } from "zod";
import { requireApiUser } from "../../../../../server/auth";
import { apiError, isoDate, parseJson } from "../../../../../server/http";
import { setExercise } from "../../../../../server/recovery-repository";

const schema = z.object({ exerciseId: z.string().min(1).max(80), completed: z.boolean(), completedDate: isoDate }).strict();

export async function PATCH(request: Request) {
  try { const input = await parseJson(request, schema); return Response.json(await setExercise(await requireApiUser(request), input.exerciseId, input.completed, input.completedDate)); }
  catch (error) { return apiError(error); }
}
