import { beBase, beUnavailable } from "@/lib/be-proxy";

// GET /api/conversations/[id]/turns/[turnId]/stream — SSE passthrough 1-1.
// BE: GET /{conv}/turns/{turn}/stream?after_seq=N (replay từ after_seq).
// BFF không parse event — pipe byte-stream nguyên, giữ id:/event:/data: để client dedup bằng seq.
export async function GET(req: Request, ctx: { params: Promise<{ id: string; turnId: string }> }) {
  const { id, turnId } = await ctx.params;
  const afterSeq = new URL(req.url).searchParams.get("after_seq") ?? "0";
  const url =
    `${beBase()}/conversations/${encodeURIComponent(id)}` +
    `/turns/${encodeURIComponent(turnId)}/stream?after_seq=${encodeURIComponent(afterSeq)}`;
  let be: Response;
  try {
    be = await fetch(url, { headers: { Accept: "text/event-stream" } });
  } catch {
    return beUnavailable();
  }
  if (!be.ok || !be.body) {
    const errBody = await be.json().catch(() => null);
    if (errBody) return Response.json(errBody, { status: be.status });
    return beUnavailable();
  }
  return new Response(be.body, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-store",
      Connection: "keep-alive",
    },
  });
}
