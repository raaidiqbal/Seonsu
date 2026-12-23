import { z } from "zod";
import { DURATIONS } from "../../../../../lib/jeremy-protocols";
import { requireApiUser } from "../../../../../server/auth";
import { apiError, parseJson, privateJson } from "../../../../../server/http";
import { updateDuration } from "../../../../../server/recovery-repository";

const schema = z.object({ duration: z.string().refine(value => DURATIONS.some(item => item.id === value), "Choose an injury duration.") }).strict();

export async function PATCH(request: Request) {
  try {
    const input = await parseJson(request, schema);
    const user = await requireApiUser(request);
    return privateJson(await updateDuration(user, input.duration));
  } catch (error) { return apiError(error); }
}
