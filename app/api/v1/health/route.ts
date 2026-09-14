export async function GET() {
  return Response.json({ status: "ok", service: "seonsu-api", version: "1", timestamp: new Date().toISOString() }, { headers: { "cache-control": "no-store" } });
}
