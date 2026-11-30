import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/studio/timeline/redo — passthrough BE (hết lịch sử → 422, không 500).
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const be = await beFetch("/studio/timeline/redo", {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
