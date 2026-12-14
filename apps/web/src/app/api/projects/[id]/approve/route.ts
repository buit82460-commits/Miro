import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/projects/{id}/approve — passthrough BE (422 khi chưa render cuối, forward nguyên).
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const be = await beFetch(`/projects/${encodeURIComponent(id)}/approve`, { method: "POST" });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
