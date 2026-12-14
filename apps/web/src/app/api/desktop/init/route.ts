import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/desktop/init -> BE POST /desktop/init
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const be = await beFetch("/desktop/init", { method: "POST", body: JSON.stringify(body) });
  if (!be.ok) return beUnavailable("BE_DESKTOP_UNAVAILABLE");
  return beForward(be.status, be.body);
}
