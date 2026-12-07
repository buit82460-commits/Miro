import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/conversations/[id]/revoke — thu hồi approval trên shared boundary.
// BE: POST /conversations/{conv_id}/revoke {item}. Fail-closed 503 khi BE down.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const be = await beFetch(`/conversations/${encodeURIComponent(id)}/revoke`, {
    method: "POST",
    body: JSON.stringify({ item: body.item ?? 0 }),
  });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
