import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/library/collections/[id] -> BE GET /library/collections/{id}
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const be = await beFetch(`/library/collections/${encodeURIComponent(id)}`);
  if (!be.ok) return beUnavailable("BE_LIBRARY_UNAVAILABLE");
  return beForward(be.status, be.body);
}
