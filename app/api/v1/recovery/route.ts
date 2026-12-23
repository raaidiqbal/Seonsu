import { getOrStartDemoSession } from "../../../../server/auth";
import { apiError } from "../../../../server/http";
import { snapshot } from "../../../../server/recovery-repository";

export async function GET(request: Request) {
  try {
    const { user, headers } = await getOrStartDemoSession(request);
    return Response.json(await snapshot(user), { headers });
  }
  catch (error) { return apiError(error); }
}
