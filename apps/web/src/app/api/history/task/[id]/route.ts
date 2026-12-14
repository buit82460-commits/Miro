import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/history/task/{id} — passthrough BE GET /history/task/{id}.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const be = await beFetch(`/history/task/${encodeURIComponent(id)}`);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
