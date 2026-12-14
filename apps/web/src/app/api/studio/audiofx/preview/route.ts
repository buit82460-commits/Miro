import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/studio/audiofx/preview - passthrough BE POST /studio/audiofx/preview (proxy beFetch, khong phu thuoc rewrite env).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const be = await beFetch("/studio/audiofx/preview", {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
