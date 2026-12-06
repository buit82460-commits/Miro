import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/conversations/[id]/follow-up — follow-up 1 turn đã xong (BE POST /{conv}/follow-up).
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(`/conversations/${encodeURIComponent(id)}/follow-up`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
