"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Hand, Loader2, Play, Radio, RotateCcw, ShieldAlert, Square } from 'lucide-react';
import { useMiroScenario, type ScenarioTask } from '@/lib/scenario/kans377-scenario';
import { useBeResume, useBeRestart, useBeStop, useBeTask, useBeTasks, useBeWaitStop } from '@/hooks/data/useRuntime';
import { RuntimeService } from '@/lib/services/runtime.service';
import { BeTaskOpsPanel } from '@/features/tasks/BeTaskOpsPanel';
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
    requestHumanTakeover,
    acknowledgeAndReturnToAgent,
  } = useMiroScenario();

  // BE-first: two-phase stop đi qua BE (POST /tasks/{id}/stop → /wait-stop),
  // resume/restart qua BE. Không setState local giả worker dừng — mọi chuyển
  // trạng thái do BE trả về, fail-closed khi BE không có task id tương ứng.
  const beStop = useBeStop();
  const beWaitStop = useBeWaitStop();
  const beResume = useBeResume();
  const [beMsg, setBeMsg] = useState('');
  const [beMsgErr, setBeMsgErr] = useState(false);
  const [phase1Sent, setPhase1Sent] = useState(false);
  const beBusy = beStop.isPending || beWaitStop.isPending || beResume.isPending;

  const sayBe = (m: string, isErr = false) => {
    setBeMsg(m);
    setBeMsgErr(isErr);
  };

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

  const isLiveExecution = !!current && ['running', 'cancel_requested', 'awaiting_approval', 'unknown_reconcile', 'partial'].includes(current.status);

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
          ]}
        />
        <ProjectContextBar />
        <FourDimStateBar />
        <BeReadinessNote page="live" />
        <BeTaskOpsPanel defaultTaskId="" />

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

                {/* Approval nổi bật / UNKNOWN warning gắn đúng task đang quan sát */}
                {current.status === 'awaiting_approval' && (
                  <div role="alert" className="rounded-[14px] bg-[var(--sem-approval-bg)] border-[2px] border-[var(--sem-approval-border)] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13px] font-extrabold text-[var(--sem-approval-fg)]">
                      ⏳ {current.id} đang CHỜ DUYỆT — mở Approval Center để quyết định Write Gate.
                    </span>
                    <TactileButton
                      variant="warm-bronze"
                      size="xs"
                      icon={<ShieldAlert className="size-4" />}
                      onClick={() => navigate('/approvals')}
                    >
                      Mở Approval Center
                    </TactileButton>
                  </div>
                )}
                {current.status === 'unknown_reconcile' && (
                  <div role="alert" className="rounded-[14px] bg-[var(--sem-unknown-bg)] border-[2px] border-[var(--sem-unknown-border)] px-4 py-3 text-[13px] font-extrabold text-[var(--sem-unknown-fg)]">
                    ⚠ {current.id} ở trạng thái UNKNOWN — không replay. Đối soát read-only ở Publishing → lane Đối soát.
                  </div>
                )}

                {/* Observation + progress: gọn khi idle, đầy đủ khi execution chạy */}
                <div className="rounded-[14px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] p-3.5 space-y-1.5">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)]">
                    Quan sát & Tiến độ{!isLiveExecution && ' (idle — gọn)'}
                  </p>
                  <p className="text-[13px] font-bold text-[var(--ds-ink-primary)]">{current.currentStepLabel}</p>
                  <p className="text-[12.5px] font-semibold text-[var(--ds-ink-secondary)]">{current.progressLabel}</p>
                  {isLiveExecution && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      <TactileMetaChip label="Actor" value={current.actorAccount} />
                      <TactileMetaChip label="Resource" value={current.targetResource} />
                      <TactileMetaChip label="Runs" value={`${current.runs.length} runs`} />
                      <TactileMetaChip label="Updated" value={current.updatedAt} />
                    </div>
                  )}
                </div>

                {/* Stop / Takeover BE-first: stop P1 → wait-stop P2 qua BE task id;
                    scenario id chỉ là nhãn trình diễn, BE không có id trùng →
                    fail-closed với message rõ, không flip local. Human Takeover
                    giữ nguyên scenario concept (BE WRITE-disabled → G_BLOCKED). */}
                {isLiveExecution ? (
                <>
                <div className="rounded-[14px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] p-3.5 space-y-2">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)]">
                    Điều khiển thực thi (2-Phase Stop qua BE)
                  </p>
                  <p className="text-[12px] font-medium text-[var(--ds-ink-secondary)]">
                    Scenario id <span className="font-mono font-bold">{current.id}</span> là nhãn trình diễn — BE chỉ dừng task có id thật.
                    Chọn BE task trong panel &ldquo;BE Task Ops&rdquo; phía trên hoặc dùng nút dưới (fail-closed nếu BE 404).
                  </p>
                  {beMsg && (
                    <p className={`text-[12.5px] font-semibold ${beMsgErr ? 'text-[var(--sem-error-fg)]' : 'text-[var(--sem-success-fg)]'}`}>{beMsg}</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {!phase1Sent ? (
                      <TactileButton
                        variant="destructive"
                        size="sm"
                        icon={<Square className="size-4" />}
                        onClick={() => {
                          sayBe('');
                          beStop.mutate(current.id, {
                            onSuccess: () => {
                              setPhase1Sent(true);
                              sayBe(`Phase 1 đã gửi cho ${current.id} (BE CANCEL_REQUESTED — chờ worker ack).`);
                            },
                            onError: (e) => {
                              const f = RuntimeService.errMessage(e);
                              sayBe(
                                f.status === undefined
                                  ? `BE unreachable — không gửi được stop cho ${current.id}. Kiểm tra BE :8770.`
                                  : f.status === 404
                                    ? `BE 404: không có task ${current.id} trên BE — đây là scenario id trình diễn. Chọn BE task thật trong panel BE Task Ops.`
                                    : `Stop P1 thất bại (${f.status}${f.code ? `: ${f.code}` : ''}): ${f.message}`,
                                true,
                              );
                            },
                          });
                        }}
                      >
                        Yêu cầu dừng (Phase 1 · BE)
                      </TactileButton>
                    ) : (
                      <>
                        <TactileButton
                          variant="destructive"
                          size="sm"
                          icon={<Square className="size-4" />}
                          onClick={() => {
                            sayBe('');
                            beWaitStop.mutate(
                              { id: current.id, graceSeconds: 10 },
                              {
                                onSuccess: () => sayBe(`Phase 2 xong cho ${current.id} (worker stopped, lease thu hồi).`),
                                onError: (e) => {
                                  const f = RuntimeService.errMessage(e);
                                  sayBe(`Wait-stop thất bại (${f.status ?? '?'}${f.code ? `: ${f.code}` : ''}): ${f.message}`, true);
                                },
                              },
                            );
                          }}
                        >
                          Xác nhận Worker Stopped (Phase 2 · watchdog 10s)
                        </TactileButton>
                        <TactileButton
                          variant="primary-ink"
                          size="sm"
                          icon={<Play className="size-4" />}
                          onClick={() => {
                            sayBe('');
                            beResume.mutate(current.id, {
                              onSuccess: () => {
                                setPhase1Sent(false);
                                sayBe(`Resume BE thành công cho ${current.id}.`);
                              },
                              onError: (e) => {
                                const f = RuntimeService.errMessage(e);
                                sayBe(`Resume thất bại (${f.status ?? '?'}${f.code ? `: ${f.code}` : ''}): ${f.message}`, true);
                              },
                            });
                          }}
                        >
                          Resume (BE)
                        </TactileButton>
                        {beBusy && <span className="text-[12px] font-semibold text-[var(--ds-ink-secondary)]">Đang gọi BE…</span>}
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
                    variant="tactile-pill"
                    size="sm"
                    icon={<RotateCcw className="size-4" />}
                    onClick={() => navigate(`/tasks/${current.id}`)}
                  >
                    Mở Task Center
                  </TactileButton>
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
                ) : (
                <div className="rounded-[14px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] p-3.5">
                  <p className="text-[12.5px] font-semibold text-[var(--ds-ink-secondary)]">
                    Task đã {current.status} — không có execution đang chạy. Mở Task Center để xem lịch sử runs.
                  </p>
                </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
