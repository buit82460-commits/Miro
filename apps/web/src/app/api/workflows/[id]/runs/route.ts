import { beFetch, beForward, beUnavailable, pickParams } from "@/lib/be-proxy";

// GET /api/workflows/[id]/runs — lich su run BE (Run History).
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const q = pickParams(new URL(req.url), ["limit"]);
  const be = await beFetch(`/workflows/${encodeURIComponent(id)}/runs${q}`);
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}

// POST /api/workflows/[id]/runs — start manual run that (BE POST /workflows/{wid}/runs).
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(`/workflows/${encodeURIComponent(id)}/runs`, {
    method: "POST",
    body: JSON.stringify({ inputs: body.inputs ?? {}, trigger: "manual" }),
  });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
