"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Bell,
  Code2,
  FolderCog,
  HardDrive,
  LayoutTemplate,
  Lock,
  Palette,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { useMiroScenario } from "@/lib/scenario/kans377-scenario";
import {
  FourDimStateBar,
  MaturityBadge,
  ProjectContextBar,
} from "@/features/design-system/components/SharedWorkspaceComponents";
import {
  TactileButton,
  TactileMetaChip,
  TactilePageHeader,
  TactileSemanticBadge,
} from "@/features/design-system/components/TactileCommonComponents";

export type SettingsSectionId =
  | "general"
  | "appearance"
  | "permissions"
  | "storage"
  | "notifications"
  | "advanced";

const SETTINGS_SECTIONS: { id: SettingsSectionId; label: string; desc: string }[] = [
  { id: "general", label: "1. Chung (General)", desc: "Workspace, dự án mặc định, múi giờ và ngôn ngữ" },
  { id: "appearance", label: "2. Giao diện & Sidebar", desc: "Chế độ Sidebar (Expanded/Compact/Hidden) & Focus Mode" },
  { id: "permissions", label: "3. Quyền hạn & Safety Gates", desc: "Luật cứng REA-MẮT, REA-MEDIA, Dry-run và Approvals" },
  { id: "storage", label: "4. Lưu trữ (Local Storage)", desc: "Thư mục workspace, artifact cache và journal retention" },
  { id: "notifications", label: "5. Thông báo & Remote Companion", desc: "Cấu hình cảnh báo và giao diện điều khiển từ điện thoại (J10)" },
  { id: "advanced", label: "6. Nâng cao & Design Hub", desc: "Liên kết tới Miro Design System Hub (/design-system) & BE Diagnostics" },
];

export function TactileSettingsView({ initialSection = "general" }: { initialSection?: SettingsSectionId }) {
  const {
    activeProject,
    projects,
    setActiveProjectId,
    sidebarMode,
    setSidebarMode,
    focusMode,
    toggleFocusMode,
    approvals,
    revokeApproval,
    setRemoteCompanionOpen,
  } = useMiroScenario();

  const [section, setSection] = useState<SettingsSectionId>(initialSection);

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1240px] space-y-4">
        <TactilePageHeader
          topic="system-management"
          moduleColor="sand"
          title="Cài đặt Hệ thống & Không gian làm việc."
          subtitle="Quản lý cấu hình Local Workspace, tùy chọn Sidebar, hàng rào bảo mật (credential_ref, Write Gate) và lối vào Miro Design System Hub."
          pills={[
            { id: "ws", label: "Local Workspace" },
            { id: "sb", label: `Sidebar: ${sidebarMode.toUpperCase()}` },
            { id: "tz", label: "UTC+7 (Asia/Ho_Chi_Minh)" },
          ]}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <MaturityBadge level="Prototype Interactive" track="Track A" />
              <TactileButton
                variant="warm-bronze"
                size="sm"
                icon={<Smartphone className="size-4" />}
                onClick={() => setRemoteCompanionOpen(true)}
              >
                Mở Remote Companion (J10)
              </TactileButton>
              <Link href="/design-system" className="ds-btn-ink px-3.5 py-1.5 rounded-full text-[12.5px] font-bold">
                Mở Design System Hub
              </Link>
            </div>
          }
        />

        <ProjectContextBar />
        <FourDimStateBar screenTitle="Screen Group V — Settings & Configuration Scope" maturity="Prototype Interactive" track="Track A" />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Section Selector */}
          <div className="lg:col-span-4 ds-tactile-card p-3 space-y-1.5">
            <p className="px-2 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#7C7465]">
              Danh mục cài đặt (6 nhóm)
            </p>
            {SETTINGS_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                onClick={() => setSection(sec.id)}
                className={`w-full text-left rounded-[12px] p-3 border-[1.5px] transition-all cursor-pointer ${
                  section === sec.id
                    ? "bg-[#EFE5D0] border-[#6E582C] shadow-[0_2px_0_#6E582C]"
                    : "bg-[#FAF5EC] border-[#CFC4B0] hover:bg-[#EFE6D1]"
                }`}
              >
                <p className="text-[13.5px] font-extrabold text-[#1D1C27]">{sec.label}</p>
                <p className="text-[11.5px] font-medium text-[#4E4A40] mt-0.5">{sec.desc}</p>
              </button>
            ))}
          </div>

          {/* Right Configuration Panel */}
          <div className="lg:col-span-8 ds-tactile-card p-5 space-y-4">
            {section === "general" && (
              <div className="space-y-4">
                <h2 className="text-[18px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                  <FolderCog className="size-5 text-[#6E582C]" /> Cấu hình Chung (General Workspace Scope)
                </h2>
                <div className="space-y-3">
                  <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-[14px] font-extrabold text-[#1D1C27]">Dự án Ngữ cảnh Mặc định (Default Project Context)</p>
                      <p className="text-[12px] text-[#4E4A40]">Dự án được nạp sẵn khi khởi động Miro hoặc mở AI Workspace.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {projects.map((p) => (
                        <TactileButton
                          key={p.id}
                          variant={activeProject.id === p.id ? "primary-ink" : "tactile-pill"}
                          size="xs"
                          onClick={() => setActiveProjectId(p.id)}
                        >
                          {p.code}
                        </TactileButton>
                      ))}
                    </div>
                  </div>
                  <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[14px] font-extrabold text-[#1D1C27]">Múi giờ Lịch trình & Day-plan (Timezone)</p>
                      <p className="text-[12px] text-[#4E4A40]">Đồng bộ toàn bộ Scheduler, Publication Journal và REA-MẮT Timestamps.</p>
                    </div>
                    <TactileMetaChip value="Asia/Ho_Chi_Minh (UTC+7)" />
                  </div>
                  <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-4 flex items-center justify-between">
                    <div>
                      <p className="text-[14px] font-extrabold text-[#1D1C27]">Ngôn ngữ Giao diện (UI Language)</p>
                      <p className="text-[12px] text-[#4E4A40]">Tiếng Việt chủ đạo kết hợp thuật ngữ kỹ thuật tiếng Anh chuẩn xác.</p>
                    </div>
                    <TactileSemanticBadge tone="success">Tiếng Việt (VI)</TactileSemanticBadge>
                  </div>
                </div>
              </div>
            )}

            {section === "appearance" && (
              <div className="space-y-4">
                <h2 className="text-[18px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                  <LayoutTemplate className="size-5 text-[#6E582C]" /> Giao diện, Sidebar & Focus Mode
                </h2>
                <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-4 space-y-3">
                  <p className="text-[14px] font-extrabold text-[#1D1C27]">Chế độ Hiển thị Global Sidebar (3 Display Modes)</p>
                  <p className="text-[12px] text-[#4E4A40]">
                    Thay đổi kích thước Sidebar mà không làm mất ngữ cảnh hoặc reset trạng thái của Video Editor / Workflow Canvas.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(["expanded", "compact", "hidden"] as const).map((m) => (
                      <TactileButton
                        key={m}
                        variant={sidebarMode === m ? "primary-ink" : "tactile-pill"}
                        size="sm"
                        onClick={() => setSidebarMode(m)}
                      >
                        {m === "expanded" ? "Expanded (~268px)" : m === "compact" ? "Compact (~68px + Flyout)" : "Hidden (Ẩn hoàn toàn)"}
                      </TactileButton>
                    ))}
                  </div>
                </div>

                <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[14px] font-extrabold text-[#1D1C27]">Chế độ Tập trung (Focus Mode)</p>
                    <p className="text-[12px] text-[#4E4A40]">
                      Thu gọn thanh phụ nhưng <b>LUÔN GIỮ LẠI Ownership Banner, Approval Gate, Warnings và nút Stop</b>.
                    </p>
                  </div>
                  <TactileButton
                    variant={focusMode ? "warm-bronze" : "tactile-pill"}
                    size="sm"
                    onClick={toggleFocusMode}
                  >
                    {focusMode ? "Đang bật Focus Mode" : "Bật Focus Mode"}
                  </TactileButton>
                </div>
              </div>
            )}

            {section === "permissions" && (
              <div className="space-y-4">
                <h2 className="text-[18px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                  <Lock className="size-5 text-[#8A1C1C]" /> Quyền hạn, Luật Cứng & Cổng Phê duyệt (Safety Gates)
                </h2>
                <div className="space-y-2.5">
                  <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[13.5px] font-extrabold text-[#1D1C27]">1. LUẬT CỨNG REA-MẮT (Browser Gateway)</span>
                      <TactileSemanticBadge tone="success">Enforced · Fail-closed</TactileSemanticBadge>
                    </div>
                    <p className="text-[12px] text-[#4E4A40] mt-1">
                      Mọi thao tác trình duyệt bắt buộc đi qua <code className="font-mono">miro/browser/gateway.py</code>. Cấm gọi trực tiếp snapshot/click/type ngoài Gateway.
                    </p>
                  </div>
                  <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[13.5px] font-extrabold text-[#1D1C27]">2. LUẬT CỨNG REA-MEDIA (Media Intelligence)</span>
                      <TactileSemanticBadge tone="success">Enforced · Single Adapter</TactileSemanticBadge>
                    </div>
                    <p className="text-[12px] text-[#4E4A40] mt-1">
                      Mọi phân tích video/audio/OCR bắt buộc đi qua <code className="font-mono">miro/media_intel</code>. Các tính năng VLM/generation trả phí cần <code className="font-mono">require_generation_approval</code>.
                    </p>
                  </div>
                  <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3.5 space-y-2">
                    <p className="text-[13.5px] font-extrabold text-[#1D1C27]">3. Danh sách Quyền Phê duyệt (Active Approvals)</p>
                    {approvals.map((a) => (
                      <div key={a.id} className="rounded-[10px] bg-[#FEFDFA] border border-[#DED6C6] p-2.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[12.5px] font-bold text-[#1D1C27]">{a.title}</p>
                          <p className="text-[11px] font-mono text-[#7C7465]">{a.scope} · {a.revision}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <TactileSemanticBadge tone={a.status === "approved" ? "success" : a.status === "pending" ? "approval" : "neutral"}>
                            {a.status}
                          </TactileSemanticBadge>
                          {a.status === "approved" && (
                            <TactileButton variant="destructive" size="xs" onClick={() => revokeApproval(a.id)}>
                              Thu hồi (Revoke)
                            </TactileButton>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {section === "storage" && (
              <div className="space-y-4">
                <h2 className="text-[18px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                  <HardDrive className="size-5 text-[#6E582C]" /> Lưu trữ Cục bộ & Quản lý Tài nguyên (Local Storage)
                </h2>
                <div className="space-y-2.5">
                  <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-4">
                    <p className="text-[13.5px] font-extrabold text-[#1D1C27]">Thư mục Gốc Workspace</p>
                    <p className="font-mono text-[12px] text-[#6E582C] mt-1">C:\Miro\workspace_data\projects\proj-kans-377\</p>
                  </div>
                  <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-4">
                    <p className="text-[13.5px] font-extrabold text-[#1D1C27]">Cơ chế Chống Trùng Lặp & Bảo toàn Tham chiếu</p>
                    <p className="text-[12px] text-[#4E4A40] mt-1">
                      Library sử dụng mã băm SHA-256 để chống nhân bản file và kích hoạt Delete Guard khi Asset đang được gắn với Studio Timeline hoặc Publication. Không cung cấp nút xóa trắng dữ liệu nguy hiểm.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {section === "notifications" && (
              <div className="space-y-4">
                <h2 className="text-[18px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                  <Bell className="size-5 text-[#6E582C]" /> Thông báo & Remote Companion (Journey J10)
                </h2>
                <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-4 space-y-3">
                  <p className="text-[13.5px] font-extrabold text-[#1D1C27]">Giao diện Điện thoại (Remote Delegation Companion)</p>
                  <p className="text-[12.5px] text-[#4E4A40]">
                    Cho phép giao việc từ xa cho Miro trên PC, theo dõi tiến độ, nhận thông báo khi đến cổng Approval Gate, bấm Phê duyệt / Từ chối hoặc gửi tín hiệu Request Stop 2 pha.
                  </p>
                  <TactileButton
                    variant="warm-bronze"
                    size="sm"
                    icon={<Smartphone className="size-4" />}
                    onClick={() => setRemoteCompanionOpen(true)}
                  >
                    Mở Giao diện Remote Companion
                  </TactileButton>
                </div>
              </div>
            )}

            {section === "advanced" && (
              <div className="space-y-4">
                <h2 className="text-[18px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                  <Code2 className="size-5 text-[#6E4CB0]" /> Developer Tools, Kết nối BE & Miro Design System Hub
                </h2>
                <p className="text-[12.5px] font-medium text-[#4E4A40]">
                  Theo quy định kiến trúc IA v0.2, Design System Hub được tách khỏi thanh điều hướng nghiệp vụ chính và đặt lối vào chính thức tại đây.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-[14px] bg-[#EFE5D0] border-[1.5px] border-[#AD9056] p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <Palette className="size-4 text-[#6E582C]" />
                      <span className="text-[14px] font-extrabold text-[#1D1C27]">Miro Design System Hub</span>
                    </div>
                    <p className="text-[12px] text-[#4E4A40]">
                      Toàn bộ 12 nguyên tắc Tactile Intelligent Workspace, 6 Module Ramps, Common & Domain Components, và 4 Reference Screens.
                    </p>
                    <div className="flex gap-2 pt-1">
                      <Link href="/design-system" className="ds-btn-ink px-3.5 py-1.5 rounded-full text-[12px] font-bold">
                        Mở Design Hub
                      </Link>
                      <Link href="/design-system/lab" className="ds-btn-tactile px-3.5 py-1.5 rounded-full text-[12px] font-bold">
                        Mở Visual Lab
                      </Link>
                    </div>
                  </div>

                  <div className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="size-4 text-[#2E7D4F]" />
                      <span className="text-[14px] font-extrabold text-[#1D1C27]">Cấu hình Kết nối & Nền tảng BE</span>
                    </div>
                    <p className="text-[12px] text-[#4E4A40]">
                      Truy cập trực tiếp màn hình quản trị tài khoản (`credential_ref`) và registry nền tảng kết nối với Backend `:8770`.
                    </p>
                    <div className="flex gap-2 pt-1">
                      <Link href="/settings/connections" className="ds-btn-bronze px-3.5 py-1.5 rounded-full text-[12px] font-bold">
                        Kết nối tài khoản
                      </Link>
                      <Link href="/settings/platforms" className="ds-btn-tactile px-3.5 py-1.5 rounded-full text-[12px] font-bold">
                        Nền tảng (Platforms)
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
