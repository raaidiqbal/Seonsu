import { requireApiUser } from "../../../../../server/auth";
import { apiError } from "../../../../../server/http";
import { advancePhase } from "../../../../../server/recovery-repository";

export async function POST(request: Request) {
  try { return Response.json(await advancePhase(await requireApiUser(request))); }
  catch (error) { return apiError(error); }
}
