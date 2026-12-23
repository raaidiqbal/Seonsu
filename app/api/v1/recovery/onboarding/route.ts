import { z } from "zod";
import { AGES, DURATIONS, SPORTS } from "../../../../../lib/jeremy-protocols";
import { requireApiUser } from "../../../../../server/auth";
import { apiError, parseJson, privateJson } from "../../../../../server/http";
import { createRecovery } from "../../../../../server/recovery-repository";

const schema = z.object({
  age: z.enum(AGES), sport: z.enum(SPORTS),
  area: z.string().min(1).max(40), injury: z.string().min(1).max(40),
  severity: z.enum(["mild", "moderate"]),
  duration: z.string().refine(value => DURATIONS.some(item => item.id === value), "Choose an injury duration."),
  side: z.enum(["Left", "Right", "Both", "Not sure"]).default("Not sure"),
  acknowledged: z.literal(true),
}).strict();

export async function POST(request: Request) {
  try {
    const input = await parseJson(request, schema);
    const user = await requireApiUser(request);
    return privateJson(await createRecovery(user, { ...input, side: input.side ?? "Not sure" }));
  } catch (error) { return apiError(error); }
}
