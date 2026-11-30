import { beFetch, beForward, beUnavailable } from "@/lib/be-proxy";

// POST /api/studio/project — passthrough BE POST /studio/project (contract STU-CREATE-01, BE 181ebd2).
// Body: { title, request_id }. 201 = project thật đã persist (video_id "project-*").
// BE down → 503 fail-closed, UI hiển thị message + action. Không bịa project.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const be = await beFetch("/studio/project", {
    method: "POST",
    body: JSON.stringify(body ?? {}),
  });
  if (!be.ok) return beUnavailable();
  return beForward(be.status, be.body);
}
