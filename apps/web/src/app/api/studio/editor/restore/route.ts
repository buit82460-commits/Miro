import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/studio/editor/restore - passthrough BE POST /studio/editor/restore (proxy beFetch, khong phu thuoc rewrite env).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const be = await beFetch("/studio/editor/restore", {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
