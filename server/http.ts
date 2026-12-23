import { z, type ZodType } from "zod";

export async function parseJson<T>(request: Request, schema: ZodType<T>): Promise<T> {
  requireSameOrigin(request);
  try { return schema.parse(await request.json()); }
  catch (error) {
    if (error instanceof SyntaxError) throw new ApiProblem(400, "Invalid JSON request.");
    throw error;
  }
}

export class ApiProblem extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

export function requireSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if ((origin && origin !== new URL(request.url).origin) || request.headers.get("sec-fetch-site") === "cross-site") {
    throw new ApiProblem(403, "Request origin is not allowed.");
  }
}

export function privateJson(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "cache-control": "private, no-store" } });
}

export function apiError(error: unknown) {
  if (error instanceof Response) return error;
  if (error instanceof ApiProblem) return privateJson({ error: error.message }, error.status);
  if (error instanceof z.ZodError) return privateJson({ error: "Invalid request", issues: error.issues }, 422);
  console.error("Recovery API error", error instanceof Error ? error.name : "Unknown");
  return privateJson({ error: "The recovery service is temporarily unavailable." }, 500);
}

export const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(value + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}, "Enter a valid calendar date.");
