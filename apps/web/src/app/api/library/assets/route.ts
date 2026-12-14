import { beFetch, beForward, beUnavailable, pickParams } from "@/lib/be-proxy";

// GET /api/library/assets -> BE GET /library/assets?limit=
export async function GET(req: Request) {
  const qs = pickParams(new URL(req.url), ["limit"]);
  const be = await beFetch(`/library/assets${qs}`);
  if (!be.ok) return beUnavailable("BE_LIBRARY_UNAVAILABLE");
  return beForward(be.status, be.body);
}
