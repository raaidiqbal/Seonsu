import { requireApiUser } from "../../../../../server/auth";
import { apiError, privateJson, requireSameOrigin } from "../../../../../server/http";
import { resetDemo } from "../../../../../server/recovery-repository";

export async function POST(request: Request) {
  try {
    requireSameOrigin(request);
    return privateJson(await resetDemo(await requireApiUser(request)));
  } catch (error) { return apiError(error); }
}
