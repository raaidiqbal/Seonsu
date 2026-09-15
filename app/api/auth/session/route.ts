import { getSessionUser } from "../../../../server/auth";

export async function GET(request: Request) {
  const user = await getSessionUser(request);
  return user ? Response.json({ user }, { headers: { "cache-control": "private, no-store" } }) : Response.json({ user: null }, { status: 401, headers: { "cache-control": "private, no-store" } });
}
