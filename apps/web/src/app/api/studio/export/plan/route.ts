import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/studio/export/plan — passthrough BE POST /studio/export/plan (export plan thật).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const be = await beFetch("/studio/export/plan", {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
