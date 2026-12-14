import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/studio/render/final - passthrough BE POST /studio/render/final (proxy beFetch, khong phu thuoc rewrite env).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const be = await beFetch("/studio/render/final", {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
