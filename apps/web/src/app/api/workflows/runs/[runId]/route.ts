import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/workflows/runs/[runId] — trang thai run BE (status + node_runs).
export async function GET(_req: Request, ctx: { params: Promise<{ runId: string }> }) {
  const { runId } = await ctx.params;
  const be = await beFetch(`/workflows/runs/${encodeURIComponent(runId)}`);
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
