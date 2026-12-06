import { beFetch, beForward, beUnavailable, pickParams } from "@/lib/be-proxy";

// GET /api/conversations — BE-first. Fail-closed 503 khi BE down, không bịa hội thoại.
export async function GET(req: Request) {
  const q = pickParams(new URL(req.url), ["limit"]);
  const be = await beFetch(`/conversations${q}`);
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}

// POST /api/conversations — tạo hội thoại thật (BE POST /conversations).
export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const be = await beFetch("/conversations", { method: "POST", body: JSON.stringify(body) });
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
