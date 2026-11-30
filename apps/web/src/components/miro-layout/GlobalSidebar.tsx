"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from '@/lib/router-compat';
import {
  ChevronDown,
  Clock,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { useMiroStore } from '../../stores/useMiroStore';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import { MODULE_COLOR_RAMPS } from '@/features/design-system/tokens/design-tokens';
import { MiroSidebarModuleBadge } from '@/features/design-system/assets/MiroIllustrations';
import { TactileButton } from '@/features/design-system/components/TactileCommonComponents';
import {
  DEVELOPER_ADVANCED_LINKS,
  IA_V02_NAV_GROUPS,
  IA_V02_NAV_ITEMS,
  isNavTopLevelActive,
  type NavTopLevelItem,
} from './navigation-config';

export function GlobalSidebar({ mobile = false }: { mobile?: boolean }) {
  const navigate = useNavigate();
  const location = useLocation();

  const setCommandPaletteOpen = useMiroStore((s) => s.setCommandPaletteOpen);
  const setMobileNavOpen = useMiroStore((s) => s.setMobileNavOpen);

  const {
    sidebarMode,
    setSidebarMode,
    cycleSidebarMode,
    favorites,
    toggleFavorite,
    isFavorite,
    recentDestinations,
    recordDestination,
    activeProject,
    tasks,
    approvals,
  } = useMiroScenario();

  const effectiveMode = mobile ? 'expanded' : sidebarMode;
  // Hydration guard: server renders expanded; apply persisted compact/hidden only after mount.
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);
  const renderMode = mounted ? effectiveMode : 'expanded';
  const isCompact = renderMode === 'compact';
  const isHidden = renderMode === 'hidden';

  const [quickAccessOpen, setQuickAccessOpen] = useState(false);
  const [quickAccessSeeAll, setQuickAccessSeeAll] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const raw = window.localStorage.getItem('miro-demo-scenario-v1-sidebarGroups');
      if (raw) return JSON.parse(raw) as Record<string, boolean>;
    } catch {
      // ignore
    }
    return {};
  });
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({});
  const [compactFlyoutItemId, setCompactFlyoutItemId] = useState<string | null>(null);

  const runningTaskCount = tasks.filter(
    (t) => t.status === 'running' || t.status === 'awaiting_approval'
  ).length;
  const pendingApprovalCount = approvals.filter((a) => a.status === 'pending').length;

  const activeGroupId = useMemo(() => {
    for (const group of IA_V02_NAV_GROUPS) {
      if (group.items.some((item) => isNavTopLevelActive(item, location.pathname))) {
        return group.id;
      }
    }
    return IA_V02_NAV_GROUPS[0].id;
  }, [location.pathname]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        'miro-demo-scenario-v1-sidebarGroups',
        JSON.stringify(collapsedGroups)
      );
    } catch {
      // DEMO-only: ignore quota errors.
    }
  }, [collapsedGroups]);

  if (isHidden && !mobile) {
    return null;
  }

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const toggleParentMenu = (itemId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    setExpandedParents((prev) => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const handleNavigate = (to: string, label: string) => {
    recordDestination(to, label);
    navigate(to);
    setCompactFlyoutItemId(null);
    if (mobile) setMobileNavOpen(false);
  };

  const renderTopLevelItem = (item: NavTopLevelItem) => {
    const ramp = MODULE_COLOR_RAMPS[item.moduleColor];
    const isActive = isNavTopLevelActive(item, location.pathname);
    const hasChildren = Boolean(item.children && item.children.length > 0);
    const isParentExpanded = Boolean(expandedParents[item.id] || isActive);
    const fav = isFavorite(item.to);

    return (
      <li
        key={item.id}
        className="relative"
        onMouseEnter={() => {
          if (isCompact && hasChildren) setCompactFlyoutItemId(item.id);
        }}
        onMouseLeave={() => {
          if (isCompact && compactFlyoutItemId === item.id) setCompactFlyoutItemId(null);
        }}
      >
        <div
          style={
            isActive
              ? {
                  backgroundColor: ramp.roles.selected,
                  borderColor: ramp.roles.border,
                  boxShadow: `0 2.5px 0 ${ramp.roles.lip}`,
                  color: '#1D1C27',
                }
              : undefined
          }
          className={`group flex items-center justify-between rounded-[14px] border-[1.5px] transition-all duration-150 ${
            isCompact ? 'p-1.5 justify-center' : 'px-2.5 py-1.5'
          } ${
            isActive
              ? 'font-extrabold'
              : 'border-transparent text-[#4E4A40] hover:bg-[#E7DEC9]/65 hover:text-[#1D1C27] font-bold'
          }`}
        >
          {/* Main clickable area -> navigates directly to item.to */}
          <button
            type="button"
            title={isCompact ? item.label : undefined}
            onClick={() => handleNavigate(item.to, item.label)}
            className={`flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer ${
              isCompact ? 'justify-center' : ''
            }`}
          >
            <MiroSidebarModuleBadge topic={item.illustrationTopic} color={item.moduleColor} />
            {!isCompact && (
              <span className="text-[13.5px] truncate leading-tight">{item.label}</span>
            )}
          </button>

          {/* Right controls: Badges, Favorite star, Expand chevron */}
          {!isCompact && (
            <div className="flex items-center gap-1 shrink-0 ml-1">
              {item.id === 'nav-tasks' && mounted && runningTaskCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10.5px] font-extrabold bg-[#6E582C] text-[#FEFDFA] tabular-nums">
                  {runningTaskCount}
                </span>
              )}
              {item.badge && item.id !== 'nav-tasks' && (
                <span
                  style={{
                    backgroundColor: '#FEFDFA',
                    color: ramp.roles.ink,
                    borderColor: ramp.roles.border,
                  }}
                  className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold border"
                >
                  {item.badge}
                </span>
              )}

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFavorite(item.to);
                }}
                aria-label={fav ? 'Bỏ ghim yêu thích' : 'Ghim vào Truy cập nhanh'}
                title={fav ? 'Bỏ ghim' : 'Ghim vào Truy cập nhanh'}
                className={`p-1 rounded-md transition-opacity cursor-pointer ${
                  fav
                    ? 'text-[#C86728] opacity-100'
                    : 'text-[#7C7465] opacity-0 group-hover:opacity-100 hover:bg-[#DED6C6]'
                }`}
              >
                <Star className="size-3.5" fill={fav ? '#C86728' : 'none'} />
              </button>

              {hasChildren && (
                <button
                  type="button"
                  onClick={(e) => toggleParentMenu(item.id, e)}
                  aria-label={`Đóng mở mục con ${item.label}`}
                  className="p-1 rounded-md text-[#4E4A40] hover:bg-[#DED6C6]/80 cursor-pointer"
                >
                  <ChevronDown
                    className={`size-3.5 transition-transform duration-150 ${
                      isParentExpanded ? 'rotate-0' : '-rotate-90'
                    }`}
                  />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Expanded Mode Children List */}
        {!isCompact && hasChildren && isParentExpanded && (
          <ul className="mt-1 ml-5 pl-3 border-l-[1.5px] border-[#CFC4B0] space-y-1">
            {item.children!.map((child) => {
              const cleanChildBase = child.to.split('?')[0];
              const isChildActive =
                location.pathname === cleanChildBase &&
                (!child.to.includes('?') || child.to === item.to);
              return (
                <li key={child.id}>
                  <button
                    type="button"
                    onClick={() => handleNavigate(child.to, child.label)}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[10px] text-[12.5px] text-left transition-colors cursor-pointer ${
                      isChildActive
                        ? 'bg-[#FEFDFA] text-[#1D1C27] font-extrabold border border-[#CFC4B0] shadow-2xs'
                        : 'text-[#4E4A40] font-semibold hover:bg-[#E7DEC9]/55 hover:text-[#1D1C27]'
                    }`}
                  >
                    <span className="truncate">{child.label}</span>
                    {child.id === 'tsk-approvals' && mounted && pendingApprovalCount > 0 ? (
                      <span className="px-1.5 py-0.2 rounded-full text-[10px] font-extrabold bg-[#F7ECD5] text-[#6B4D12] border border-[#D4B26A]">
                        {pendingApprovalCount}
                      </span>
                    ) : child.badge ? (
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-[#EDE3CE] text-[#6E582C]">
                        {child.badge}
                      </span>
                    ) : null}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {/* Compact Mode Flyout Popover */}
        {isCompact && hasChildren && compactFlyoutItemId === item.id && (
          <div className="fixed left-[72px] z-50 w-64 rounded-[18px] bg-[#FAF5EC] border-[1.5px] border-[#C9BBA0] shadow-[0_4px_0_#C7B99E,0_14px_28px_rgba(29,28,39,0.18)] p-3 space-y-2">
            <div className="flex items-center justify-between border-b border-[#DED6C6] pb-2">
              <span className="text-[13.5px] font-extrabold text-[#1D1C27]">{item.label}.</span>
              {item.badge && (
                <span className="text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-[#EDE3CE] text-[#6E582C]">
                  {item.badge}
                </span>
              )}
            </div>
            <ul className="space-y-1">
              {item.children!.map((child) => (
                <li key={child.id}>
                  <button
                    type="button"
                    onClick={() => handleNavigate(child.to, child.label)}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[12.5px] font-bold text-[#1D1C27] hover:bg-[#EFE6D1] text-left cursor-pointer"
                  >
                    <span className="truncate">{child.label}</span>
                    {child.badge && (
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#FEFDFA] border border-[#CFC4B0]">
                        {child.badge}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </li>
    );
  };

  return (
    <aside
      aria-label="Primary navigation"
      className={`flex flex-col h-full bg-[#F2EDE1] border-r-[1.5px] border-[#CFC4B0] select-none shrink-0 transition-all duration-200 ${
        mobile ? 'w-[276px]' : isCompact ? 'w-[68px]' : 'w-[268px]'
      }`}
    >
      {/* Top Area: Wordmark MIRO. + Search Ctrl+K + CTA "+ Giao việc mới" */}
      <div className="px-3 pt-3.5 pb-2.5 space-y-2.5 border-b border-[#DED6C6] shrink-0">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleNavigate('/overview', 'Tổng quan')}
            className="flex items-center gap-2 cursor-pointer group"
          >
            <span className="w-8 h-8 rounded-[10px] bg-[#1D1C27] text-[#FEFDFA] font-extrabold text-[16px] flex items-center justify-center shadow-[0_2px_0_#6E582C]">
              M.
            </span>
            {!isCompact && (
              <div className="text-left">
                <span
                  className="text-[19px] font-extrabold tracking-tight text-[#1D1C27] block leading-none"
                  style={{ fontFamily: 'var(--ds-font-display)' }}
                >
                  MIRO.
                </span>
                <span className="text-[10.5px] font-bold text-[#6E582C] tracking-wide">
                  TACTILE WORKSPACE
                </span>
              </div>
            )}
          </button>

          {mobile ? (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="w-7 h-7 rounded-lg bg-[#E8DFCE] text-[#1D1C27] flex items-center justify-center cursor-pointer"
            >
              <X className="size-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={cycleSidebarMode}
              title={`Chế độ Sidebar: ${sidebarMode} (Bấm để chuyển Expanded / Compact / Hidden)`}
              className="w-7 h-7 rounded-lg bg-[#E8DFCE] hover:bg-[#DECFA9] text-[#1D1C27] flex items-center justify-center cursor-pointer transition-colors"
            >
              {isCompact ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            </button>
          )}
        </div>

        {/* Search Command Palette Trigger */}
        <button
          type="button"
          onClick={() => {
            setCommandPaletteOpen(true);
            if (mobile) setMobileNavOpen(false);
          }}
          title="Tìm kiếm nhanh & Bảng lệnh (Ctrl+K)"
          className={`w-full flex items-center rounded-[12px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] text-[#4E4A40] hover:border-[#8B713E] hover:text-[#1D1C27] transition-all cursor-pointer ${
            isCompact ? 'h-9 justify-center' : 'h-9 justify-between px-3 text-[12.5px] font-bold'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="size-3.5 text-[#6E582C] shrink-0" />
            {!isCompact && <span className="truncate">Tìm kiếm · Lệnh</span>}
          </span>
          {!isCompact && (
            <kbd className="font-mono text-[10.5px] font-bold text-[#6E582C] bg-[#EFE6D1] border border-[#C9BBA0] rounded px-1.5 py-0.5">
              Ctrl+K
            </kbd>
          )}
        </button>

        {/* Primary CTA: + Giao việc mới */}
        <TactileButton
          variant="warm-bronze"
          size="sm"
          icon={<Plus className="size-4" />}
          onClick={() => handleNavigate('/workspace', 'AI Workspace')}
          className="w-full"
        >
          {!isCompact ? 'Giao việc mới' : undefined}
        </TactileButton>
      </div>

      {/* Scrollable Navigation Body */}
      <nav
        aria-label="Workspace sections"
        className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-3.5"
      >
        {/* 1. TRUY CẬP NHANH + GẦN ĐÂY — collapsible, gọn mặc định */}
        {!isCompact && (favorites.length > 0 || recentDestinations.length > 0) && (
          <div className="rounded-[16px] bg-[#FAF5EC] border border-[#DED6C6] p-2">
            <button
              type="button"
              onClick={() => setQuickAccessOpen((v) => !v)}
              aria-expanded={quickAccessOpen}
              className="w-full flex items-center justify-between px-1 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#6E582C] hover:text-[#1D1C27] cursor-pointer"
            >
              <span className="flex items-center gap-1">
                <Star className="size-3 fill-[#C86728] text-[#C86728]" />
                <span>Truy cập nhanh · Gần đây</span>
              </span>
              <ChevronDown
                className={`size-3 transition-transform duration-150 ${quickAccessOpen ? '' : '-rotate-90'}`}
              />
            </button>
            {!quickAccessOpen ? (
              <div className="px-1 pt-1 space-y-1">
                {favorites.slice(0, 2).map((favPath) => {
                  const matched = IA_V02_NAV_ITEMS.find((i) => i.to === favPath);
                  const label =
                    matched?.label ??
                    (favPath.includes('proj-kans-377')
                      ? 'Chiến dịch KANS 377'
                      : favPath === '/live'
                      ? 'Live Workspace'
                      : favPath);
                  return (
                    <button
                      key={favPath}
                      type="button"
                      onClick={() => handleNavigate(favPath, label)}
                      className="w-full text-left truncate px-1 py-0.5 rounded-lg text-[11.5px] font-bold text-[#4E4A40] hover:bg-[#EFE6D1] hover:text-[#1D1C27] cursor-pointer"
                    >
                      {label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setQuickAccessOpen(true)}
                  className="px-1 text-[11px] font-extrabold text-[#6E582C] hover:underline cursor-pointer"
                >
                  Xem tất cả ({favorites.length + recentDestinations.length})
                </button>
              </div>
            ) : (
              <div className="pt-1 space-y-2">
            {favorites.length > 0 && (
              <div className="space-y-1">
                <div className="flex items-center justify-between px-1 text-[10px] font-extrabold uppercase tracking-wider text-[#6E582C]">
                  <span>Yêu thích</span>
                  <span>{favorites.length}</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(quickAccessSeeAll ? favorites : favorites.slice(0, 5)).map((favPath) => {
                    const matched = IA_V02_NAV_ITEMS.find((i) => i.to === favPath);
                    const label =
                      matched?.label ??
                      (favPath.includes('proj-kans-377')
                        ? 'Chiến dịch KANS 377'
                        : favPath === '/live'
                        ? 'Live Workspace'
                        : favPath);
                    return (
                      <button
                        key={favPath}
                        type="button"
                        onClick={() => handleNavigate(favPath, label)}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11.5px] font-bold bg-[#FEFDFA] border border-[#CFC4B0] text-[#1D1C27] hover:border-[#8B713E] cursor-pointer"
                      >
                        <span className="truncate max-w-[130px]">{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {recentDestinations.length > 0 && (
              <div className="space-y-1 pt-1 border-t border-[#DED6C6]">
                <div className="flex items-center justify-between px-1 text-[10px] font-extrabold uppercase tracking-wider text-[#7C7465]">
                  <span className="flex items-center gap-1">
                    <Clock className="size-3" />
                    <span>Gần đây</span>
                  </span>
                </div>
                <div className="space-y-0.5">
                  {(quickAccessSeeAll ? recentDestinations : recentDestinations.slice(0, 3)).map((rec) => (
                    <button
                      key={rec.path}
                      type="button"
                      onClick={() => handleNavigate(rec.path, rec.label)}
                      className="w-full flex items-center justify-between px-2 py-1 rounded-lg text-[11.5px] font-semibold text-[#4E4A40] hover:bg-[#EFE6D1] hover:text-[#1D1C27] cursor-pointer"
                    >
                      <span className="truncate">{rec.label}</span>
                      <span className="font-mono text-[10px] text-[#7C7465] shrink-0 ml-1">
                        {rec.timestamp}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
                {(favorites.length > 5 || recentDestinations.length > 3) && (
                  <button
                    type="button"
                    onClick={() => setQuickAccessSeeAll((v) => !v)}
                    className="px-1 text-[11px] font-extrabold text-[#6E582C] hover:underline cursor-pointer"
                  >
                    {quickAccessSeeAll ? 'Thu gọn' : 'Xem tất cả'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* 2. FIVE IA v0.2 NAVIGATION GROUPS — collapse độc lập, mặc định chỉ mở group chứa route */}
        {IA_V02_NAV_GROUPS.map((group) => {
          const persisted = collapsedGroups[group.id];
          const isGroupCollapsed = mounted
            ? (persisted ?? group.id !== activeGroupId)
            : group.id !== activeGroupId;
          return (
            <div key={group.id} className="space-y-1">
              {!isCompact && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-[#7C7465] hover:text-[#1D1C27] cursor-pointer"
                >
                  <span>{group.label}</span>
                  <ChevronDown
                    className={`size-3 transition-transform duration-150 ${
                      isGroupCollapsed ? '-rotate-90' : ''
                    }`}
                  />
                </button>
              )}

              {(!isGroupCollapsed || isCompact) && (
                <ul className="space-y-1">
                  {group.items.map((item) => renderTopLevelItem(item))}
                </ul>
              )}
            </div>
          );
        })}

        {/* 3. DEVELOPER / ADVANCED: Design System Hub */}
        {!isCompact && (
          <div className="pt-2 border-t border-[#DED6C6] space-y-1">
            <span className="px-2 text-[10px] font-extrabold uppercase tracking-wider text-[#7C7465] block">
              DEVELOPER & VISUAL LAB
            </span>
            {DEVELOPER_ADVANCED_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => handleNavigate(link.to, link.label)}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] text-[12px] font-extrabold text-[#1D1C27] hover:bg-[#EFE6D1] cursor-pointer"
              >
                <span className="flex items-center gap-2 truncate">
                  <Sparkles className="size-3.5 text-[#6E4CB0] shrink-0" />
                  <span className="truncate">{link.label}</span>
                </span>
                <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#DDD2ED] text-[#2E1D52]">
                  {link.badge}
                </span>
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* Fixed Bottom Footer: Local Workspace Status + Mode Switch */}
      <div className="p-2.5 border-t border-[#CFC4B0] bg-[#EAE1CE] space-y-1.5 shrink-0">
        {!isCompact ? (
          <div className="flex items-center justify-between px-2 py-1 rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] text-[11.5px]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2 h-2 rounded-full bg-[#2E7D4F] shrink-0" />
              <span className="font-extrabold text-[#1D1C27] truncate">
                Local · {activeProject.code}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarMode('hidden')}
              className="text-[10.5px] font-bold text-[#6E582C] hover:underline cursor-pointer shrink-0"
              title="Ẩn hoàn toàn Sidebar"
            >
              Ẩn khay
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <span
              className="w-2.5 h-2.5 rounded-full bg-[#2E7D4F]"
              title="Local Workspace · KANS 377 Connected"
            />
          </div>
        )}
      </div>
    </aside>
  );
}
