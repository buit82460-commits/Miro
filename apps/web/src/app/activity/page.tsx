"use client";

import React, { useMemo, useState } from "react";
import { Activity, Eye, Filter, ShieldAlert, Terminal } from "lucide-react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { useBeTasks } from "@/hooks/data/useRuntime";
import { useMiroScenario, isScenarioDemoEnabled } from "@/lib/scenario/kans377-scenario";
import {
  FourDimStateBar,
  MaturityBadge,
  ProjectContextBar,
} from "@/features/design-system/components/SharedWorkspaceComponents";
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from "@/features/design-system/components/TactileCommonComponents";

type AuditStreamCategory = "all" | "activity" | "execution_history" | "security_audit";

interface AuditRecord {
  id: string;
  timestamp: string;
  stream: "activity" | "execution_history" | "security_audit";
  actor: string;
  title: string;
  detail: string;
  tone: SemanticBadgeTone;
  entityRef: string;
  evidenceTag?: string;
}

const KANS_AUDIT_EVENTS: AuditRecord[] = [
  {
    id: "evt-sec-01",
    timestamp: "14:28:10 · Hôm nay",
    stream: "security_audit",
    actor: "Browser Gateway (miro/browser/gateway.py)",
    title: "WRITE Gate Locked — Yêu cầu đối soát UNKNOWN trước khi đăng tiếp",
    detail: "Chặn tự động replay cho pub-kans-threads-01 trên @kemkhongta để bảo vệ chống đăng trùng bài.",
    tone: "unknown",
    entityRef: "pub-kans-threads-01",
    evidenceTag: "REA-MẮT Gate #4",
  },
  {
    id: "evt-sec-02",
    timestamp: "14:15:42 · Hôm nay",
    stream: "security_audit",
    actor: "Media Gate (miro/media_intel)",
    title: "MEDIA_BYPASS Check Passed — Phân tích 8 shots qua adapter duy nhất",
    detail: "Xác nhận không có lệnh gọi cv2/sherpa_onnx trực tiếp ngoài adapter cho ast-kans-kol-01.",
    tone: "success",
    entityRef: "ana-kans-01",
    evidenceTag: "SHA-256 Verified",
  },
  {
    id: "evt-exec-01",
    timestamp: "14:10:05 · Hôm nay",
    stream: "execution_history",
    actor: "Worker Lease P20-Epoch-04",
    title: "Thực thi Chiến lược Hybrid Execution cho Chiến dịch KANS 377",
    detail: "Tái sử dụng báo cáo res-kans-kol + tách thêm 8 keyframes cho Studio Project stu-kans-review-01.",
    tone: "info",
    entityRef: "task-kans-crawl-01",
    evidenceTag: "Run #1 · Attempt #1",
  },
  {
    id: "evt-exec-02",
    timestamp: "13:52:19 · Hôm nay",
    stream: "execution_history",
    actor: "Approval Gate Controller",
    title: "Tạo yêu cầu phê duyệt đăng bài TikTok @haodaojrk5 (rev-4)",
    detail: "Ràng buộc SHA-256 fingerprint của artifact ast-kans-render-v2 với thời hạn 30 phút.",
    tone: "approval",
    entityRef: "apr-kans-tiktok-01",
    evidenceTag: "Bound rev-4",
  },
  {
    id: "evt-act-01",
    timestamp: "13:30:00 · Hôm nay",
    stream: "activity",
    actor: "Human Operator (Hào Đào)",
    title: "Cập nhật Creative Brief & 3 góc tiếp cận kịch bản KANS 377",
    detail: "Chọn góc Khoa học Da liễu (Niacinamide + Tranexamic Acid) làm kịch bản chính cho Video Editor.",
    tone: "success",
    entityRef: "stu-kans-review-01",
  },
];

export default function ActivityPageRoute() {
  const q = useBeTasks(50, 5000);
  const { tasks, setEvidenceInspectorOpen } = useMiroScenario();
  const [streamFilter, setStreamFilter] = useState<AuditStreamCategory>("all");
  const [search, setSearch] = useState("");

  const beList: Array<Record<string, unknown>> = useMemo(
    () => (Array.isArray(q.data) ? (q.data as Array<Record<string, unknown>>) : []),
    [q.data]
  );

  const filteredEvents = useMemo(() => {
    // Batch 00.1 — Data Honesty: KANS audit fixture chỉ khi demo bật tường minh.
    // Mặc định TẮT → timeline rỗng trung thực (BE thật ở panel dưới, không trộn fixture).
    if (!isScenarioDemoEnabled()) return [];
    return KANS_AUDIT_EVENTS.filter((ev) => {
      if (streamFilter !== "all" && ev.stream !== streamFilter) return false;
      if (search.trim()) {
        const kw = search.toLowerCase();
        return (
          ev.title.toLowerCase().includes(kw) ||
          ev.detail.toLowerCase().includes(kw) ||
          ev.entityRef.toLowerCase().includes(kw)
        );
      }
      return true;
    });
  }, [streamFilter, search]);

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-[1240px] space-y-4">
          <TactilePageHeader
            topic="runtime"
            moduleColor="mint"
            title="Hoạt động & Kiểm toán Hệ thống."
            subtitle="Phân tách rõ 3 luồng nhật ký: Hoạt động chung (Activity) · Lịch sử thực thi (Execution History) · Kiểm toán Bảo mật & Cổng An toàn (Security Audit)."
            pills={[
              { id: "be", label: q.isError ? "BE :8770 Standby" : `BE Tasks: ${beList.length}` },
              { id: "scen", label: `${tasks.length} Scenario Tasks` },
              { id: "audit", label: isScenarioDemoEnabled() ? `${KANS_AUDIT_EVENTS.length} Audit Events` : "Audit: BE feed" },
            ]}
            action={<MaturityBadge level="Integrated" track="Track A" />}
          />

          <ProjectContextBar />
          <FourDimStateBar screenTitle="Screen Group R — Activity, Execution History & Security Audit" maturity="Integrated" track="Track A" />

          {/* Summary KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="ds-tactile-card p-4">
              <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">Tasks theo dõi (BE)</span>
              <p className="text-[22px] font-extrabold text-[#1D1C27] mt-1">
                {q.isError ? "—" : q.isPending ? "…" : String(beList.length)}
              </p>
              <span className="text-[12px] font-medium text-[#7C7465]">Recent 50 từ Backend :8770</span>
            </div>
            <div className="ds-tactile-card p-4">
              <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">Luồng thực thi KANS 377</span>
              <p className="text-[22px] font-extrabold text-[#1D1C27] mt-1">{tasks.length}</p>
              <span className="text-[12px] font-medium text-[#7C7465]">Đầy đủ 4 cấp Task → Run → Attempt → Step</span>
            </div>
            <div className="ds-tactile-card p-4">
              <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">Cổng Bảo mật (REA-MẮT / MEDIA)</span>
              <p className="text-[22px] font-extrabold text-[#185C37] mt-1">0 Bypass</p>
              <span className="text-[12px] font-medium text-[#7C7465]">Mọi thao tác đi qua Gateway</span>
            </div>
            <div className="ds-tactile-card p-4">
              <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">Trạng thái kết nối BE</span>
              <p className="text-[22px] font-extrabold text-[#1D1C27] mt-1">{q.isError ? "Standby" : "Online"}</p>
              <span className="text-[12px] font-medium text-[#7C7465]">127.0.0.1:8770</span>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="ds-tactile-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Filter className="size-4 text-[#6E582C]" />
              {(
                [
                  { id: "all", label: "Tất cả luồng (All)" },
                  { id: "activity", label: "1. Activity (Hoạt động)" },
                  { id: "execution_history", label: "2. Execution History (Thực thi)" },
                  { id: "security_audit", label: "3. Security Audit (Cổng an toàn)" },
                ] as const
              ).map((tab) => (
                <TactileButton
                  key={tab.id}
                  variant={streamFilter === tab.id ? "primary-ink" : "tactile-pill"}
                  size="xs"
                  onClick={() => setStreamFilter(tab.id)}
                >
                  {tab.label}
                </TactileButton>
              ))}
            </div>
            <div className="w-full sm:w-[280px]">
              <TactileInput
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onClear={() => setSearch("")}
                placeholder="Tìm sự kiện, entity ID, actor..."
              />
            </div>
          </div>

          {/* 3-Stream Timeline — Batch 00.1: KANS audit là fixture demo, gắn nhãn rõ. BE thật ở panel dưới. */}
          <div className="ds-tactile-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[16px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                <Activity className="size-4 text-[#6E582C]" /> Dòng thời gian Sự kiện & Kiểm toán ({filteredEvents.length})
              </h2>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#7C7465] border border-dashed border-[#CFC4B0] rounded-full px-2 py-0.5">Demo fixture — không phải dữ liệu người dùng</span>
                <TactileButton
                  variant="tactile-pill"
                  size="xs"
                  icon={<Eye className="size-3.5" />}
                  onClick={() => setEvidenceInspectorOpen(true)}
                >
                  Mở Evidence Inspector
                </TactileButton>
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <TactileSemanticBadge tone={ev.tone}>
                        {ev.stream === "security_audit"
                          ? "SECURITY AUDIT"
                          : ev.stream === "execution_history"
                          ? "EXECUTION HISTORY"
                          : "ACTIVITY"}
                      </TactileSemanticBadge>
                      <span className="text-[13.5px] font-extrabold text-[#1D1C27]">{ev.title}</span>
                      <span className="font-mono text-[11px] font-bold text-[#6E582C] bg-[#EFE6D1] px-2 py-0.5 rounded">
                        {ev.entityRef}
                      </span>
                    </div>
                    <p className="text-[12.5px] font-medium text-[#4E4A40]">{ev.detail}</p>
                    <p className="text-[11.5px] font-semibold text-[#7C7465]">
                      Actor: <b className="text-[#1D1C27]">{ev.actor}</b> · {ev.timestamp}
                    </p>
                  </div>
                  {ev.evidenceTag && (
                    <div className="shrink-0">
                      <TactileMetaChip value={ev.evidenceTag} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Live BE Tasks Event Feed */}
          <div className="ds-tactile-card p-5 space-y-3">
            <h3 className="text-[15px] font-extrabold text-[#1D1C27] flex items-center gap-2">
              <Terminal className="size-4 text-[#2E7D4F]" /> Nhật ký trực tiếp từ Backend :8770
            </h3>
            {q.isError ? (
              <p className="text-[12.5px] font-semibold text-[#7A4B0A]">
                Không tải được activity trực tiếp — BE :8770 đang ở chế độ chờ (Standby). Không tự sinh event stream giả từ BE.
              </p>
            ) : null}
            <div className="space-y-2">
              {beList.slice(0, 20).map((t, idx) => (
                <div
                  key={String(t.id ?? idx)}
                  className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] px-3.5 py-2.5 text-[13px] font-medium text-[#1D1C27]"
                >
                  <b>{String(t.id ?? "").slice(0, 18)}…</b> · {String(t.status ?? "")} ·{" "}
                  {String(t.updated_at ?? t.created_at ?? "—")}
                </div>
              ))}
              {beList.length === 0 && !q.isPending && !q.isError ? (
                <p className="text-[12.5px] text-[#7C7465]">Chưa có hoạt động nào trong bảng task BE.</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
