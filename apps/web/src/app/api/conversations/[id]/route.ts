import { beFetch, beForward, beUnavailable, pickParams } from "@/lib/be-proxy";

// GET /api/conversations/[id] — lịch sử hội thoại thật (BE GET /conversations/{id}).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const q = pickParams(new URL(req.url), ["limit"]);
  const be = await beFetch(`/conversations/${encodeURIComponent(id)}${q}`);
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
