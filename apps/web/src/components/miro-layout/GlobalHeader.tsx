"use client";

import React from 'react';
import { useLocation, useNavigate } from '@/lib/router-compat';
import {
  Activity,
  Bell,
  ChevronRight,
  Eye,
  FolderKanban,
  Maximize2,
  Menu,
  MessageSquareText,
  Minimize2,
  PanelLeft,
  Radio,
  ShieldAlert,
  Smartphone,
} from 'lucide-react';
import { useMiroStore } from '../../stores/useMiroStore';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import {
  TactileButton,
  TactileMetaChip,
  TactileSemanticBadge,
} from '@/features/design-system/components/TactileCommonComponents';
import { resolveBreadcrumbFromPath } from './navigation-config';

export function GlobalHeader() {
  const location = useLocation();
  const navigate = useNavigate();

  const setTaskMonitorOpen = useMiroStore((s) => s.setTaskMonitorOpen);
  const setApprovalCenterOpen = useMiroStore((s) => s.setApprovalCenterOpen);
  const setAiAssistantOpen = useMiroStore((s) => s.setAiAssistantOpen);
  const aiAssistantOpen = useMiroStore((s) => s.aiAssistantOpen);
  const setMobileNavOpen = useMiroStore((s) => s.setMobileNavOpen);

  const {
    projects,
    activeProjectId,
    setActiveProjectId,
    activeProject,
    sidebarMode,
    setSidebarMode,
    cycleSidebarMode,
    focusMode,
    toggleFocusMode,
    remoteCompanionOpen,
    setRemoteCompanionOpen,
    notificationCenterOpen,
    setNotificationCenterOpen,
    tasks,
    approvals,
    publications,
  } = useMiroScenario();
  const notifications = useMiroStore((s) => s.notifications);
  const unreadCount = notifications.filter((n) => !n.read).length;

  const runningTaskCount = tasks.filter(
    (t) => t.status === 'running' || t.status === 'awaiting_approval'
  ).length;
  const pendingApprovalCount = approvals.filter((a) => a.status === 'pending').length;
  const unknownCount = publications.filter((p) => p.status === 'UNKNOWN').length;

  const { groupLabel, parentItem, activeChild } = resolveBreadcrumbFromPath(location.pathname);

  return (
    <header className="flex items-center justify-between gap-3 h-[56px] px-4 bg-[#F2EDE1] border-b-[1.5px] border-[#CFC4B0] shrink-0 select-none">
      {/* Left: Mobile Menu / Sidebar Restore + Route Breadcrumb + Project Context Selector */}
      <div className="flex items-center gap-2.5 min-w-0">
        {/* Mobile drawer button */}
        <button
          type="button"
          aria-label="Mở menu điều hướng"
          onClick={() => setMobileNavOpen(true)}
          className="lg:hidden w-8 h-8 rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] flex items-center justify-center text-[#1D1C27] cursor-pointer"
        >
          <Menu className="size-4" />
        </button>

        {/* Desktop Sidebar Mode Toggle (Especially visible when Sidebar is Hidden) */}
        <button
          type="button"
          onClick={() =>
            sidebarMode === 'hidden' ? setSidebarMode('expanded') : cycleSidebarMode()
          }
          title={`Chế độ Sidebar hiện tại: ${sidebarMode} (Bấm để đổi Expanded / Compact / Hidden)`}
          className={`hidden lg:inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl border text-[12px] font-bold transition-all cursor-pointer ${
            sidebarMode === 'hidden'
              ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27] shadow-[0_2px_0_#6E582C]'
              : 'bg-[#FEFDFA] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#FAF5EC]'
          }`}
        >
          <PanelLeft className="size-3.5" />
          {sidebarMode === 'hidden' && <span>Hiện Sidebar</span>}
        </button>

        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="hidden sm:flex items-center gap-1.5 text-[13px] min-w-0">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C7465] hidden xl:inline">
            {groupLabel}
          </span>
          <ChevronRight className="size-3.5 text-[#9E9585] hidden xl:inline shrink-0" />
          <button
            type="button"
            onClick={() => navigate(parentItem.to)}
            className="font-extrabold text-[#1D1C27] hover:underline whitespace-nowrap cursor-pointer"
          >
            {parentItem.label}
          </button>
          {activeChild && (
            <>
              <ChevronRight className="size-3.5 text-[#9E9585] shrink-0" />
              <span className="font-bold text-[#6E582C] truncate max-w-[190px]">
                {activeChild.label}
              </span>
            </>
          )}
        </nav>

        {/* Active Project Selector Pill */}
        <div className="hidden md:flex items-center gap-1.5 ml-2 pl-2.5 border-l border-[#CFC4B0]">
          <FolderKanban className="size-3.5 text-[#B8436B] shrink-0" />
          <div className="inline-flex items-center rounded-full bg-[#FEFDFA] border border-[#CFC4B0] p-0.5">
            {projects.map((p) => {
              const active = p.id === activeProjectId;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActiveProjectId(p.id)}
                  title={p.title}
                  className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-extrabold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#6E582C] text-[#FEFDFA]'
                      : 'text-[#4E4A40] hover:text-[#1D1C27]'
                  }`}
                >
                  {p.code}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Runtime & REA-MẮT Badge + Live Workspace + Approvals + Tasks + Remote Companion + Focus Mode + AI Assistant */}
      <div className="flex items-center gap-1.5 shrink-0">
        {/* Runtime & REA-MẮT Status Pill */}
        <button
          type="button"
          onClick={() => navigate('/browser')}
          title="Browser Gateway & REA-MẮT Eye Collector Online trên Profile 20"
          className="hidden 2xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#EEF7F1] border border-[#8EC9A3] text-[#185C37] text-[11.5px] font-extrabold cursor-pointer hover:bg-[#CBE3D3]"
        >
          <Eye className="size-3.5" />
          <span>REA-MẮT · Profile 20</span>
        </button>

        {/* Quick Live Workspace Button */}
        <TactileButton
          variant="tactile-pill"
          size="xs"
          icon={<Radio className="size-3.5 text-[#2E7D4F]" />}
          onClick={() => navigate('/live')}
        >
          <span className="hidden sm:inline">Live</span>
        </TactileButton>

        {/* Task Monitor Drawer Trigger */}
        <TactileButton
          variant="tactile-pill"
          size="xs"
          icon={<Activity className="size-3.5 text-[#1E4E79]" />}
          onClick={() => setTaskMonitorOpen(true)}
        >
          <span className="font-mono font-extrabold">{runningTaskCount}</span>
          <span className="hidden md:inline">Đang chạy</span>
        </TactileButton>

        {/* Approval Center & Notifications Drawer Trigger */}
        <TactileButton
          variant={pendingApprovalCount > 0 || unknownCount > 0 ? 'warm-bronze' : 'tactile-pill'}
          size="xs"
          icon={<ShieldAlert className="size-3.5" />}
          onClick={() => setApprovalCenterOpen(true)}
        >
          <span>Duyệt ({pendingApprovalCount})</span>
        </TactileButton>

        {/* Remote Companion (Mobile View Simulator) */}
        <TactileButton
          variant={remoteCompanionOpen ? 'primary-ink' : 'tactile-pill'}
          size="xs"
          icon={<Smartphone className="size-3.5" />}
          onClick={() => setRemoteCompanionOpen(!remoteCompanionOpen)}
          title="Mở Miro Remote Companion (Mô phỏng điều khiển từ điện thoại)"
        >
          <span className="hidden lg:inline">Mobile</span>
        </TactileButton>

        {/* Focus Mode Toggle */}
        <TactileButton
          variant={focusMode ? 'primary-ink' : 'ghost'}
          size="xs"
          icon={focusMode ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          onClick={toggleFocusMode}
          title="Bật/Tắt Focus Mode (Giữ nguyên thanh Safety & Ownership)"
        >
          <span className="hidden xl:inline">{focusMode ? 'Thoát Focus' : 'Focus'}</span>
        </TactileButton>

        {/* Notification Center Bell */}
        <button
          type="button"
          onClick={() => setNotificationCenterOpen(!notificationCenterOpen)}
          title="Trung tâm Thông báo"
          className="relative w-8 h-8 rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] hover:border-[#8B713E] flex items-center justify-center text-[#1D1C27] cursor-pointer"
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#B8436B] text-[#FEFDFA] text-[10px] font-extrabold flex items-center justify-center tabular-nums">
              {unreadCount}
            </span>
          )}
        </button>

        {/* Contextual AI Assistant Drawer */}
        <TactileButton
          variant={aiAssistantOpen ? 'primary-ink' : 'tactile-pill'}
          size="xs"
          icon={<MessageSquareText className="size-3.5" />}
          onClick={() => setAiAssistantOpen(!aiAssistantOpen)}
        >
          <span className="hidden md:inline">Trợ lý AI</span>
        </TactileButton>
      </div>
    </header>
  );
}
