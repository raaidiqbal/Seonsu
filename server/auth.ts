export type ApiUser = { id: string; email: string; displayName: string };

export function requireApiUser(request: Request): ApiUser {
  const id = request.headers.get("oai-authenticated-user-id");
  const email = request.headers.get("oai-authenticated-user-email");
  if (id && email) {
    const encoded = request.headers.get("oai-authenticated-user-full-name");
    const displayName = encoded && request.headers.get("oai-authenticated-user-full-name-encoding") === "percent-encoded-utf-8"
      ? safeDecode(encoded) ?? email
      : email;
    return { id, email, displayName };
  }
  if (process.env.NODE_ENV !== "production") return { id: "local-demo-user", email: "jordan@seonsu.local", displayName: "Jordan Miles" };
  throw new Response("Authentication required", { status: 401 });
}

function safeDecode(value: string) { try { return decodeURIComponent(value); } catch { return null; } }
