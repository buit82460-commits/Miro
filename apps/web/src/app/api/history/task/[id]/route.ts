import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/history/task/{id} — passthrough BE GET /history/task/{id}.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const be = await beFetch(`/history/task/${encodeURIComponent(id)}`);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}

// POST /api/history/task/{id} — mutate forward BE POST /history/task/{id}/mutate
// (transfer_to > heartbeat > checkpoint > state; rỗng -> 400 NOTHING_TO_DO).
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(`/history/task/${encodeURIComponent(id)}/mutate`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
