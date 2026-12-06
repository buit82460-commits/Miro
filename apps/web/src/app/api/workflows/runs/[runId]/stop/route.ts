import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/workflows/runs/[runId]/stop — dung run that.
export async function POST(_req: Request, ctx: { params: Promise<{ runId: string }> }) {
  const { runId } = await ctx.params;
  const be = await beFetch(`/workflows/runs/${encodeURIComponent(runId)}/stop`, { method: "POST" });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
