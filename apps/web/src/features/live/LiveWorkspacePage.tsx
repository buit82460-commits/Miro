"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Hand, Loader2, Play, Radio, RotateCcw, ShieldAlert, Square } from 'lucide-react';
import { useMiroScenario, type ScenarioTask } from '@/lib/scenario/kans377-scenario';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import { BeReadinessNote } from '@/features/design-system/components/BeReadinessNote';
import {
  TactileButton,
  TactileMetaChip,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';

export function LiveWorkspacePage({ initialTaskId }: { initialTaskId?: string }) {
  const navigate = useNavigate();
  const {
    tasks,
    activeProject,
    ownershipStatus,
    stopPhase,
    requestTwoPhaseStop,
    resetStopPhase,
    requestHumanTakeover,
    acknowledgeAndReturnToAgent,
  } = useMiroScenario();

  const liveTasks = useMemo(
    () =>
      tasks.filter((t) =>
        ['running', 'cancel_requested', 'awaiting_approval', 'unknown_reconcile', 'partial'].includes(t.status),
      ),
    [tasks],
  );

  const [selectedId, setSelectedId] = useState<string>(
    initialTaskId && tasks.some((t) => t.id === initialTaskId)
      ? initialTaskId
      : liveTasks[0]?.id ?? tasks[0]?.id ?? '',
  );
  const [isLoading] = useState(false);
  const [loadError] = useState<string | null>(null);
  const current: ScenarioTask | undefined =
    tasks.find((t) => t.id === selectedId) ?? liveTasks[0] ?? tasks[0];

  const toneOf = (status: ScenarioTask['status']): SemanticBadgeTone => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'running':
        return 'info';
      case 'awaiting_approval':
        return 'approval';
      case 'unknown_reconcile':
        return 'unknown';
      case 'cancel_requested':
      case 'partial':
        return 'warning';
      case 'failed':
        return 'error';
      default:
        return 'neutral';
    }
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader
          topic="automation"
          moduleColor="apricot"
          title="Live Workspace."
          subtitle="Giám sát trực tiếp thực thi · 2-Phase Stop · Human Takeover — Miro khóa lệnh ghi khi con người tiếp quản."
          pills={[
            { id: 'proj', label: `Dự án ${activeProject.code}` },
            { id: 'live', label: `${liveTasks.length} tác vụ live` },
            { id: 'own', label: `Ownership: ${ownershipStatus}` },
            { id: 'stop', label: `Stop: ${stopPhase}` },
          ]}
        />
        <ProjectContextBar />
        <FourDimStateBar />
        <BeReadinessNote page="live" />

        {isLoading && (
          <div className="flex items-center gap-2 rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] px-4 py-3 text-[12.5px] font-bold text-[var(--ds-ink-secondary)]">
            <Loader2 className="size-4 animate-spin" /> Đang tải tác vụ live…
          </div>
        )}
        {loadError && (
          <div className="rounded-[14px] bg-[var(--sem-error-bg)] border border-[var(--sem-error-border)] px-4 py-3 text-[12.5px] font-bold text-[var(--sem-error-fg)]">
            Lỗi tải Live Workspace: {loadError}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4">
          <div className="rounded-[18px] bg-[var(--ds-surface-cream)] border-[1.5px] border-[var(--ds-border-standard)] p-3 space-y-2">
            <p className="px-1 text-[11px] font-extrabold uppercase tracking-wider text-[var(--ds-ink-muted)] flex items-center gap-1.5">
              <Radio className="size-3.5 text-[var(--sem-success-fg)]" /> Tác vụ live
            </p>
            {liveTasks.length === 0 && (
              <p className="px-2 py-3 text-[12.5px] font-semibold text-[var(--ds-ink-secondary)]">
                Không có tác vụ live. Mọi tác vụ đã hoàn tất hoặc chờ duyệt.
              </p>
            )}
            {liveTasks.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full text-left px-3 py-2.5 rounded-[12px] border-[1.5px] transition-colors cursor-pointer ${
                  current?.id === t.id
                    ? 'bg-[var(--ds-surface-clean)] border-[var(--ds-bronze-base)] shadow-[0_2.5px_0_var(--ds-bronze-base)]'
                    : 'bg-transparent border-transparent hover:bg-[var(--ds-surface-cream)]'
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-extrabold text-[var(--ds-ink-primary)] truncate">{t.title}</span>
                  <TactileSemanticBadge tone={toneOf(t.status)}>{t.status}</TactileSemanticBadge>
                </span>
                <span className="block mt-1 font-mono text-[11px] text-[var(--ds-ink-muted)]">{t.id}</span>
              </button>
            ))}
          </div>

          <div className="rounded-[18px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-5 space-y-4">
            {!current ? (
              <p className="text-[13px] font-semibold text-[var(--ds-ink-secondary)]">Chưa có tác vụ nào trong scenario.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[19px] font-extrabold text-[var(--ds-ink-primary)]" style={{ fontFamily: 'var(--ds-font-display)' }}>
                      {current.title}
                    </h2>
                    <p className="mt-1 text-[12.5px] font-medium text-[var(--ds-ink-secondary)]">{current.goal}</p>
                  </div>
                  <TactileSemanticBadge tone={toneOf(current.status)}>{current.status}</TactileSemanticBadge>
                </div>

                <div className="flex flex-wrap gap-2">
                  <TactileMetaChip label="Actor" value={current.actorAccount} />
                  <TactileMetaChip label="Resource" value={current.targetResource} />
                  <TactileMetaChip label="Runs" value={`${current.runs.length} runs`} />
                </div>

                <div className="rounded-[14px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] p-3.5 space-y-2">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)]">
                    Điều khiển thực thi (2-Phase Stop)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {stopPhase === 'running' ? (
                      <TactileButton
                        variant="destructive"
                        size="sm"
                        icon={<Square className="size-4" />}
                        onClick={() => requestTwoPhaseStop(current.id)}
                      >
                        Yêu cầu dừng (Phase 1)
                      </TactileButton>
                    ) : (
                      <>
                        <TactileButton
                          variant="primary-ink"
                          size="sm"
                          icon={<Play className="size-4" />}
                          onClick={resetStopPhase}
                        >
                          Resume an toàn (Worker đã dừng)
                        </TactileButton>
                        <TactileMetaChip label="Trạng thái" value={`Trạng thái dừng: ${stopPhase}`} />
                      </>
                    )}
                    <TactileButton
                      variant="tactile-pill"
                      size="sm"
                      icon={<RotateCcw className="size-4" />}
                      onClick={() => navigate(`/tasks/${current.id}`)}
                    >
                      Mở Task Center
                    </TactileButton>
                  </div>
                </div>

                <div className="rounded-[14px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] p-3.5 space-y-2">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)] flex items-center gap-1.5">
                    <Hand className="size-3.5" /> Human Takeover
                  </p>
                  {ownershipStatus === 'agent_owns_execution' ? (
                    <TactileButton variant="warm-bronze" size="sm" onClick={requestHumanTakeover}>
                      Tiếp quản tay (Request Takeover)
                    </TactileButton>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <TactileMetaChip label="Ownership" value={`AI đã khóa lệnh ghi · ${ownershipStatus}`} />
                      <TactileButton variant="primary-ink" size="sm" onClick={acknowledgeAndReturnToAgent}>
                        Trả quyền cho Agent
                      </TactileButton>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <TactileButton
                    variant="ghost"
                    size="sm"
                    icon={<ShieldAlert className="size-4" />}
                    onClick={() => navigate('/approvals')}
                  >
                    Mở Approval Center
                  </TactileButton>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
