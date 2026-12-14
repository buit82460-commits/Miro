import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/studio/subtitles/[id] - passthrough BE GET /studio/subtitles/${encodeURIComponent(id)} (proxy beFetch, khong phu thuoc rewrite env).
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const be = await beFetch(`/studio/subtitles/${encodeURIComponent(id)}`);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
