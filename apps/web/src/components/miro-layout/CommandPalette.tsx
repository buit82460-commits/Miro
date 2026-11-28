"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  Activity,
  Eye,
  Film,
  FolderKanban,
  ListChecks,
  Search,
  Send,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Workflow,
} from 'lucide-react';
import { useMiroStore } from '../../stores/useMiroStore';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import { TactileSemanticBadge } from '@/features/design-system/components/TactileCommonComponents';
import { IA_V02_NAV_ITEMS } from './navigation-config';

interface PaletteItem {
  id: string;
  group: string;
  label: string;
  sublabel?: string;
  badge?: string;
  onSelect: () => void;
}

export function CommandPalette() {
  const navigate = useNavigate();

  const open = useMiroStore((s) => s.commandPaletteOpen);
  const setOpen = useMiroStore((s) => s.setCommandPaletteOpen);
  const setTaskMonitorOpen = useMiroStore((s) => s.setTaskMonitorOpen);
  const setApprovalCenterOpen = useMiroStore((s) => s.setApprovalCenterOpen);

  const {
    tasks,
    assets,
    workflows,
    setResourcePickerOpen,
    setEvidenceInspectorOpen,
    setRemoteCompanionOpen,
    reconcilePublicationViaEye,
  } = useMiroScenario();

  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);

  const closeAnd = (fn: () => void) => {
    setOpen(false);
    setQuery('');
    fn();
  };

  const items = useMemo<PaletteItem[]>(() => {
    const quickActions: PaletteItem[] = [
      {
        id: 'act-reconcile-threads',
        group: 'Hành động KANS 377 Khẩn cấp',
        label: 'Chạy Đối soát REA-MẮT cho bài Threads @kemkhongta (#377901)',
        sublabel: 'Xử lý trạng thái UNKNOWN mà không đăng lại (No Replay)',
        badge: 'UNKNOWN',
        onSelect: () =>
          closeAnd(() => {
            void reconcilePublicationViaEye('pub-kans-threads-01');
            navigate('/publishing/pub-kans-threads-01');
          }),
      },
      {
        id: 'act-approve-tiktok',
        group: 'Hành động KANS 377 Khẩn cấp',
        label: 'Mở Cổng duyệt Write Gate: Đăng TikTok @haodaojrk5 (rev-4)',
        sublabel: 'Kiểm tra Fingerprint sha256:8f9a…21c',
        badge: 'Approval',
        onSelect: () => closeAnd(() => setApprovalCenterOpen(true)),
      },
      {
        id: 'act-evidence-inspector',
        group: 'Công cụ Toàn cục',
        label: 'Mở Thanh tra Bằng chứng REA-MẮT & REA-MEDIA (E02/E03)',
        sublabel: 'Observed vs Derived vs Residual Unknown',
        onSelect: () => closeAnd(() => setEvidenceInspectorOpen(true)),
      },
      {
        id: 'act-resource-picker',
        group: 'Công cụ Toàn cục',
        label: 'Mở Bộ chọn Tài nguyên & Artifact KANS 377 (SHA-256)',
        sublabel: 'Chọn video KOL, kịch bản hoặc relink tệp thiếu',
        onSelect: () => closeAnd(() => setResourcePickerOpen(true)),
      },
      {
        id: 'act-remote-companion',
        group: 'Công cụ Toàn cục',
        label: 'Mở Miro Remote Companion (Giao diện Di động)',
        sublabel: 'Giao việc từ xa, duyệt Write Gate & Request Stop 2 pha',
        onSelect: () => closeAnd(() => setRemoteCompanionOpen(true)),
      },
      {
        id: 'act-task-monitor',
        group: 'Công cụ Toàn cục',
        label: 'Mở Khay Giám sát Tác vụ Đang chạy',
        sublabel: `${tasks.length} tác vụ trong kịch bản KANS 377`,
        onSelect: () => closeAnd(() => setTaskMonitorOpen(true)),
      },
    ];

    const navItems: PaletteItem[] = IA_V02_NAV_ITEMS.flatMap((nav) => {
      const parentEntry: PaletteItem = {
        id: `nav-${nav.id}`,
        group: 'Điều hướng IA v0.2 (15 Mục)',
        label: nav.label,
        sublabel: nav.to,
        badge: nav.badge,
        onSelect: () => closeAnd(() => navigate(nav.to)),
      };
      const childEntries: PaletteItem[] = (nav.children ?? []).map((c) => ({
        id: `nav-child-${c.id}`,
        group: 'Điều hướng IA v0.2 (15 Mục)',
        label: `${nav.label} → ${c.label}`,
        sublabel: c.to,
        badge: c.badge,
        onSelect: () => closeAnd(() => navigate(c.to)),
      }));
      return [parentEntry, ...childEntries];
    });

    const entityItems: PaletteItem[] = [
      ...tasks.map((t) => ({
        id: `tsk-${t.id}`,
        group: 'Tác vụ KANS 377',
        label: t.title,
        sublabel: `${t.progressLabel} · ${t.actorAccount}`,
        badge: t.status,
        onSelect: () => closeAnd(() => navigate('/tasks')),
      })),
      ...assets.map((a) => ({
        id: `ast-${a.id}`,
        group: 'Tài nguyên & Artifact',
        label: a.title,
        sublabel: `${a.filename} · ${a.sha256.slice(0, 18)}…`,
        badge: a.kind,
        onSelect: () => closeAnd(() => navigate(`/library/assets/${a.id}`)),
      })),
      ...workflows.map((w) => ({
        id: `wf-${w.id}`,
        group: 'Workflows',
        label: w.title,
        sublabel: `${w.version} · ${w.maturity}`,
        onSelect: () => closeAnd(() => navigate(`/workflows/${w.id}`)),
      })),
    ];

    const all = [...quickActions, ...navItems, ...entityItems];
    if (!query.trim()) return all;
    const q = query.toLowerCase();
    return all.filter(
      (i) =>
        i.label.toLowerCase().includes(q) ||
        (i.sublabel?.toLowerCase().includes(q) ?? false) ||
        i.group.toLowerCase().includes(q)
    );
  }, [
    query,
    tasks,
    assets,
    workflows,
    navigate,
    reconcilePublicationViaEye,
    setApprovalCenterOpen,
    setEvidenceInspectorOpen,
    setResourcePickerOpen,
    setRemoteCompanionOpen,
    setTaskMonitorOpen,
  ]);

  useEffect(() => {
    setSelectedIdx(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((i) => (items.length ? (i + 1) % items.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
      } else if (e.key === 'Enter' && items[selectedIdx]) {
        e.preventDefault();
        items[selectedIdx].onSelect();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, items, selectedIdx, setOpen]);

  if (!open) return null;

  const grouped = items.reduce<Record<string, { item: PaletteItem; flatIdx: number }[]>>(
    (acc, item, idx) => {
      (acc[item.group] ??= []).push({ item, flatIdx: idx });
      return acc;
    },
    {}
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[10vh] px-4 bg-[#1D1C27]/45 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-label="Bảng lệnh nhanh Miro"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full max-w-[640px] rounded-[24px] bg-[#F3EDE0] border-[1.5px] border-[#C9BBA0] shadow-[var(--ds-shadow-modal)] overflow-hidden">
        <div className="flex items-center gap-3 px-5 h-14 border-b border-[#DED6C6] bg-[#FEFDFA]">
          <Search className="size-4 text-[#6E582C] shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm màn hình IA v0.2, tác vụ KANS 377, mã băm SHA-256 hoặc lệnh đối soát..."
            className="flex-1 bg-transparent text-[14.5px] font-medium text-[#1D1C27] placeholder:text-[#9E9585] focus:outline-none"
          />
          <kbd className="font-mono text-[11px] font-bold text-[#6E582C] bg-[#EFE6D1] border border-[#C9BBA0] rounded-md px-2 py-0.5">
            ESC
          </kbd>
        </div>

        <div className="max-h-[420px] overflow-y-auto p-3 space-y-3.5">
          {items.length === 0 ? (
            <p className="py-10 text-center text-[13.5px] font-bold text-[#7C7465]">
              Không tìm thấy kết quả phù hợp cho &ldquo;{query}&rdquo;.
            </p>
          ) : (
            Object.entries(grouped).map(([group, entries]) => (
              <div key={group} className="space-y-1">
                <p className="px-3 py-1 text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E582C]">
                  {group}
                </p>
                {entries.map(({ item, flatIdx }) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setSelectedIdx(flatIdx)}
                    onClick={item.onSelect}
                    className={`flex w-full items-center justify-between gap-3 rounded-[14px] px-3.5 py-2.5 text-left text-[13px] transition-all cursor-pointer border ${
                      flatIdx === selectedIdx
                        ? 'bg-[#EFE5D0] text-[#1D1C27] border-[#8B713E] shadow-[0_2px_0_#8B713E]'
                        : 'bg-[#FEFDFA]/80 text-[#4E4A40] border-transparent hover:bg-[#FEFDFA]'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-[#1D1C27] truncate">{item.label}</p>
                      {item.sublabel && (
                        <p className="text-[11.5px] font-mono text-[#7C7465] truncate">
                          {item.sublabel}
                        </p>
                      )}
                    </div>
                    {item.badge && (
                      <TactileSemanticBadge
                        tone={
                          item.badge === 'UNKNOWN'
                            ? 'unknown'
                            : item.badge === 'Approval'
                            ? 'approval'
                            : 'neutral'
                        }
                      >
                        {item.badge}
                      </TactileSemanticBadge>
                    )}
                  </button>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="flex items-center justify-between px-5 py-2.5 border-t border-[#DED6C6] bg-[#ECE4D3] text-[11.5px] font-bold text-[#4E4A40]">
          <span>↑↓ Di chuyển · Enter Chọn · Esc Đóng</span>
          <span className="font-mono text-[#6E582C]">MIRO. COMMAND PALETTE · KANS 377</span>
        </div>
      </div>
    </div>
  );
}
