import { z } from "zod";
import { requireApiUser } from "../../../../../server/auth";
import { apiError, isoDate, parseJson, privateJson } from "../../../../../server/http";
import { saveCheckIn } from "../../../../../server/recovery-repository";

const schema = z.object({ entryDate: isoDate, pain: z.number().int().min(0).max(10), swelling: z.enum(["less", "same", "more"]), confidence: z.number().int().min(0).max(10), note: z.string().trim().max(180).default("") }).strict();

export async function POST(request: Request) {
  try { const input = await parseJson(request, schema); return privateJson(await saveCheckIn(await requireApiUser(request), { ...input, note: input.note ?? "" })); }
  catch (error) { return apiError(error); }
}
