import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// GET /api/library/collections -> BE GET /library/collections
export async function GET() {
  const be = await beFetch("/library/collections");
  if (!be.ok) return beUnavailable("BE_LIBRARY_UNAVAILABLE");
  return beForward(be.status, be.body);
}
