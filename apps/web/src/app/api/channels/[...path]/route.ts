import { beFetch, beForward, beUnavailable, pickParams } from "@/lib/be-proxy";

// /api/channels/* -> BE /channels/* (posts, run-due, {cid}/group|disconnect, DELETE).
// Concurrency/error UX quy BE; BFF chi forward method + query + body.
async function proxy(req: Request, ctx: { params: Promise<{ path: string[] }> }, method: string) {
  const { path } = await ctx.params;
  const bePath = `/channels/${path.map((s) => encodeURIComponent(s)).join("/")}`;
  const q = new URL(req.url).search;
  const init: RequestInit = { method };
  if (method !== "GET" && method !== "DELETE") {
    init.body = JSON.stringify(await req.json().catch(() => ({})));
  }
  const be = await beFetch(`${bePath}${q}`, init);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}

// Chi forward query cho listPosts de tranh inject param la (pickParams dung o root).
export async function GET(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const bePath = `/channels/${path.map((s) => encodeURIComponent(s)).join("/")}`;
  const q = pickParams(new URL(req.url), ["status"]);
  const be = await beFetch(`${bePath}${q}`);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}

export async function POST(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx, "POST");
}

export async function DELETE(req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  return proxy(req, ctx, "DELETE");
}
