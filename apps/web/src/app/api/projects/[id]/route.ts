import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/projects/{id} — passthrough BE GET /projects/{id} (routers/projects.py).
// BE down -> 503 fail-closed, không fallback fixture.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const be = await beFetch(`/projects/${encodeURIComponent(id)}`);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
