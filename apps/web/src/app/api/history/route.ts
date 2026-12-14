import { beFetch, beForward, beUnavailable, pickParams } from "@/lib/be-proxy";

// GET /api/history — passthrough BE GET /history?date=&limit= (history/router.py).
// BE sở hữu state; BE down -> 503 fail-closed, không fallback fixture.
export async function GET(req: Request) {
  const q = pickParams(new URL(req.url), ["date", "limit"]);
  const be = await beFetch(`/history${q}`);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}

// POST /api/history — claim forward BE POST /history/claim (body? task_id/holder/...).
// 409 UNRECONCILED_ATTEMPT từ BE được forward nguyên status+body.
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch("/history/claim", { method: "POST", body: JSON.stringify(body) });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
