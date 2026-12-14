import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// /api/hedra/* -> BE /hedra/* (schedules/inbox/ai/whatsapp/media/billing/oauth/tools).
// Ngoai le: POST /hedra/webhook/{provider} la inbound receiver (external go thang BE),
// khong proxy qua BFF. GET /webhook/events van forward binh thuong.
async function proxy(req: Request, ctx: { params: Promise<{ path: string[] }> }, method: string) {
  const { path } = await ctx.params;
  if (method === "POST" && path[0] === "webhook" && path.length > 1) {
    return Response.json({ detail: "WEBHOOK_INBOUND_NOT_VIA_BFF" }, { status: 404 });
  }
  const bePath = `/hedra/${path.map((s) => encodeURIComponent(s)).join("/")}`;
  const q = new URL(req.url).search;
  const init: RequestInit = { method };
  if (method !== "GET" && method !== "DELETE") {
    init.body = JSON.stringify(await req.json().catch(() => ({})));
  }
  const be = await beFetch(`${bePath}${q}`, init);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}

export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx, "GET");
}

export async function POST(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx, "POST");
}

export async function PUT(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx, "PUT");
}

export async function DELETE(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx, "DELETE");
}
