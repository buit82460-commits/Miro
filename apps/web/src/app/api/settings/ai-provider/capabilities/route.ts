import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/settings/ai-provider/capabilities — capability probe thật (BE GET /settings/ai-provider/capabilities).
// Chưa config → {ok: false, error: PROVIDER_NOT_CONFIGURED}. Không bao giờ giả vờ bằng Fake.
export async function GET() {
  const be = await beFetch("/settings/ai-provider/capabilities");
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
