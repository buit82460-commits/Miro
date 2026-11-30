// FE-F · API Integration Readiness — action→endpoint matrix cho 5 pages mới
// (live / approvals / studio / system-capabilities / dashboard).
//
// Quy ước trạng thái (theo handoff be-antigravity §9–§10):
//   A REAL VERIFIED   — UI đã gọi BE thật và nhận response thật
//   B CONNECTED UNVERIFIED — đã wire nhưng chưa verify receipt
//   C CONTRACT MAPPED — contract khớp code BE, UI chưa wire (scenario local)
//   D DEMO            — dữ liệu scenario local, không gọi BE
//   E STATIC          — hiển thị tĩnh / redirect, không action BE
//   F MISSING         — BE không có endpoint tương ứng
//   G BLOCKED         — BE có endpoint nhưng bị chặn (WRITE-disabled / pilot / test-only)
//
// Luật: zero-auth localhost-only, base server-side duy nhất http://127.0.0.1:8770
// (NEXT_PUBLIC_API_BASE override, fallback MIRO_BE_BASE); browser chỉ qua /api/*.
// Không gọi BE chưa xác minh — file này là mapping tĩnh, không fetch.
export type Readiness =
  | "A_REAL_VERIFIED"
  | "B_CONNECTED_UNVERIFIED"
  | "C_CONTRACT_MAPPED"
  | "D_DEMO"
  | "E_STATIC"
  | "F_MISSING"
  | "G_BLOCKED";

export type ActionRow = {
  page: "live" | "approvals" | "studio" | "system" | "dashboard" | "library" | "publishing";
  action: string;
  methodPath: string;
  readiness: Readiness;
  note: string;
};

// BE live verified 2026-11-28: GET /health 200, GET /platforms 200,
// GET /library 404 (không có router), GET /threads/history yêu cầu
// publication_id+render_id hợp lệ (id giả → 500, endpoint tồn tại).
export const FIVE_PAGES_MATRIX: ActionRow[] = [
  // ---- /live — LiveWorkspacePage (scenario local) ----
  {
    page: "live",
    action: "Yêu cầu dừng Phase 1 (2-phase stop)",
    methodPath: "POST /tasks/{id}/stop → POST /tasks/{id}/wait-stop?grace_seconds=",
    readiness: "C_CONTRACT_MAPPED",
    note: "BE có stop + wait-stop watchdog (tasks/router.py). BE threads/publish KHÔNG có cancel — publish dry-run không cần cancel. UI hiện tại scenario-local (D), wire thật khi có BE task id.",
  },
  {
    page: "live",
    action: "Resume an toàn (Worker đã dừng)",
    methodPath: "POST /tasks/{id}/resume | POST /tasks/{id}/restart",
    readiness: "C_CONTRACT_MAPPED",
    note: "resume chỉ cho needs_attention (snapshot khớp), restart rehydrate + retry_count+=1. UI scenario-local.",
  },
  {
    page: "live",
    action: "Human Takeover / trả quyền",
    methodPath: "n/a (Write Gate concept — WRITE-disabled, fail-closed)",
    readiness: "G_BLOCKED",
    note: "BE write_task_context=None: mọi write_via_adapter production → AUTH_REQUIRED. Takeover thật bị chặn tới khi P0 WRITE được wire.",
  },
  // ---- /approvals — ApprovalCenterPage (scenario local) ----
  {
    page: "approvals",
    action: "Duyệt intent",
    methodPath: "POST /threads/approve {intent, revision} | POST /tasks/{id}/approve?scope=&revision=",
    readiness: "C_CONTRACT_MAPPED",
    note: "Approval bound (publication_id, revision); lệch → 409. UI scenario-local (D), chưa wire BE.",
  },
  {
    page: "approvals",
    action: "Từ chối / thu hồi approval",
    methodPath: "POST /tasks/{id}/revoke?item= (sai scope → 409 APPROVAL_*)",
    readiness: "C_CONTRACT_MAPPED",
    note: "UI scenario-local (D). Thu hồi thật cần BE task id + scope/revision tươi.",
  },
  // ---- /studio — CreativeStudioWorkspace (đã có BE probe) ----
  {
    page: "studio",
    action: "Probe đồng bộ project",
    methodPath: "GET /api/studio/project/{id} → BE GET /studio/project/{video_id}",
    readiness: "B_CONNECTED_UNVERIFIED",
    note: "Đã wire probe qua BFF; receipt chưa verify đầy đủ. project id == studio video_id.",
  },
  {
    page: "studio",
    action: "Submit / render / timeline mutations",
    methodPath: "POST /studio/submit|render|timeline/op… (request_id ^[A-Za-z0-9_-]{1,80}$)",
    readiness: "C_CONTRACT_MAPPED",
    note: "CONDITIONAL (F-RVW-02): sanitize request_id ở BFF trước khi forward.",
  },
  {
    page: "studio",
    action: "Translate / revoice / beat / separate / download",
    methodPath: "POST /studio/translate|revoice|beat|separate|download",
    readiness: "G_BLOCKED",
    note: "Media-heavy / egress (H1/H2/H4): BLOCKED tới khi user duyệt; download egress cần approval.",
  },
  // ---- /system (/capabilities) — CapabilitiesPage (scenario local) ----
  {
    page: "system",
    action: "Capabilities gap → trạng thái platform thật",
    methodPath: "GET /platforms + GET /platforms/history (200 verified live)",
    readiness: "A_REAL_VERIFIED",
    note: "BE registry thật đã verify. UI card hiện tại scenario-local — gap note hiển thị đúng, số liệu platform lấy từ BE khi wire.",
  },
  {
    page: "system",
    action: "Capability Doctor check",
    methodPath: "GET /health + GET /tasks/runtime/status (dry_run badge)",
    readiness: "C_CONTRACT_MAPPED",
    note: "Probe read-only GO. dry_run=true → UI badge DRAFT (WRITE-disabled §4).",
  },
  {
    page: "system",
    action: "Evaluation composite C01–C13",
    methodPath: "n/a (scenario evidence KANS 377)",
    readiness: "E_STATIC",
    note: "Hiển thị tĩnh từ scenario, không có BE endpoint tương ứng.",
  },
  // ---- /dashboard → redirect /overview ----
  {
    page: "dashboard",
    action: "Tổng quan (redirect /overview)",
    methodPath: "GET /schedule/day-plan + GET /tasks/recent?limit=20",
    readiness: "C_CONTRACT_MAPPED",
    note: "Route redirect tĩnh (E). Dữ liệu overview wire qua day-plan/recent khi nối BE.",
  },
  // ---- /library — LibraryPage (scenario local; BE không có router) ----
  {
    page: "library",
    action: "Registry SHA-256",
    methodPath: "GET /library → 404 (BE không có router)",
    readiness: "G_BLOCKED",
    note: "BE chưa có /library production (verified 404). BFF /api/library fail-closed. Hiển thị scenario + nhãn rõ.",
  },
  {
    page: "library",
    action: "Xem artifact / mở phân tích / mở Studio project",
    methodPath: "GET /studio/media/{video_id} + GET /studio/project/{video_id}",
    readiness: "C_CONTRACT_MAPPED",
    note: "Resolvers read-only GO. Wire khi asset có video_id thật.",
  },
  {
    page: "library",
    action: "Relink / Xóa (Delete Guard)",
    methodPath: "n/a — BE không có endpoint relink/delete asset",
    readiness: "F_MISSING",
    note: "Delete Guard hiện là luật FE-local. Không mock BE response.",
  },
  // ---- /publishing — TactilePublishingPage ----
  {
    page: "publishing",
    action: "Soạn + đăng dry-run",
    methodPath: "POST /threads/publish {allow_post:false} → posted_fake (dry-run mặc định)",
    readiness: "B_CONNECTED_UNVERIFIED",
    note: "Pattern dry-run đã dùng thật ở /api/publish/batches. Post production BLOCKED (WRITE-disabled).",
  },
  {
    page: "publishing",
    action: "Hàng đợi & lịch sử",
    methodPath: "GET /threads/history?publication_id=&render_id= (truth ở threads store — SPLIT §5)",
    readiness: "C_CONTRACT_MAPPED",
    note: "Đọc history qua threads store; renders singleton qua GET /renders/{id}. Không assume 1 store.",
  },
  {
    page: "publishing",
    action: "Đối soát UNKNOWN (read-only)",
    methodPath: "POST /threads/reconcile {…} → remote_id non-null = bằng chứng đăng duy nhất",
    readiness: "C_CONTRACT_MAPPED",
    note: "UNKNOWN chỉ Reconcile, cấm đăng lại (no-replay). Claim 'đã đăng' ⇔ remote_id non-null.",
  },
  {
    page: "publishing",
    action: "Đăng đa kênh (facebook/tiktok/youtube/instagram)",
    methodPath: "POST /publications {channel} — BE nhận string tự do, BFF gate enum (C3)",
    readiness: "G_BLOCKED",
    note: "BE chỉ có luồng Threads thật (M2). Platform khác → 502 trung thực, không mock (xem /api/publish/batches).",
  },
];

export function readinessOf(page: ActionRow["page"]): ActionRow[] {
  return FIVE_PAGES_MATRIX.filter((r) => r.page === page);
}

export function blockedCount(page: ActionRow["page"]): number {
  return readinessOf(page).filter((r) => r.readiness === "G_BLOCKED" || r.readiness === "F_MISSING").length;
}
