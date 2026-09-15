import { beginGoogleSignIn } from "../../../../server/auth";
import { apiError } from "../../../../server/http";

export async function GET(request: Request) {
  try { return await beginGoogleSignIn(request); }
  catch (error) { return apiError(error); }
}
