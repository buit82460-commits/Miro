"use client";

import React, { useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  Activity,
  AlertOctagon,
  ExternalLink,
  Play,
  Radio,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useMiroStore } from '../../stores/useMiroStore';
import { useMiroScenario, type ScenarioTask } from '@/lib/scenario/kans377-scenario';
import {
  TactileButton,
  TactileMetaChip,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';

export function TaskMonitorDrawer() {
  const navigate = useNavigate();
  const open = useMiroStore((s) => s.taskMonitorOpen);
  const setOpen = useMiroStore((s) => s.setTaskMonitorOpen);

  const {
    tasks,
    setSelectedTaskId,
    stopPhase,
    requestTwoPhaseStop,
    resetStopPhase,
    reconcilePublicationViaEye,
  } = useMiroScenario();

  const [filter, setFilter] = useState<'all' | 'active' | 'attention' | 'completed'>('all');

  if (!open) return null;

  const filteredTasks = tasks.filter((t) => {
    if (filter === 'active') return t.status === 'running' || t.status === 'cancel_requested';
    if (filter === 'attention')
      return (
        t.status === 'awaiting_approval' ||
        t.status === 'unknown_reconcile' ||
        t.status === 'partial'
      );
    if (filter === 'completed') return t.status === 'completed';
    return true;
  });

  const statusToneMap: Record<ScenarioTask['status'], SemanticBadgeTone> = {
    running: 'info',
    awaiting_approval: 'approval',
    completed: 'success',
    cancel_requested: 'warning',
    unknown_reconcile: 'unknown',
    partial: 'warning',
    failed: 'error',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1D1C27]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Giám sát Tác vụ KANS 377"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full sm:w-[460px] h-full bg-[#F3EDE0] border-l-[1.5px] border-[#C9BBA0] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#DED6C6] bg-[#FAF5EC] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              className="text-[19px] font-extrabold text-[#1D1C27]"
              style={{ fontFamily: 'var(--ds-font-display)' }}
            >
              Giám sát Tác vụ & Lease.
            </h2>
            <p className="text-[12px] text-[#4E4A40] font-medium">
              4 cấp: Task → Run → Attempt → Step · Kịch bản KANS 377
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-8 h-8 rounded-xl bg-[#E5DEC9] hover:bg-[#D8CEB4] text-[#1D1C27] flex items-center justify-center cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Filter Pills */}
        <div className="px-5 py-2.5 bg-[#EAE1CE] border-b border-[#CFC4B0] flex items-center gap-1.5 shrink-0">
          {(
            [
              { id: 'all', label: `Tất cả (${tasks.length})` },
              { id: 'active', label: 'Đang chạy' },
              { id: 'attention', label: 'Cần duyệt / UNKNOWN' },
              { id: 'completed', label: 'Hoàn tất' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3 py-1 rounded-full text-[11.5px] font-extrabold cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-[#1D1C27] text-[#FEFDFA]'
                  : 'bg-[#FEFDFA]/80 text-[#4E4A40] hover:bg-[#FEFDFA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Task Cards Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {filteredTasks.map((task) => (
            <div
              key={task.id}
              className="ds-tactile-card p-3.5 space-y-2.5 bg-[#FEFDFA]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] font-bold text-[#6E582C]">
                    {task.id} · {task.actorAccount}
                  </span>
                  <h4 className="text-[14px] font-extrabold text-[#1D1C27] leading-snug">
                    {task.title}
                  </h4>
                </div>
                <TactileSemanticBadge tone={statusToneMap[task.status]}>
                  {task.status}
                </TactileSemanticBadge>
              </div>

              <p className="text-[12px] text-[#4E4A40]">{task.currentStepLabel}</p>

              {/* Progress Bar */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#7C7465]">
                  <span>{task.progressLabel}</span>
                  <span className="font-mono">{task.progress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-[#E8DFCE] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#8B713E] transition-all"
                    style={{ width: `${task.progress}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <TactileMetaChip label="Resource" value={task.targetResource} />
                <div className="flex items-center gap-1.5">
                  {task.status === 'unknown_reconcile' && (
                    <TactileButton
                      variant="warm-bronze"
                      size="xs"
                      onClick={() => void reconcilePublicationViaEye('pub-kans-threads-01')}
                    >
                      Đối soát REA-MẮT
                    </TactileButton>
                  )}
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    onClick={() => {
                      setSelectedTaskId(task.id);
                      setOpen(false);
                      navigate('/live');
                    }}
                  >
                    Mở Live
                  </TactileButton>
                  <TactileButton
                    variant="ghost"
                    size="xs"
                    onClick={() => {
                      setSelectedTaskId(task.id);
                      setOpen(false);
                      navigate('/tasks');
                    }}
                  >
                    Chi tiết
                  </TactileButton>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer with 2-Phase Stop */}
        <div className="px-5 py-3.5 border-t border-[#DED6C6] bg-[#ECE4D3] flex items-center justify-between gap-2 shrink-0">
          <TactileButton
            variant="tactile-pill"
            size="sm"
            icon={<ExternalLink className="size-3.5" />}
            onClick={() => {
              setOpen(false);
              navigate('/tasks');
            }}
          >
            Mở Task Center
          </TactileButton>

          {stopPhase === 'running' ? (
            <TactileButton
              variant="destructive"
              size="sm"
              icon={<AlertOctagon className="size-3.5" />}
              onClick={() => requestTwoPhaseStop('task-kans-crawl-01')}
            >
              Request Stop (2-Pha)
            </TactileButton>
          ) : (
            <TactileButton
              variant="primary-ink"
              size="sm"
              onClick={resetStopPhase}
            >
              Khôi phục Worker Lease
            </TactileButton>
          )}
        </div>
      </div>
    </div>
  );
}
