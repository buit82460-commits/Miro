import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// PUT /api/projects/{id}/subtitles/{clipId} — passthrough BE PUT (patch {start,end,text}).
export async function PUT(req: Request, ctx: { params: Promise<{ id: string; clipId: string }> }) {
  const { id, clipId } = await ctx.params;
  const patch = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(
    `/projects/${encodeURIComponent(id)}/subtitles/${encodeURIComponent(clipId)}`,
    { method: "PUT", body: JSON.stringify(patch) },
  );
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
