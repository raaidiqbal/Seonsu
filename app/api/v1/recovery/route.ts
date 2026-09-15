import { requireApiUser } from "../../../../server/auth";
import { apiError } from "../../../../server/http";
import { snapshot } from "../../../../server/recovery-repository";

export async function GET(request: Request) {
  try { return Response.json(await snapshot(await requireApiUser(request)), { headers: { "cache-control": "private, no-store" } }); }
  catch (error) { return apiError(error); }
}
