import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/workflows/[id]/revisions/[rev] — snapshot revision BE (immutable binding).
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; rev: string }> }) {
  const { id, rev } = await ctx.params;
  const be = await beFetch(`/workflows/${encodeURIComponent(id)}/revisions/${encodeURIComponent(rev)}`);
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
