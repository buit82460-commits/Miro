import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/workflows/runs/[runId]/retry — retry node failed/unknown (BE guard side-effect).
export async function POST(req: Request, ctx: { params: Promise<{ runId: string }> }) {
  const { runId } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(`/workflows/runs/${encodeURIComponent(runId)}/retry`, {
    method: "POST",
    body: JSON.stringify({ node_id: body.node_id ?? body.nodeId ?? "" }),
  });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
