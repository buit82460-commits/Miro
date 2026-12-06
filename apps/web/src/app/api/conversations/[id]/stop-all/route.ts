import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/conversations/[id]/stop-all — dừng toàn bộ turn đang chạy (BE POST /{conv}/stop-all).
// BE yêu cầu {confirm: true} chống bấm nhầm — forward nguyên body để BE validate.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(`/conversations/${encodeURIComponent(id)}/stop-all`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
