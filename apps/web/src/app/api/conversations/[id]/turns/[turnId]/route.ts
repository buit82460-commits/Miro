import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/conversations/[id]/turns/[turnId] — trạng thái turn thật (BE GET /{conv}/turns/{turn}).
export async function GET(_req: Request, ctx: { params: Promise<{ id: string; turnId: string }> }) {
  const { id, turnId } = await ctx.params;
  const be = await beFetch(
    `/conversations/${encodeURIComponent(id)}/turns/${encodeURIComponent(turnId)}`,
  );
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
