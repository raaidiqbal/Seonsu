import { signOut } from "../../../../server/auth";
import { apiError, requireSameOrigin } from "../../../../server/http";

export async function POST(request: Request) {
  try { requireSameOrigin(request); return await signOut(request); }
  catch (error) { return apiError(error); }
}
