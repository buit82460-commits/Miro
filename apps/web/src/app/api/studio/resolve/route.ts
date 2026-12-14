import { beFetch, beForward, beUnavailable, pickParams } from "@/lib/be-proxy";

// GET /api/studio/resolve - passthrough BE GET /studio/resolve (proxy beFetch, khong phu thuoc rewrite env).
export async function GET(req: Request) {
  const be = await beFetch("/studio/resolve" + pickParams(new URL(req.url), ["source"]));
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
