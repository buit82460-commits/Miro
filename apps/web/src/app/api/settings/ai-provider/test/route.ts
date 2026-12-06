import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/settings/ai-provider/test — test kết nối thật (BE POST /settings/ai-provider/test).
export async function POST() {
  const be = await beFetch("/settings/ai-provider/test", { method: "POST", body: JSON.stringify({}) });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
