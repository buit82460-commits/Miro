import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/library/assets/[id] -> BE GET /library/assets/{id}
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const be = await beFetch(`/library/assets/${encodeURIComponent(id)}`);
  if (!be.ok) return beUnavailable("BE_LIBRARY_UNAVAILABLE");
  return beForward(be.status, be.body);
}
