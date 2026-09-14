import { z, type ZodType } from "zod";

export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<T> {
  return schema.parse(await request.json());
}

export function apiError(error: unknown) {
  if (error instanceof Response) return error;
  if (error instanceof z.ZodError) return Response.json({ error: "Invalid request", issues: error.issues }, { status: 422 });
  const message = error instanceof Error ? error.message : "Unexpected server error";
  const status = message.includes("does not belong") || message.includes("not satisfied") ? 409 : 500;
  return Response.json({ error: message }, { status });
}

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
