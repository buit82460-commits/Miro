import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/conversations/[id]/approve — grant scope trên shared authorization boundary.
// BE: POST /conversations/{conv_id}/approve {item, scope, revision}. Fail-closed 503 khi BE down.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json().catch(() => ({}));
  const be = await beFetch(`/conversations/${encodeURIComponent(id)}/approve`, {
    method: "POST",
    body: JSON.stringify({ item: body.item ?? 0, scope: body.scope ?? "library", revision: body.revision ?? 1 }),
  });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
