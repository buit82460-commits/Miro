import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/conversations/[id]/turns/[turnId]/stop — dừng 1 turn (BE POST /{conv}/turns/{turn}/stop).
export async function POST(_req: Request, ctx: { params: Promise<{ id: string; turnId: string }> }) {
  const { id, turnId } = await ctx.params;
  const be = await beFetch(
    `/conversations/${encodeURIComponent(id)}/turns/${encodeURIComponent(turnId)}/stop`,
    { method: "POST", body: JSON.stringify({}) },
  );
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
