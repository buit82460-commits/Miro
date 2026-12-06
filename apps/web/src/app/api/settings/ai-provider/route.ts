import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/settings/ai-provider — config public thật (BE GET /settings/ai-provider).
// Fail-closed: BE down → 503, không fallback mock.
export async function GET() {
  const be = await beFetch("/settings/ai-provider");
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}

// PUT /api/settings/ai-provider — cập nhật config thật (BE PUT /settings/ai-provider).
export async function PUT(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch("/settings/ai-provider", { method: "PUT", body: JSON.stringify(body) });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
