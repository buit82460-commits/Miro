// Receipt BFF — BE-first, không fixture-fallback.
// BE không có EP list receipts riêng: receipt đọc qua GET /threads/history
// (bắt buộc publication_id + render_id). Không đủ tham số -> probe BE, reachable thì [] trung thực.
// BE down -> 503 fail-closed.
import { beFetch, beUnavailable } from "@/lib/be-proxy";
import { ok } from "@/lib/fixtures/store";

type Journal = { shortcode?: string | null; status?: string | null; url?: string | null; post_id?: string | null };

export async function GET(req: Request) {
  const url = new URL(req.url);
  const publication_id = url.searchParams.get("publication_id") ?? "";
  const render_id = url.searchParams.get("render_id") ?? "";
  const qs =
    publication_id && render_id
      ? `?publication_id=${encodeURIComponent(publication_id)}&render_id=${encodeURIComponent(render_id)}`
      : "";
  const be = await beFetch(`/threads/history${qs}`);
  if (!be.ok) return beUnavailable();
  if (!publication_id || !render_id) return ok([]);
  if (be.status >= 400) return ok([]);
  const body = (be.body ?? {}) as { journals?: Journal[] };
  const receipts = (body.journals ?? []).map((j, idx) => ({
    id: `${publication_id}/${j.shortcode ?? idx}`,
    post_id: j.post_id ?? undefined,
    post_url: j.url ?? undefined,
    platform: "threads",
    account: "",
    // Chỉ verified (có url readback) mới là posted — khớp quy ước BE history_for.
    status:
      j.status === "verified"
        ? "posted"
        : j.status === "unknown"
          ? "unknown"
          : j.status === "failed" || j.status === "error"
            ? "failed"
            : "scheduled",
  }));
  return ok(receipts);
}
