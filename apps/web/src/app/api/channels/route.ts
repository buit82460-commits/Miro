import { beFetch, beForward, beUnavailable, pickParams } from "@/lib/be-proxy";

// /api/channels -> BE /channels (list + create). Sub-paths xuong [...path].
export async function GET(req: Request) {
  const q = pickParams(new URL(req.url), ["group"]);
  const be = await beFetch(`/channels${q}`);
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const be = await beFetch("/channels", { method: "POST", body: JSON.stringify(body) });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
