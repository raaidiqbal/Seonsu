import { finishGoogleSignIn } from "../../../../../server/auth";

export async function GET(request: Request) { return finishGoogleSignIn(request); }
