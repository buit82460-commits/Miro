import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/workflows/[id] — chi tiet workflow BE.
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const be = await beFetch(`/workflows/${encodeURIComponent(id)}`);
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}

// PUT /api/workflows/[id] — cap nhat (tao revision moi) tren BE.
export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch(`/workflows/${encodeURIComponent(id)}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}

// DELETE /api/workflows/[id] — xoa workflow chua co run (BE guard).
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const be = await beFetch(`/workflows/${encodeURIComponent(id)}`, { method: "DELETE" });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
