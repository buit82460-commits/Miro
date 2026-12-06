import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/workflows/runs/[runId]/approve — duyet/tu choi approval gate that.
export async function POST(req: Request, ctx: { params: Promise<{ runId: string }> }) {
  const { runId } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(`/workflows/runs/${encodeURIComponent(runId)}/approve`, {
    method: "POST",
    body: JSON.stringify({ node_id: body.node_id ?? body.nodeId ?? "", approved: body.approved ?? true }),
  });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
