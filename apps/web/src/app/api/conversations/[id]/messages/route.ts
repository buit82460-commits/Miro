import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/conversations/[id]/messages — gửi message thật (BE POST /{id}/messages, field `message`).
// Trả message.accepted + turn_id ngay; client đọc kết quả qua stream/poll turn.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(`/conversations/${encodeURIComponent(id)}/messages`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
