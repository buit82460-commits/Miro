"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Hand, Play, Radio, RotateCcw, ShieldAlert, Square } from 'lucide-react';
import { useMiroScenario, type ScenarioTask } from '@/lib/scenario/kans377-scenario';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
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

        <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-4">
          <div className="rounded-[18px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-3 space-y-2">
            <p className="px-1 text-[11px] font-extrabold uppercase tracking-wider text-[#7C7465] flex items-center gap-1.5">
              <Radio className="size-3.5 text-[#2E7D4F]" /> Tác vụ live
            </p>
            {liveTasks.length === 0 && (
              <p className="px-2 py-3 text-[12.5px] font-semibold text-[#4E4A40]">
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
                    ? 'bg-[#FEFDFA] border-[#8B713E] shadow-[0_2.5px_0_#8B713E]'
                    : 'bg-transparent border-transparent hover:bg-[#EFE6D1]'
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-extrabold text-[#1D1C27] truncate">{t.title}</span>
                  <TactileSemanticBadge tone={toneOf(t.status)}>{t.status}</TactileSemanticBadge>
                </span>
                <span className="block mt-1 font-mono text-[11px] text-[#7C7465]">{t.id}</span>
              </button>
            ))}
          </div>

          <div className="rounded-[18px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] shadow-[0_3px_0_#CFC4B0] p-5 space-y-4">
            {!current ? (
              <p className="text-[13px] font-semibold text-[#4E4A40]">Chưa có tác vụ nào trong scenario.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[19px] font-extrabold text-[#1D1C27]" style={{ fontFamily: 'var(--ds-font-display)' }}>
                      {current.title}
                    </h2>
                    <p className="mt-1 text-[12.5px] font-medium text-[#4E4A40]">{current.goal}</p>
                  </div>
                  <TactileSemanticBadge tone={toneOf(current.status)}>{current.status}</TactileSemanticBadge>
                </div>

                <div className="flex flex-wrap gap-2">
                  <TactileMetaChip label="Actor" value={current.actorAccount} />
                  <TactileMetaChip label="Resource" value={current.targetResource} />
                  <TactileMetaChip label="Runs" value={`${current.runs.length} runs`} />
                </div>

                <div className="rounded-[14px] bg-[#F2EDE1] border border-[#DED6C6] p-3.5 space-y-2">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#6E582C]">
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

                <div className="rounded-[14px] bg-[#F2EDE1] border border-[#DED6C6] p-3.5 space-y-2">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[#6E582C] flex items-center gap-1.5">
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
