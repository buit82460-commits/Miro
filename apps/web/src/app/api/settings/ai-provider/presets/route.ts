import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/settings/ai-provider/presets — presets adapter đã xác minh (BE GET /settings/ai-provider/presets).
export async function GET() {
  const be = await beFetch("/settings/ai-provider/presets");
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
