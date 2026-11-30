import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/studio/timeline/op — passthrough BE POST /studio/timeline/op (14 ops, revision guard 409/422).
// BE là source of truth; BFF chỉ forward status + body. BE down → 503 fail-closed.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const be = await beFetch("/studio/timeline/op", {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
