"use client";

import React from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Bell, CheckCheck, X } from 'lucide-react';
import { useMiroStore } from '../../stores/useMiroStore';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import { TactileButton } from '@/features/design-system/components/TactileCommonComponents';

export function NotificationCenterDrawer() {
  const navigate = useNavigate();
  const notifications = useMiroStore((s) => s.notifications);
  const markAllRead = useMiroStore((s) => s.markAllNotificationsRead);
  const markRead = useMiroStore((s) => s.markNotificationRead);
  const { notificationCenterOpen, setNotificationCenterOpen } = useMiroScenario();

  if (!notificationCenterOpen) return null;

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1D1C27]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Trung tâm Thông báo"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setNotificationCenterOpen(false);
      }}
    >
      <div className="w-full sm:w-[420px] h-full bg-[#F3EDE0] border-l-[1.5px] border-[#C9BBA0] shadow-2xl flex flex-col">
        <div className="px-5 py-4 border-b border-[#DED6C6] bg-[#FAF5EC] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 className="text-[19px] font-extrabold text-[#1D1C27]" style={{ fontFamily: 'var(--ds-font-display)' }}>
              Thông báo.
            </h2>
            <p className="text-[12px] text-[#4E4A40] font-medium">
              {unread > 0 ? `${unread} chưa đọc` : 'Đã đọc hết'} · Approval, Reconcile, System
            </p>
          </div>
          <button
            type="button"
            onClick={() => setNotificationCenterOpen(false)}
            className="w-8 h-8 rounded-xl bg-[#E5DEC9] hover:bg-[#D8CEB4] text-[#1D1C27] flex items-center justify-center cursor-pointer"
            aria-label="Đóng thông báo"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="px-5 py-3 border-b border-[#DED6C6] flex items-center justify-between shrink-0">
          <span className="flex items-center gap-1.5 text-[12px] font-extrabold text-[#6E582C]">
            <Bell className="size-3.5" /> {notifications.length} thông báo
          </span>
          <TactileButton variant="ghost" size="xs" icon={<CheckCheck className="size-3.5" />} onClick={markAllRead}>
            Đánh dấu đã đọc
          </TactileButton>
        </div>
        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {notifications.length === 0 && (
            <p className="text-[13px] font-semibold text-[#4E4A40] px-1 py-3">
              Chưa có thông báo nào. Phê duyệt, đối soát UNKNOWN và cảnh báo hệ thống sẽ hiện ở đây.
            </p>
          )}
          {notifications.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => {
                markRead(n.id);
                setNotificationCenterOpen(false);
                if (n.relatedRoute) navigate(n.relatedRoute);
              }}
              className={`w-full text-left rounded-[14px] border-[1.5px] px-3.5 py-3 cursor-pointer transition-colors ${
                n.read ? 'bg-[#FAF5EC] border-[#DED6C6]' : 'bg-[#FEFDFA] border-[#8B713E] shadow-[0_2px_0_#8B713E]'
              }`}
            >
              <span className="flex items-center justify-between gap-2">
                <span className={`text-[12px] font-extrabold uppercase tracking-wide ${n.level === 'error' ? 'text-[#8A1C1C]' : n.level === 'warning' ? 'text-[#6B4D12]' : n.level === 'success' ? 'text-[#1E5B38]' : 'text-[#6E582C]'}`}>
                  {n.level}
                </span>
                <span className="font-mono text-[10.5px] text-[#7C7465]">{n.timestamp}</span>
              </span>
              <span className="block mt-1 text-[13px] font-semibold text-[#1D1C27] leading-snug">{n.message}</span>
              {n.relatedLabel && (
                <span className="block mt-1 text-[11.5px] font-bold text-[#6E582C]">→ {n.relatedLabel}</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
