import { signOut } from "../../../../server/auth";

export async function POST(request: Request) { return signOut(request); }
