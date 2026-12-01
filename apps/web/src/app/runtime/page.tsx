"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Cpu, HardDrive, RefreshCw, ShieldCheck, Stethoscope, Terminal, Wifi } from "lucide-react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { useRuntimeStatus } from "@/hooks/data/useRuntime";
import { useMiroScenario } from "@/lib/scenario/kans377-scenario";
import {
  FourDimStateBar,
  MaturityBadge,
  ProjectContextBar,
} from "@/features/design-system/components/SharedWorkspaceComponents";
import {
  TactileButton,
  TactileMetaChip,
  TactileModal,
  TactilePageHeader,
  TactileSemanticBadge,
} from "@/features/design-system/components/TactileCommonComponents";

const FIRST_RUN_STEPS = [
  { id: "env", step: "01", title: "Environment & Local Workspace", status: "Verified", detail: "Windows 11 · C:\\Miro · SQLite WAL & Local Artifact Store sẵn sàng." },
  { id: "be", step: "02", title: "Backend Liveness & Readiness (:8770)", status: "Verified", detail: "FastAPI 88 Endpoints · Write Gate & Media Gate active." },
  { id: "bridge", step: "03", title: "Browser Bridge & Chrome Profile 20", status: "Verified", detail: "Bridge 127.0.0.1:18767 · REA-MẮT Eye Collector paired với Profile 20." },
  { id: "media", step: "04", title: "Media Intel Adapter (miro/media_intel)", status: "Conditional", detail: "FFmpeg probe/shots/keyframes OK · Sherpa ONNX STT ở chế độ optional." },
  { id: "provider", step: "05", title: "Account & Provider Binding", status: "Verified", detail: "@kemkhongta (Threads) · @haodaojrk5 (TikTok) · credential_ref bound." },
];

export default function RuntimePage() {
  const { data, isLoading, isError, refetch } = useRuntimeStatus();
  const { browserProfiles, desktopWindows, capabilityGroups } = useMiroScenario();
  const [setupOpen, setSetupOpen] = useState(false);
  const [activeSetupIdx, setActiveSetupIdx] = useState(0);
  const [diagNote, setDiagNote] = useState<string | null>(null);

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-[1240px] space-y-4">
          <h1 data-testid="runtime-title" className="sr-only">
            Runtime
          </h1>

          <TactilePageHeader
            topic="runtime"
            moduleColor="mint"
            title="Runtime & Diagnostics."
            subtitle="Quản trị vận hành độc lập Local-first (Launcher · Backend :8770 · Browser Bridge :18767 · Workers). Phân biệt rõ Liveness và Readiness."
            pills={[
              { id: "be", label: data ? `BE: ${data.be.status}` : isError ? "BE: Offline (:8770)" : "BE: Checking" },
              { id: "p20", label: `${browserProfiles.length} Browser Profiles` },
              { id: "win", label: `${desktopWindows.length} Desktop Windows` },
            ]}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <MaturityBadge level="Integrated" track="Track A" />
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  icon={<RefreshCw className="size-3.5" />}
                  onClick={() => {
                    void refetch();
                    setDiagNote("Đã kiểm tra lại kết nối Backend :8770 và Browser Bridge :18767.");
                  }}
                >
                  Kiểm tra lại
                </TactileButton>
                <TactileButton
                  variant="warm-bronze"
                  size="sm"
                  icon={<ShieldCheck className="size-4" />}
                  onClick={() => setSetupOpen(true)}
                >
                  First-run Setup Wizard (J07)
                </TactileButton>
              </div>
            }
          />

          <ProjectContextBar />
          <FourDimStateBar screenTitle="Screen Group U — Runtime & Recovery" maturity="Integrated" track="Track A" />

          {diagNote && (
            <div className="rounded-[14px] bg-[#E3F3E8] border-[1.5px] border-[#8EC9A3] px-4 py-2.5 text-[12.5px] font-bold text-[#185C37] flex items-center justify-between">
              <span>{diagNote}</span>
              <TactileButton variant="ghost" size="xs" onClick={() => setDiagNote(null)}>
                Đóng
              </TactileButton>
            </div>
          )}

          {isLoading ? (
            <div className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 text-[13px] font-bold text-[#4E4A40]">
              Đang tải runtime...
            </div>
          ) : null}

          {isError ? (
            <div className="rounded-[16px] bg-[#FCF0D8] border-[1.5px] border-[#E2B86B] p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[13.5px] font-extrabold text-[#7A4B0A]">
                  Chưa nối được BE (kiểm tra BE :8770). Đang hiển thị trạng thái chẩn đoán cục bộ & KANS 377 Scenario.
                </p>
                <p className="text-[12px] font-medium text-[#7A4B0A] mt-0.5">
                  Liveness ≠ Readiness: Khi BE :8770 chưa bật, mọi thao tác WRITE đều khóa fail-closed.
                </p>
              </div>
              <TactileButton variant="tactile-pill" size="xs" onClick={() => void refetch()}>
                Thử nối lại :8770
              </TactileButton>
            </div>
          ) : null}

          {data ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="ds-tactile-card p-4 space-y-1">
                  <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">BE Liveness</span>
                  <p className="text-[20px] font-extrabold text-[#1D1C27]">{data.be.status}</p>
                  <span data-testid="runtime-be" className="text-[12px] font-semibold text-[#4E4A40]">
                    trạng thái BE
                  </span>
                </div>
                <div className="ds-tactile-card p-4 space-y-1">
                  <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">Wiring Readiness</span>
                  <p className="text-[20px] font-extrabold text-[#1D1C27]">{data.wiring.ok ? "OK" : "CHƯA"}</p>
                  <span data-testid="runtime-wiring" className="text-[12px] font-semibold text-[#4E4A40]">
                    {data.wiring.wiring} — {data.wiring.reason}
                  </span>
                </div>
                <div className="ds-tactile-card p-4 space-y-1">
                  <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">Bridge tabs</span>
                  <p className="text-[20px] font-extrabold text-[#1D1C27]">{String(data.bridge.count)}</p>
                  <span data-testid="runtime-tabs" className="text-[12px] font-semibold text-[#4E4A40]">
                    {data.bridge.error ? `lỗi: ${data.bridge.error}` : `${data.bridge.count} tab`}
                  </span>
                </div>
                <div className="ds-tactile-card p-4 space-y-1">
                  <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">Tasks BE</span>
                  <p className="text-[20px] font-extrabold text-[#1D1C27]">{String(data.tasks.count)}</p>
                  <span data-testid="runtime-tasks" className="text-[12px] font-semibold text-[#4E4A40]">
                    {data.tasks.count} task
                  </span>
                </div>
              </div>

              <ul data-testid="runtime-status" style={{ display: "none" }}>
                <li data-testid="runtime-be">{data.be.status}</li>
                <li data-testid="runtime-wiring">{data.wiring.wiring}</li>
                <li data-testid="runtime-tabs">{data.bridge.count}</li>
                <li data-testid="runtime-tasks">{data.tasks.count}</li>
              </ul>

              <div className="ds-tactile-card p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-[15px] font-extrabold text-[#1D1C27]">Tab đang quản lý qua Browser Bridge</h4>
                  <Link
                    data-testid="link-tasks-live"
                    href="/tasks-live"
                    className="ds-btn-bronze inline-flex items-center px-3.5 py-1.5 rounded-full text-[12.5px] font-bold"
                  >
                    Giao việc cho Miro
                  </Link>
                </div>
                <ul data-testid="runtime-tab-list" className="space-y-2 list-none p-0">
                  {(data.bridge.tabs ?? []).map((t) => (
                    <li
                      key={`${t.browser}-${t.tab}`}
                      data-testid={`runtime-tab-${t.tab}`}
                      className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] px-3.5 py-2.5 text-[13px] font-semibold text-[#1D1C27]"
                    >
                      tab {t.tab} - {t.browser} - {t.title || t.url}
                    </li>
                  ))}
                  {(data.bridge.tabs ?? []).length === 0 ? (
                    <li className="text-[12.5px] font-medium text-[#7C7465]">Chưa có tab nào từ Bridge.</li>
                  ) : null}
                </ul>
              </div>
            </>
          ) : null}

          {/* Local Runtime Services & Dependency Matrix */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 ds-tactile-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                  <Cpu className="size-4 text-[#2E7D4F]" /> Dịch vụ Vận hành Độc lập (Local Services)
                </h2>
                <TactileMetaChip value="1 Owner / Resource Lock" />
              </div>
              <div className="space-y-2.5">
                {[
                  { name: "FastAPI Backend Core", endpoint: "http://127.0.0.1:8770", status: data ? "READY" : "STANDBY", role: "88 Endpoints · Write Gate · Task State Machine" },
                  { name: "REA-MẮT Browser Bridge", endpoint: "ws://127.0.0.1:18767", status: "READY", role: "Eye Collectors (Threads, TikTok, FB, YouTube) · Profile 20 Lease" },
                  { name: "REA-MEDIA Intel Engine", endpoint: "miro/media_intel", status: "READY", role: "FFmpeg Probe, Keyframe Shot Split, OCR, Audio Stems" },
                  { name: "Win32 Desktop Runtime Worker", endpoint: "local-epoch-04", status: "READY", role: "CapCut Desktop & Window Lock · Demonstration Capture (C05)" },
                  { name: "Sherpa ONNX Local STT", endpoint: "local-model-store", status: "PARTIAL", role: "Thiếu gói model tiếng Việt mở rộng — fallback sang Level 1/2" },
                ].map((srv) => (
                  <div
                    key={srv.name}
                    className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3.5 flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[13.5px] font-extrabold text-[#1D1C27]">{srv.name}</span>
                        <span className="font-mono text-[11px] font-bold text-[#8B713E] bg-[#EFE6D1] px-2 py-0.5 rounded">
                          {srv.endpoint}
                        </span>
                      </div>
                      <p className="text-[12px] font-medium text-[#4E4A40] mt-0.5">{srv.role}</p>
                    </div>
                    <TactileSemanticBadge tone={srv.status === "READY" ? "success" : "warning"}>
                      {srv.status}
                    </TactileSemanticBadge>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 ds-tactile-card p-5 space-y-3">
              <h2 className="text-[16px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                <Stethoscope className="size-4 text-[#C86728]" /> Trung tâm Khôi phục An toàn (Safe Recovery)
              </h2>
              <p className="text-[12.5px] font-medium text-[#4E4A40]">
                Chỉ cung cấp các thao tác khôi phục có trong contract. Cấm tự kill tiến trình hệ thống hoặc tự replay các lệnh đăng bài UNKNOWN.
              </p>
              <div className="space-y-2">
                <div className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-2">
                  <p className="text-[13px] font-extrabold text-[#1D1C27]">1. Đồng bộ lại Browser Bridge & Lease</p>
                  <p className="text-[12px] text-[#4E4A40]">Đọc lại danh sách tab trên Chrome Profile 20 mà không đóng cửa sổ đang mở của người dùng.</p>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<Wifi className="size-3.5" />}
                    onClick={() => setDiagNote("Đã gửi yêu cầu đọc lại danh sách tab trên Profile 20 qua REA-MẮT.")}
                  >
                    Reconnect Bridge Read-only
                  </TactileButton>
                </div>
                <div className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-2">
                  <p className="text-[13px] font-extrabold text-[#1D1C27]">2. Đối soát Task / Publication bị gián đoạn</p>
                  <p className="text-[12px] text-[#4E4A40]">Chuyển sang trung tâm đối soát để kiểm tra receipt cho các tác vụ UNKNOWN sau khi mất mạng.</p>
                  <div className="flex gap-2">
                    <Link href="/publishing/pub-kans-threads-01" className="ds-btn-tactile px-3 py-1 rounded-full text-[12px] font-bold">
                      Mở Reconcile Threads
                    </Link>
                    <Link href="/capabilities" className="ds-btn-tactile px-3 py-1 rounded-full text-[12px] font-bold">
                      Mở Capability Doctor
                    </Link>
                  </div>
                </div>
                <div className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="size-4 text-[#6E582C]" />
                    <div>
                      <p className="text-[12.5px] font-extrabold text-[#1D1C27]">Local Storage & Journal</p>
                      <p className="text-[11.5px] text-[#7C7465]">14/15 Capabilities Active · Journal Integrity OK</p>
                    </div>
                  </div>
                  <TactileSemanticBadge tone="success">{capabilityGroups.length} Groups</TactileSemanticBadge>
                </div>
              </div>
            </div>
          </div>

          <TactileModal
            open={setupOpen}
            onClose={() => setSetupOpen(false)}
            title="First-run Standalone Setup Wizard (Journey J07)"
            quotaBadge="Local-first Setup"
            footer={
              <div className="flex items-center justify-between w-full">
                <span className="text-[12px] font-bold text-[#7C7465]">
                  Bước {activeSetupIdx + 1} / {FIRST_RUN_STEPS.length}
                </span>
                <div className="flex gap-2">
                  <TactileButton
                    variant="tactile-pill"
                    size="sm"
                    disabled={activeSetupIdx === 0}
                    onClick={() => setActiveSetupIdx((i) => Math.max(0, i - 1))}
                  >
                    Quay lại
                  </TactileButton>
                  {activeSetupIdx < FIRST_RUN_STEPS.length - 1 ? (
                    <TactileButton
                      variant="warm-bronze"
                      size="sm"
                      onClick={() => setActiveSetupIdx((i) => Math.min(FIRST_RUN_STEPS.length - 1, i + 1))}
                    >
                      Bước tiếp theo
                    </TactileButton>
                  ) : (
                    <TactileButton variant="primary-ink" size="sm" onClick={() => setSetupOpen(false)}>
                      Hoàn tất Cấu hình
                    </TactileButton>
                  )}
                </div>
              </div>
            }
          >
            <div className="space-y-3">
              {FIRST_RUN_STEPS.map((st, idx) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setActiveSetupIdx(idx)}
                  className={`w-full text-left rounded-[14px] p-3.5 border-[1.5px] transition-all flex items-start justify-between gap-3 ${
                    activeSetupIdx === idx
                      ? "bg-[#EFE5D0] border-[#6E582C]"
                      : "bg-[#FAF5EC] border-[#CFC4B0]"
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-extrabold text-[#6E582C] bg-[#FEFDFA] px-2 py-0.5 rounded border border-[#CFC4B0]">
                        Bước {st.step}
                      </span>
                      <span className="text-[14px] font-extrabold text-[#1D1C27]">{st.title}</span>
                    </div>
                    <p className="text-[12.5px] font-medium text-[#4E4A40]">{st.detail}</p>
                  </div>
                  <TactileSemanticBadge tone={st.status === "Verified" ? "success" : "warning"}>
                    {st.status}
                  </TactileSemanticBadge>
                </button>
              ))}
            </div>
          </TactileModal>
        </div>
      </div>
    </AppShell>
  );
}
