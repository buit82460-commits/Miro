import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/desktop/act -> BE POST /desktop/act
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const be = await beFetch("/desktop/act", { method: "POST", body: JSON.stringify(body) });
  if (!be.ok) return beUnavailable("BE_DESKTOP_UNAVAILABLE");
  return beForward(be.status, be.body);
}
