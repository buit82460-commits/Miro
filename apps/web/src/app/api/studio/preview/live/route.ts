import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/studio/preview/live — passthrough BE (render file thật; chưa có media → needs_attention honest).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const be = await beFetch("/studio/preview/live", {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
