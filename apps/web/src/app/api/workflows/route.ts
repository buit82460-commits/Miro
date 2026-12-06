import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/workflows — BE-first. Fail-closed 503 khi BE down, khong bia workflow.
export async function GET() {
  const be = await beFetch("/workflows");
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}

// POST /api/workflows — tao workflow that (BE POST /workflows).
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch("/workflows", { method: "POST", body: JSON.stringify(body) });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
