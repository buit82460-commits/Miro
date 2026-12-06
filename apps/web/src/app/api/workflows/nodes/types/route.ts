import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/workflows/nodes/types — loai node BE ho tro (M1).
export async function GET() {
  const be = await beFetch("/workflows/nodes/types");
  if (be.ok) return beForward(be.status, be.body);
  return beUnavailable();
}
