import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/projects/{id}/renders — passthrough BE POST /projects/{id}/renders {preview}.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as { preview?: boolean };
  const be = await beFetch(`/projects/${encodeURIComponent(id)}/renders`, {
    method: "POST",
    body: JSON.stringify({ preview: body.preview ?? true }),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
