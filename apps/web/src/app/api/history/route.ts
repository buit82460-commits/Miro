import { beFetch, beForward, beUnavailable, pickParams } from "@/lib/be-proxy";

// GET /api/history — passthrough BE GET /history?date=&limit= (history/router.py).
// BE sở hữu state; BE down -> 503 fail-closed, không fallback fixture.
export async function GET(req: Request) {
  const q = pickParams(new URL(req.url), ["date", "limit"]);
  const be = await beFetch(`/history${q}`);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
