import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/projects/{id}/operations — passthrough BE; body {operation, expected_revision}
// forward nguyên (BE tự kiểm revision -> 409, op lạ -> 422).
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(`/projects/${encodeURIComponent(id)}/operations`, {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
