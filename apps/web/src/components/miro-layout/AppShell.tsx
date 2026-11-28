"use client";

import React, { useEffect } from 'react';
import type { ReactNode } from 'react';
import { NavLink, useLocation } from '@/lib/router-compat';
import { Toaster } from 'sonner';
import {
  Activity,
  Film,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  PanelLeftOpen,
  ShieldAlert,
} from 'lucide-react';
import { useMiroStore } from '../../stores/useMiroStore';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import { GlobalSidebar } from './GlobalSidebar';
import { GlobalHeader } from './GlobalHeader';
import { TaskMonitorDrawer } from './TaskMonitorDrawer';
import { ApprovalCenterDrawer } from './ApprovalCenterDrawer';
import { NotificationCenterDrawer } from './NotificationCenterDrawer';
import { ContextualAiAssistantDrawer } from './ContextualAiAssistantDrawer';
import { CommandPalette } from './CommandPalette';
import {
  OwnershipAndSafetyBanner,
  RemoteCompanionModal,
  SharedArtifactViewerModal,
  SharedEvidenceInspectorDrawer,
  SharedResourcePickerModal,
} from '@/features/design-system/components/SharedWorkspaceComponents';

export function AppShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const mobileNavOpen = useMiroStore((s) => s.mobileNavOpen);
  const setMobileNavOpen = useMiroStore((s) => s.setMobileNavOpen);
  const setCommandPaletteOpen = useMiroStore((s) => s.setCommandPaletteOpen);
  const setTaskMonitorOpen = useMiroStore((s) => s.setTaskMonitorOpen);
  const setApprovalCenterOpen = useMiroStore((s) => s.setApprovalCenterOpen);

  const {
    sidebarMode,
    setSidebarMode,
    focusMode,
    approvals,
  } = useMiroScenario();

  const pendingApprovals = approvals.filter((a) => a.status === 'pending').length;

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(!useMiroStore.getState().commandPaletteOpen);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCommandPaletteOpen]);

  return (
    <div
      className="miro-ds-root flex h-screen w-screen overflow-hidden bg-[var(--ds-paper-canvas)] text-[var(--ds-ink-primary)]"
      data-art-variant="tactile"
      suppressHydrationWarning
    >
      {/* Desktop Sidebar (Hidden automatically when focusMode is true or sidebarMode is 'hidden') */}
      {!focusMode && sidebarMode !== 'hidden' && (
        <div className="hidden lg:flex h-full shrink-0">
          <GlobalSidebar />
        </div>
      )}

      {/* Floating Restore Button when Sidebar is Hidden */}
      {!focusMode && sidebarMode === 'hidden' && (
        <button
          type="button"
          onClick={() => setSidebarMode('expanded')}
          title="Khôi phục thanh điều hướng Sidebar"
          className="hidden lg:flex fixed bottom-5 left-4 z-40 items-center gap-1.5 px-3 py-2 rounded-full bg-[#1D1C27] text-[#FEFDFA] border-[1.5px] border-[#6E582C] shadow-[0_3px_0_#6E582C] text-[12px] font-extrabold cursor-pointer hover:-translate-y-0.5 transition-transform"
        >
          <PanelLeftOpen className="size-4 text-[#E8DBBE]" />
          <span>Mở Sidebar</span>
        </button>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden bg-[#1D1C27]/45 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileNavOpen(false);
          }}
        >
          <GlobalSidebar mobile />
        </div>
      )}

      {/* Main Column */}
      <div className="flex flex-1 flex-col min-w-0 h-full overflow-hidden">
        <GlobalHeader />
        {/* Safety, Lease Ownership, Approval & 2-Phase Stop Banner — ALWAYS visible even in Focus Mode! */}
        <OwnershipAndSafetyBanner />

        <main className="flex-1 min-h-0 overflow-y-auto relative pb-[60px] lg:pb-0">
          {children}
        </main>
      </div>

      {/* Mobile Compact Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 inset-x-0 z-30 flex lg:hidden items-center justify-around h-[58px] bg-[#F2EDE1] border-t-[1.5px] border-[#CFC4B0] px-1"
      >
        <NavLink
          to="/overview"
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] text-[11px] font-extrabold ${
            location.pathname.startsWith('/overview') ? 'text-[#6E582C]' : 'text-[#4E4A40]'
          }`}
        >
          <LayoutDashboard className="size-4 mb-0.5" />
          <span>Tổng quan</span>
        </NavLink>
        <NavLink
          to="/workspace"
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] text-[11px] font-extrabold ${
            location.pathname.startsWith('/workspace') ? 'text-[#6E4CB0]' : 'text-[#4E4A40]'
          }`}
        >
          <MessageSquare className="size-4 mb-0.5" />
          <span>AI</span>
        </NavLink>
        <NavLink
          to="/studio"
          className={`flex flex-col items-center justify-center min-w-[56px] min-h-[44px] text-[11px] font-extrabold ${
            location.pathname.startsWith('/studio') ? 'text-[#B8436B]' : 'text-[#4E4A40]'
          }`}
        >
          <Film className="size-4 mb-0.5" />
          <span>Studio</span>
        </NavLink>
        <button
          type="button"
          onClick={() => setTaskMonitorOpen(true)}
          className="flex flex-col items-center justify-center min-w-[56px] min-h-[44px] text-[11px] font-extrabold text-[#4E4A40] cursor-pointer"
        >
          <Activity className="size-4 mb-0.5" />
          <span>Giám sát</span>
        </button>
        <button
          type="button"
          onClick={() => setApprovalCenterOpen(true)}
          className="relative flex flex-col items-center justify-center min-w-[56px] min-h-[44px] text-[11px] font-extrabold text-[#4E4A40] cursor-pointer"
        >
          <ShieldAlert className="size-4 mb-0.5 text-[#C86728]" />
          <span>Duyệt ({pendingApprovals})</span>
        </button>
      </nav>

      {/* Global Overlays & Shared Modals */}
      <TaskMonitorDrawer />
      <ApprovalCenterDrawer />
      <NotificationCenterDrawer />
      <ContextualAiAssistantDrawer />
      <CommandPalette />
      <SharedResourcePickerModal />
      <SharedArtifactViewerModal />
      <SharedEvidenceInspectorDrawer />
      <RemoteCompanionModal />

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: '#FEFDFA',
            color: '#1D1C27',
            border: '1.5px solid #CFC4B0',
            borderRadius: '14px',
            boxShadow: '0 3px 0 #C2B295',
            fontSize: '13px',
            fontWeight: 700,
          },
        }}
      />
    </div>
  );
}
