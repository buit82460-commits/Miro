"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { useBeTasks, useBeStop, useBeWaitStop, useBeResume, useBeRestart, useCreateBeTask } from '@/hooks/data/useRuntime';
import { RuntimeService } from '@/lib/services/runtime.service';
import { useIdemKey } from '@/lib/api/idempotency';
import { BeTaskOpsPanel } from '@/features/tasks/BeTaskOpsPanel';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  FileCode2,
  GitBranch,
  Layers,
  ListChecks,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
} from 'lucide-react';
import {
  useMiroScenario,
  type ExecutionStrategyId,
  type ScenarioTask,
} from '@/lib/scenario/kans377-scenario';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';

type TaskStatusFilter =
  | 'all'
  | 'running'
  | 'awaiting_approval'
  | 'needs_attention'
  | 'cancel_requested'
  | 'completed';

export function TasksPage({ initialTaskId }: { initialTaskId?: string }) {
  const navigate = useNavigate();
  const submitKey = useIdemKey("fe-tasks");
  const {
    projects,
    tasks,
    selectedTask,
    selectedTaskId,
    setSelectedTaskId,
    reconcilePublicationViaEye,
    setEvidenceInspectorOpen,
  } = useMiroScenario();

  // BE-first task ops: list/submit/stop 2-phase/resume/restart qua BE.
  // Không flip local giả worker dừng — mọi chuyển trạng thái do BE trả về.
  const beList = useBeTasks(20, 5000);
  const beStop = useBeStop();
  const beWaitStop = useBeWaitStop();
  const beResume = useBeResume();
  const beRestart = useBeRestart();
  const beCreate = useCreateBeTask();
  const [beMsg, setBeMsg] = useState('');
  const [beMsgErr, setBeMsgErr] = useState(false);
  const [bePhase1Sent, setBePhase1Sent] = useState(false);
  const sayBe = (m: string, isErr = false) => {
    setBeMsg(m);
    setBeMsgErr(isErr);
  };
  const beFail = (e: unknown, what: string) => {
    const f = RuntimeService.errMessage(e);
    sayBe(
      f.status === undefined
        ? `${what}: BE unreachable — kiểm tra BE :8770 / NEXT_PUBLIC_API_BASE.`
        : f.status === 404
          ? `${what}: BE 404 — id scenario trình diễn, không có task tương ứng trên BE. Dùng panel BE Task Ops với BE task id thật.`
          : `${what} thất bại (${f.status}${f.code ? `: ${f.code}` : ''}): ${f.message}`,
      true,
    );
  };

  const [statusFilter, setStatusFilter] = useState<TaskStatusFilter>('all');
  const [projectFilter, setProjectFilter] = useState<string>('all');
  const [capabilityFilter, setCapabilityFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedRunIndex, setSelectedRunIndex] = useState<number>(0);
  const [selectedAttemptIndex, setSelectedAttemptIndex] = useState<number>(0);
  const [lifecycleBanner, setLifecycleBanner] = useState<string>('');
  const [quickTaskPrompt, setQuickTaskPrompt] = useState<string>('');

  useEffect(() => {
    if (initialTaskId && tasks.some((t) => t.id === initialTaskId)) {
      setSelectedTaskId(initialTaskId);
    }
  }, [initialTaskId, tasks, setSelectedTaskId]);

  // Batch 00.1 — Data Honesty: sentinel rỗng khi không có task thật.
  // Detail panel hiển thị "Chưa có task" trung thực, nút điều hướng bị khóa.
  const currentTask: ScenarioTask =
    (initialTaskId ? tasks.find((t) => t.id === initialTaskId) : undefined) ??
    selectedTask ?? tasks[0] ?? ({ id: '', title: 'Chưa có task', status: 'completed', goal: '', targetResource: '', actorAccount: '', progressLabel: '', projectId: '', runs: [] } as unknown as ScenarioTask);
  const hasTask = tasks.length > 0;

  // Reset run/attempt indices when switching task
  useEffect(() => {
    setSelectedRunIndex(0);
    setSelectedAttemptIndex(0);
  }, [currentTask?.id]);

  // Summary Counters
  const counters = useMemo(() => {
    const running = tasks.filter((t) => t.status === 'running').length;
    const awaitingApproval = tasks.filter((t) => t.status === 'awaiting_approval').length;
    const needsAttention = tasks.filter(
      (t) =>
        t.status === 'unknown_reconcile' ||
        t.status === 'partial' ||
        t.status === 'failed'
    ).length;
    const cancelRequested = tasks.filter((t) => t.status === 'cancel_requested').length;
    const completed = tasks.filter((t) => t.status === 'completed').length;
    return {
      running,
      awaitingApproval,
      needsAttention,
      cancelRequested,
      completed,
    };
  }, [tasks]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((tk) => {
      if (statusFilter === 'running' && tk.status !== 'running') return false;
      if (statusFilter === 'awaiting_approval' && tk.status !== 'awaiting_approval')
        return false;
      if (
        statusFilter === 'needs_attention' &&
        tk.status !== 'unknown_reconcile' &&
        tk.status !== 'partial' &&
        tk.status !== 'failed'
      )
        return false;
      if (statusFilter === 'cancel_requested' && tk.status !== 'cancel_requested')
        return false;
      if (statusFilter === 'completed' && tk.status !== 'completed') return false;

      if (projectFilter !== 'all' && tk.projectId !== projectFilter) return false;

      if (capabilityFilter !== 'all') {
        const resLower = tk.targetResource.toLowerCase();
        if (capabilityFilter === 'browser_eye' && !resLower.includes('browser') && !resLower.includes('profile'))
          return false;
        if (capabilityFilter === 'media_intel' && !resLower.includes('media') && !resLower.includes('studio'))
          return false;
        if (capabilityFilter === 'publishing' && !resLower.includes('threads') && !resLower.includes('tiktok'))
          return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const match =
          tk.id.toLowerCase().includes(q) ||
          tk.title.toLowerCase().includes(q) ||
          tk.goal.toLowerCase().includes(q) ||
          tk.actorAccount.toLowerCase().includes(q) ||
          tk.targetResource.toLowerCase().includes(q);
        if (!match) return false;
      }

      return true;
    });
  }, [tasks, statusFilter, projectFilter, capabilityFilter, searchQuery]);

  const activeRun = currentTask.runs[selectedRunIndex] ?? currentTask.runs[0];
  const activeAttempt =
    activeRun?.attempts[selectedAttemptIndex] ?? activeRun?.attempts[0];

  const getTaskTone = (status: ScenarioTask['status'] | undefined): SemanticBadgeTone => {
    switch (status) {
      case 'completed':
        return 'success';
      case 'running':
        return 'info';
      case 'awaiting_approval':
        return 'approval';
      case 'unknown_reconcile':
        return 'unknown';
      case 'partial':
      case 'cancel_requested':
        return 'warning';
      case 'failed':
        return 'error';
      default:
        return 'neutral';
    }
  };

  const handleResumeCheckpoint = () => {
    if (!hasTask || !currentTask.id) {
      sayBe('Chưa có task (demo tắt hoặc BE trống) — không gửi Resume. Bật Demo (?demo=1) hoặc chọn BE task id thật.', true);
      return;
    }
    sayBe('');
    beResume.mutate(currentTask.id, {
      onSuccess: () => sayBe(`Resume BE thành công cho ${currentTask.id} (BE quyết định lease/checkpoint).`),
      onError: (e) => beFail(e, 'Resume'),
    });
  };

  const handleRestartNewRun = () => {
    if (!hasTask || !currentTask.id) {
      sayBe('Chưa có task (demo tắt hoặc BE trống) — không gửi Restart. Bật Demo (?demo=1) hoặc chọn BE task id thật.', true);
      return;
    }
    sayBe('');
    beRestart.mutate(currentTask.id, {
      onSuccess: () => sayBe(`Restart BE thành công cho ${currentTask.id} (BE tạo run/epoch mới).`),
      onError: (e) => beFail(e, 'Restart'),
    });
  };

  const handleReconcileReadOnly = () => {
    void reconcilePublicationViaEye('pub-kans-threads-01');
    setLifecycleBanner(
      `[RECONCILE VIA REA-MẮT · READ-ONLY] Đã gửi yêu cầu đối soát BE /api/threads/reconcile cho pub-kans-threads-01 (tag #377901). Không có receipt tươi → giữ UNKNOWN, KHÔNG flip Verified, KHÔNG Replay. Xem lane Đối soát để biết kết quả.`
    );
  };

  return (
    <div className="p-4 sm:p-6 max-w-[1440px] mx-auto space-y-5">
      {/* 1. 4-Dim State Bar */}
      <FourDimStateBar
        screenTitle="Task Center & 4-Layer Execution Ledger"
        maturity="Verified"
        track="Track A"
      />

      {/* 2. Project Context & 11-Step Journey */}
      <ProjectContextBar showJourneyStepper />

      {/* 3. Page Header */}
      <TactilePageHeader
        topic="automation"
        moduleColor="apricot"
        title="Trung tâm Tác vụ & Điều phối Thực thi (Task Center)"
        subtitle="Phân cấp 4 tầng thực thể rõ ràng: Task (Mục tiêu) → Execution Run (Chiến lược) → Attempt (Epoch & Lease) → Execution Step (Adapter & Bằng chứng REA-MẮT)."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <TactileButton
              variant="tactile-pill"
              size="sm"
              icon={<ShieldAlert className="size-4" />}
              onClick={() => navigate('/approvals')}
            >
              Cổng Phê duyệt ({counters.awaitingApproval})
            </TactileButton>
            <TactileButton
              variant="primary-ink"
              size="sm"
              icon={<Activity className="size-4" />}
              disabled={!hasTask || !currentTask.id}
              onClick={() => hasTask && currentTask.id && navigate(`/live/${currentTask.id}`)}
            >
              {hasTask && currentTask.id ? `Giám sát Live (${currentTask.id})` : 'Giám sát Live (chưa có task)'}
            </TactileButton>
          </div>
        }
      />

      {/* 4. SUMMARY COUNTERS (5 Interactive Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          {
            id: 'running' as const,
            label: 'Đang chạy (Running)',
            count: counters.running,
            tone: 'info' as SemanticBadgeTone,
            sub: 'Active Worker Lease',
          },
          {
            id: 'awaiting_approval' as const,
            label: 'Chờ duyệt (Awaiting Approval)',
            count: counters.awaitingApproval,
            tone: 'approval' as SemanticBadgeTone,
            sub: 'Write Gate Locked',
          },
          {
            id: 'needs_attention' as const,
            label: 'Cần chú ý / UNKNOWN',
            count: counters.needsAttention,
            tone: 'unknown' as SemanticBadgeTone,
            sub: 'Reconcile / Partial',
          },
          {
            id: 'cancel_requested' as const,
            label: 'Đang dừng (Cancel Requested)',
            count: counters.cancelRequested,
            tone: 'warning' as SemanticBadgeTone,
            sub: '2-Phase Stop Drain',
          },
          {
            id: 'completed' as const,
            label: 'Hoàn tất (Completed)',
            count: counters.completed,
            tone: 'success' as SemanticBadgeTone,
            sub: 'REA-MẮT Verified',
          },
        ].map((card) => {
          const isSelected = statusFilter === card.id;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === card.id ? 'all' : card.id))
              }
              className={`ds-tactile-card p-3.5 text-left cursor-pointer transition-all space-y-1.5 ${
                isSelected
                  ? 'border-[2px] border-[#6E582C] bg-[#EFE5D0] shadow-[0_3px_0_#6E582C]'
                  : 'hover:bg-[#FAF5EC]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-extrabold text-[#4E4A40]">
                  {card.label}
                </span>
                <TactileSemanticBadge tone={card.tone}>
                  {card.count}
                </TactileSemanticBadge>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[22px] font-extrabold text-[#1D1C27] font-mono">
                  {card.count}
                </span>
                <span className="text-[11px] font-mono text-[#7C7465]">{card.sub}</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 5. INLINE FILTER BAR WITH DATA-HAS-VALUE & CLEARABLE SEARCH + QUICK CREATE */}
      <div className="ds-tactile-card p-3.5 bg-[#FEFDFA] space-y-3">
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
          {/* Search Input with data-has-value and quick clear */}
          <div className="flex-1 max-w-xl">
            <TactileInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              clearable
              onClear={() => setSearchQuery('')}
              icon={<Search className="size-4" />}
              placeholder="Tìm task theo ID (task-kans-pub-02), tiêu đề, tài khoản (@kemkhongta)..."
            />
          </div>

          {/* Filter Pills: Project & Capability */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Project Filter */}
            <div className="flex items-center gap-1 bg-[#FAF5EC] px-2.5 py-1 rounded-full border border-[#CFC4B0]">
              <span className="text-[11.5px] font-extrabold text-[#6E582C]">Dự án:</span>
              {[
                { id: 'all', label: 'Tất cả' },
                ...projects.map((p) => ({ id: p.id, label: p.code })),
              ].map((pf) => (
                <button
                  key={pf.id}
                  type="button"
                  onClick={() => setProjectFilter(pf.id)}
                  className={`px-2 py-0.5 rounded-full text-[11.5px] font-bold cursor-pointer ${
                    projectFilter === pf.id
                      ? 'bg-[#1D1C27] text-[#FEFDFA]'
                      : 'text-[#4E4A40] hover:bg-[#EFE6D1]'
                  }`}
                >
                  {pf.label}
                </button>
              ))}
            </div>

            {/* Capability Filter */}
            <div className="flex items-center gap-1 bg-[#FAF5EC] px-2.5 py-1 rounded-full border border-[#CFC4B0]">
              <span className="text-[11.5px] font-extrabold text-[#6E582C]">Năng lực:</span>
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'browser_eye', label: 'Browser Eye' },
                { id: 'media_intel', label: 'Media & Studio' },
                { id: 'publishing', label: 'Publishing' },
              ].map((cf) => (
                <button
                  key={cf.id}
                  type="button"
                  onClick={() => setCapabilityFilter(cf.id)}
                  className={`px-2 py-0.5 rounded-full text-[11.5px] font-bold cursor-pointer ${
                    capabilityFilter === cf.id
                      ? 'bg-[#1D1C27] text-[#FEFDFA]'
                      : 'text-[#4E4A40] hover:bg-[#EFE6D1]'
                  }`}
                >
                  {cf.label}
                </button>
              ))}
            </div>

            {(statusFilter !== 'all' ||
              projectFilter !== 'all' ||
              capabilityFilter !== 'all' ||
              searchQuery.trim() !== '') && (
              <TactileButton
                variant="ghost"
                size="xs"
                onClick={() => {
                  setStatusFilter('all');
                  setProjectFilter('all');
                  setCapabilityFilter('all');
                  setSearchQuery('');
                }}
              >
                Xóa bộ lọc
              </TactileButton>
            )}
          </div>
        </div>

        {/* Quick Task Dispatcher Row */}
        <div className="pt-2.5 border-t border-[#DED6C6] flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <div className="flex-1">
            <TactileInput
              value={quickTaskPrompt}
              onChange={(e) => setQuickTaskPrompt(e.target.value)}
              clearable
              onClear={() => setQuickTaskPrompt('')}
              icon={<Sparkles className="size-4" />}
              placeholder="Giao nhanh tác vụ mới vào Chiến dịch KANS 377 (VD: Quét 5 video đối thủ KANS 377 và đối soát nhãn thành phần)..."
            />
          </div>
          <TactileButton
            variant="warm-bronze"
            size="md"
            icon={<Plus className="size-4" />}
            onClick={() => {
              if (!quickTaskPrompt.trim()) return;
              sayBe('');
              beCreate.mutate(
                {
                  // Idempotent key: giữ tới khi submit thành công (xoay sau success)
                  // để double-click / retry mạng không tạo task trùng.
                  request_id: submitKey.current(),
                  message: quickTaskPrompt.trim(),
                  videos: [{ title: quickTaskPrompt.trim().slice(0, 100), source: 'fe-quick-dispatch' }],
                },
                {
                  onSuccess: (r) => {
                    submitKey.rotate();
                    setQuickTaskPrompt('');
                    setLifecycleBanner(`Đã submit BE task ${r.id} (status ${r.status}). Theo dõi ở panel BE Task Ops / /tasks-live.`);
                  },
                  onError: (e) => {
                    const f = RuntimeService.errMessage(e);
                    setLifecycleBanner(`Submit BE thất bại (${f.status ?? '?'}${f.code ? `: ${f.code}` : ''}): ${f.message}`);
                  },
                },
              );
            }}
          >
            Tạo Tác vụ (BE submit)
          </TactileButton>
        </div>
      </div>

      {lifecycleBanner && (
        <div className="rounded-[14px] bg-[#EEF7F1] border-[1.5px] border-[#8EC9A3] px-4 py-2.5 flex items-center justify-between gap-3 text-[12.5px] text-[#185C37] font-bold">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>{lifecycleBanner}</span>
          </div>
          <TactileButton variant="ghost" size="xs" onClick={() => setLifecycleBanner('')}>
            Đóng
          </TactileButton>
        </div>
      )}

      {/* ====================================================================
         6. MAIN 2-COLUMN SPLIT: 2-ROW TACTILE TASK LIST (LEFT) + 4-LAYER DETAIL (RIGHT)
         ==================================================================== */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT 5 COLUMNS: 2-Row Tactile Task List */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-[13px] font-extrabold text-[#1D1C27]">
              Danh sách Tác vụ ({filteredTasks.length}/{tasks.length})
            </span>
            <span className="text-[11.5px] text-[#7C7465]">Chuẩn danh sách hàng kép (2-Row)</span>
          </div>

          <div className="space-y-2.5">
            {/* BE tasks thật — layer 0, trước danh sách demo */}
            {beList.isLoading ? (
              <p className="text-[12px] text-[#7C7465] px-1">Đang tải BE tasks…</p>
            ) : beList.isError ? (
              <div className="rounded-[16px] p-3.5 border-[1.5px] border-dashed border-[#C9A227] bg-[#FDF6E3] text-[12px] text-[#6E582C]">
                BE unreachable — hiển thị danh sách demo bên dưới. Kiểm tra BE :8770.
                <button type="button" className="underline font-bold ml-1" onClick={() => beList.refetch()}>Thử lại</button>
              </div>
            ) : (beList.data ?? []).length > 0 ? (
              (beList.data ?? []).map((bt) => (
                <div
                  key={bt.id}
                  className="rounded-[16px] p-3.5 border-[1.5px] border-[#6E582C] bg-[#FEFDFA] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#185C37] text-[#FEFDFA] font-mono text-[10.5px] font-extrabold">
                      {String(bt.id)}
                    </span>
                    <TactileSemanticBadge tone={String(bt.status) === 'needs_attention' ? 'warning' : String(bt.status) === 'completed' ? 'success' : 'info'}>
                      {String(bt.status)}
                    </TactileSemanticBadge>
                  </div>
                  <p className="text-[12px] text-[#4E4A40] line-clamp-1">
                    {typeof bt.request === 'object' && bt.request !== null ? String((bt.request as { message?: string }).message ?? bt.request_id ?? '') : String(bt.request_id ?? '')}
                    {bt.error && typeof bt.error === 'object' ? ` · ${(bt.error as { code?: string }).code ?? ''}` : ''}
                  </p>
                  <button
                    type="button"
                    className="text-[12px] font-bold text-[#185C37] underline"
                    onClick={() => navigate(`/tasks-live/${encodeURIComponent(String(bt.id))}`)}
                  >
                    Xem detail + events thật →
                  </button>
                </div>
              ))
            ) : (
              <p className="text-[12px] text-[#7C7465] px-1">BE chưa có task nào — tạo task mới ở trên. Danh sách demo bên dưới.</p>
            )}
            {filteredTasks.map((tk) => {
              const isSelected = tk.id === currentTask.id;
              return (
                <div
                  key={tk.id}
                  onClick={() => {
                    setSelectedTaskId(tk.id);
                  }}
                  className={`rounded-[16px] p-3.5 border-[1.5px] transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_3px_0_#6E582C]'
                      : 'bg-[#FEFDFA] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                  }`}
                >
                  {/* ROW 1: Classification Tag + Bold Abstract Title + Semantic Status Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-[#1D1C27] text-[#FEFDFA] font-mono text-[10.5px] font-extrabold">
                          {tk.id}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-[#EDE3CE] text-[#6E582C] text-[10.5px] font-extrabold uppercase">
                          {tk.priority}
                        </span>
                      </div>
                      <h4 className="text-[14.5px] font-extrabold text-[#1D1C27] leading-snug">
                        {tk.title}
                      </h4>
                    </div>
                    <TactileSemanticBadge tone={getTaskTone(tk.status)}>
                      {tk.status}
                    </TactileSemanticBadge>
                  </div>

                  {/* Progress Step Line */}
                  <p className="text-[12px] text-[#4E4A40] line-clamp-1">
                    {tk.currentStepLabel}
                  </p>

                  {/* ROW 2: Timestamp + Metadata Chips + Quick Action Buttons */}
                  <div className="pt-2 border-t border-[#DED6C6] flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[#7C7465] font-mono">{tk.updatedAt}</span>
                      <TactileMetaChip label="Actor" value={tk.actorAccount} />
                      <TactileMetaChip label="Runs" value={String(tk.runs.length)} />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTaskId(tk.id);
                          navigate(`/tasks/${tk.id}`);
                        }}
                      >
                        Chi tiết
                      </TactileButton>
                      <TactileButton
                        variant="warm-bronze"
                        size="xs"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTaskId(tk.id);
                          navigate(`/live/${tk.id}`);
                        }}
                      >
                        Live
                      </TactileButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT 7 COLUMNS: 4-Layer Entity Hierarchy Inspector & Lifecycle Controls */}
        <div className="lg:col-span-7 space-y-4">
          {/* LAYER 1: TASK (Root Goal & Lifecycle Controls) */}
          <div className="ds-tactile-card p-5 space-y-4 border-[2px] border-[#6E582C]">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#1D1C27] text-[#FEFDFA] text-[11px] font-extrabold uppercase">
                    TẦNG 1 · TASK ENTITY
                  </span>
                  <span className="font-mono text-[12.5px] font-bold text-[#6E582C]">
                    {currentTask.id}
                  </span>
                  <TactileSemanticBadge tone={getTaskTone(currentTask.status)}>
                    {(currentTask.status ?? '').toUpperCase() || '—'}
                  </TactileSemanticBadge>
                </div>
                <h2 className="text-[19px] font-extrabold text-[#1D1C27]">
                  {currentTask.title}
                </h2>
                <p className="text-[13px] text-[#4E4A40]">{currentTask.goal}</p>
              </div>

              <TactileButton
                variant="primary-ink"
                size="sm"
                icon={<Activity className="size-4" />}
                disabled={!hasTask || !currentTask.id}
                onClick={() => hasTask && currentTask.id && navigate(`/live/${currentTask.id}`)}
              >
                Mở trên Live Workspace
              </TactileButton>
            </div>

            {/* Approval / UNKNOWN safety banners — nổi bật, gắn đúng task đang chọn */}
            {currentTask.status === 'awaiting_approval' && (
              <div
                role="alert"
                className="rounded-[14px] bg-[#FDF3E0] border-[2px] border-[#C98A1B] px-4 py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <span className="text-[13px] font-extrabold text-[#7A4B0A]">
                  ⏳ Task {currentTask.id} đang CHỜ DUYỆT — Write Gate đã khóa lệnh ghi.
                </span>
                <TactileButton
                  variant="warm-bronze"
                  size="xs"
                  onClick={() => navigate('/approvals')}
                >
                  Mở Cổng Phê duyệt →
                </TactileButton>
              </div>
            )}
            {currentTask.status === 'unknown_reconcile' && (
              <div
                role="alert"
                className="rounded-[14px] bg-[#FCE6E6] border-[2px] border-[#C0392B] px-4 py-3 text-[13px] font-extrabold text-[#8A1C1C]"
              >
                ⚠ Task {currentTask.id} ở trạng thái UNKNOWN sau Post — KHÔNG replay mù quáng.
                Chỉ Reconcile read-only via REA-MẮT (mục 3 bên dưới).
              </div>
            )}

            {/* Metadata Strip — tóm tắt, chi tiết execution nằm ở các tầng gập mở bên dưới */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[12px]">
              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5">
                <span className="text-[#7C7465] block">Tài nguyên đích</span>
                <strong className="text-[#1D1C27]">{currentTask.targetResource}</strong>
              </div>
              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5">
                <span className="text-[#7C7465] block">Tài khoản Actor</span>
                <strong className="font-mono text-[#1D1C27]">{currentTask.actorAccount}</strong>
              </div>
              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5">
                <span className="text-[#7C7465] block">Tiến độ tổng</span>
                <strong className="text-[#6E582C]">{currentTask.progressLabel}</strong>
              </div>
              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5">
                <span className="text-[#7C7465] block">Dự án sở hữu</span>
                <strong className="font-mono text-[#1D1C27]">{currentTask.projectId}</strong>
              </div>
            </div>

            {/* BE Task Ops panel: list/detail/events/submit + stop 2-phase +
                resume/restart/approve/revoke thật qua BE. Scenario bên dưới
                giữ nguyên dạng trình diễn — mọi write qua BE panel. */}
            <BeTaskOpsPanel defaultTaskId="" />

            {/* ==============================================================
               LIFECYCLE CONTROLS (BE-first): 2-PHASE STOP & 3 RECOVERY MODES
               ============================================================== */}
            <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#C2AA78] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-extrabold uppercase tracking-wider text-[#6E582C]">
                  Điều khiển Vòng đời Thực thi (2-Phase Stop BE & 3 Cơ chế Phục hồi)
                </span>
                <TactileMetaChip
                  label="BE tasks"
                  value={beList.isError ? 'BE unreachable' : `${beList.data?.length ?? 0} tasks`}
                  highlight={beList.isError}
                />
              </div>

              {beMsg && (
                <p className={`text-[12.5px] font-semibold ${beMsgErr ? 'text-[#8A1C1C]' : 'text-[#185C37]'}`}>{beMsg}</p>
              )}

              {/* A. 2-Phase Stop Controls — BE thật */}
              <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-[12px] space-y-0.5">
                  <strong className="text-[#1D1C27] block">
                    Dừng 2 pha qua BE (POST /tasks/{currentTask.id}/stop → /wait-stop):
                  </strong>
                  <span className="text-[#4E4A40]">
                    Pha 1 BE trả CANCEL_REQUESTED; Pha 2 watchdog 10s xác nhận Worker Stopped. Scenario id là nhãn trình diễn — BE 404 là fail-closed bình thường, dùng BE task id thật trong panel trên.
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {!bePhase1Sent ? (
                    <TactileButton
                      variant="destructive"
                      size="xs"
                      icon={<AlertOctagon className="size-3.5" />}
                      disabled={!hasTask || !currentTask.id}
                      onClick={() => {
                        if (!hasTask || !currentTask.id) {
                          sayBe('Chưa có task (demo tắt hoặc BE trống) — không gửi Stop. Bật Demo (?demo=1) hoặc chọn BE task id thật.', true);
                          return;
                        }
                        sayBe('');
                        beStop.mutate(currentTask.id, {
                          onSuccess: () => {
                            setBePhase1Sent(true);
                            sayBe(`Phase 1 đã gửi cho ${currentTask.id} (BE CANCEL_REQUESTED).`);
                          },
                          onError: (e) => beFail(e, 'Request Stop P1'),
                        });
                      }}
                    >
                      Request Stop (Pha 1 · BE)
                    </TactileButton>
                  ) : (
                    <TactileButton
                      variant="destructive"
                      size="xs"
                      icon={<AlertOctagon className="size-3.5" />}
                      disabled={!hasTask || !currentTask.id}
                      onClick={() => {
                        if (!hasTask || !currentTask.id) {
                          sayBe('Chưa có task (demo tắt hoặc BE trống) — không gửi Wait-stop.', true);
                          return;
                        }
                        sayBe('');
                        beWaitStop.mutate(
                          { id: currentTask.id, graceSeconds: 10 },
                          {
                            onSuccess: () => sayBe(`Phase 2 xong cho ${currentTask.id} (worker stopped, lease thu hồi).`),
                            onError: (e) => beFail(e, 'Wait-stop P2'),
                          },
                        );
                      }}
                    >
                      CANCEL_REQUESTED → Xác nhận Worker Stopped (Pha 2 · BE)
                    </TactileButton>
                  )}
                </div>
              </div>

              {/* B. 3 Distinct Recovery Buttons: Resume vs Restart vs Reconcile via REA-MẮT */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[12px]">
                {/* 1. Resume */}
                <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-3 flex flex-col justify-between gap-2">
                  <div>
                    <strong className="text-[#185C37] block">
                      1. Resume (Từ Checkpoint hợp lệ)
                    </strong>
                    <p className="text-[11.5px] text-[#4E4A40] mt-0.5">
                      Tiếp tục từ bước dở dang có biên nhận SHA-256 hợp lệ; giữ nguyên Run hiện tại.
                    </p>
                  </div>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<Play className="size-3.5" />}
                    disabled={!hasTask || !currentTask.id}
                    onClick={handleResumeCheckpoint}
                  >
                    Resume từ Checkpoint
                  </TactileButton>
                </div>

                {/* 2. Restart */}
                <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-3 flex flex-col justify-between gap-2">
                  <div>
                    <strong className="text-[#1E4E79] block">
                      2. Restart (Tạo Execution Run mới)
                    </strong>
                    <p className="text-[11.5px] text-[#4E4A40] mt-0.5">
                      Đóng Run cũ và tạo Run mới với Execution Epoch mới (chỉ dùng khi chưa chạm Write Gate).
                    </p>
                  </div>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<RotateCcw className="size-3.5" />}
                    disabled={!hasTask || !currentTask.id}
                    onClick={handleRestartNewRun}
                  >
                    Restart (Tạo Run mới)
                  </TactileButton>
                </div>

                {/* 3. Reconcile via REA-MẮT */}
                <div className="rounded-xl bg-[#FCF0D8] border-[1.5px] border-[#E2B86B] p-3 flex flex-col justify-between gap-2">
                  <div>
                    <strong className="text-[#7A4B0A] block">
                      3. Reconcile via REA-MẮT (Read-Only)
                    </strong>
                    <p className="text-[11.5px] text-[#5A3606] mt-0.5">
                      Bắt buộc cho trạng thái <code className="font-mono font-bold">UNKNOWN</code> sau Post. Chỉ đọc lại bằng mắt REA, CẤM Replay mù quáng!
                    </p>
                  </div>
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    icon={<Eye className="size-3.5" />}
                    onClick={handleReconcileReadOnly}
                  >
                    Reconcile via REA-MẮT
                  </TactileButton>
                </div>
              </div>
            </div>
          </div>

          {/* LAYER 2: EXECUTION RUNS — gập mở theo task chọn */}
          <details
            className="ds-tactile-card p-5 space-y-3"
            open={selectedRunIndex === 0}
          >
            <summary className="flex flex-wrap items-center justify-between gap-2 cursor-pointer list-none">
              <span className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#3C7FB8] text-[#FEFDFA] text-[11px] font-extrabold uppercase">
                  TẦNG 2 · EXECUTION RUNS ({currentTask.runs.length})
                </span>
                <span className="text-[15.5px] font-extrabold text-[#1D1C27]">
                  Lần chạy & Chiến lược
                </span>
              </span>
              <TactileMetaChip
                label="Strategy"
                value={activeRun?.strategy ?? 'hybrid'}
                highlight
              />
            </summary>

            <div className="flex flex-wrap items-center gap-2">
              {currentTask.runs.map((run, rIdx) => {
                const isSelected = rIdx === selectedRunIndex;
                return (
                  <button
                    key={run.id}
                    type="button"
                    onClick={() => {
                      setSelectedRunIndex(rIdx);
                      setSelectedAttemptIndex(0);
                    }}
                    className={`rounded-xl px-3.5 py-2 border text-left cursor-pointer transition-all ${
                      isSelected
                        ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27]'
                        : 'bg-[#FAF5EC] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#EFE6D1]'
                    }`}
                  >
                    <div className="text-[12.5px] font-extrabold">{run.runLabel}</div>
                    <div className="text-[11px] font-mono opacity-80">
                      {run.id} · Strategy: {run.strategy} · Bởi: {run.triggeredBy}
                    </div>
                  </button>
                );
              })}
            </div>
          </details>

          {/* LAYER 3: ATTEMPTS — gập mở */}
          {activeRun && (
            <details className="ds-tactile-card p-5 space-y-3">
              <summary className="flex flex-wrap items-center justify-between gap-2 cursor-pointer list-none">
                <span className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#6E4CB0] text-[#FEFDFA] text-[11px] font-extrabold uppercase">
                    TẦNG 3 · ATTEMPTS ({activeRun.attempts.length})
                  </span>
                  <span className="text-[15.5px] font-extrabold text-[#1D1C27]">
                    Phiên thử & Worker Lease
                  </span>
                </span>
                {activeAttempt && (
                  <div className="flex items-center gap-1.5">
                    <TactileMetaChip label="Epoch" value={activeAttempt.epoch} highlight />
                    <TactileMetaChip label="Lease" value={activeAttempt.workerLease} />
                  </div>
                )}
              </summary>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {activeRun.attempts.map((att, aIdx) => {
                  const isSelected = aIdx === selectedAttemptIndex;
                  return (
                    <div
                      key={att.id}
                      onClick={() => setSelectedAttemptIndex(aIdx)}
                      className={`rounded-xl p-3.5 border cursor-pointer transition-all space-y-1.5 ${
                        isSelected
                          ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_2px_0_#6E582C]'
                          : 'bg-[#FAF5EC] border-[#CFC4B0]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-[13.5px] text-[#1D1C27]">
                          Attempt #{att.attemptNumber} ({att.id})
                        </span>
                        <TactileSemanticBadge
                          tone={
                            att.status === 'completed'
                              ? 'success'
                              : att.status === 'awaiting_approval'
                              ? 'approval'
                              : att.status === 'unknown'
                              ? 'unknown'
                              : att.status === 'partial'
                              ? 'warning'
                              : 'info'
                          }
                        >
                          {att.status}
                        </TactileSemanticBadge>
                      </div>
                      <div className="text-[11.5px] font-mono text-[#4E4A40] space-y-0.5">
                        <div>Execution Epoch: {att.epoch}</div>
                        <div>Worker Lease: {att.workerLease}</div>
                        <div>
                          Thời gian: {att.startedAt}{' '}
                          {att.endedAt ? `→ ${att.endedAt}` : '(Đang mở)'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </details>
          )}

          {/* LAYER 4: EXECUTION STEPS — gập mở, adapter & evidence theo step */}
          {activeAttempt && (
            <details className="ds-tactile-card p-5 space-y-3.5">
              <summary className="flex flex-wrap items-center justify-between gap-2 cursor-pointer list-none">
                <span className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full bg-[#2E7D4F] text-[#FEFDFA] text-[11px] font-extrabold uppercase">
                    TẦNG 4 · EXECUTION STEPS ({activeAttempt.steps.length})
                  </span>
                  <span className="text-[15.5px] font-extrabold text-[#1D1C27]">
                    Bước thực thi & Bằng chứng REA
                  </span>
                </span>
                <TactileButton
                  variant="tactile-pill"
                  size="xs"
                  icon={<Eye className="size-3.5" />}
                  onClick={() => setEvidenceInspectorOpen(true)}
                >
                  Thanh tra Bằng chứng REA-MẮT
                </TactileButton>
              </summary>

              <div className="space-y-2.5">
                {activeAttempt.steps.map((step) => {
                  const stepTone: SemanticBadgeTone =
                    step.status === 'completed'
                      ? 'success'
                      : step.status === 'running'
                      ? 'info'
                      : step.status === 'awaiting_approval'
                      ? 'approval'
                      : step.status === 'unknown'
                      ? 'unknown'
                      : step.status === 'partial'
                      ? 'warning'
                      : step.status === 'failed'
                      ? 'error'
                      : 'neutral';

                  return (
                    <div
                      key={step.id}
                      className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3.5 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-6 h-6 rounded-lg bg-[#1D1C27] text-[#FEFDFA] font-mono text-[11.5px] font-extrabold flex items-center justify-center">
                            {step.index}
                          </span>
                          <span className="text-[14px] font-extrabold text-[#1D1C27]">
                            {step.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11.5px] text-[#7C7465]">
                            {step.duration}
                          </span>
                          <TactileSemanticBadge tone={stepTone}>
                            {step.status}
                          </TactileSemanticBadge>
                        </div>
                      </div>

                      <p className="text-[12.5px] text-[#4E4A40] pl-8">{step.detail}</p>

                      <div className="pl-8 pt-1 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <TactileMetaChip label="Adapter" value={step.adapter} />
                          {step.evidenceId && (
                            <TactileMetaChip
                              label="Evidence ID"
                              value={step.evidenceId}
                              highlight
                            />
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {step.status === 'awaiting_approval' && (
                            <TactileButton
                              variant="warm-bronze"
                              size="xs"
                              onClick={() => navigate('/approvals')}
                            >
                              Mở Cổng Phê duyệt →
                            </TactileButton>
                          )}
                          {step.status === 'unknown' && (
                            <TactileButton
                              variant="warm-bronze"
                              size="xs"
                              onClick={handleReconcileReadOnly}
                            >
                              Đối soát REA-MẮT ngay
                            </TactileButton>
                          )}
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            icon={<Eye className="size-3.5" />}
                            onClick={() => setEvidenceInspectorOpen(true)}
                          >
                            Xem Evidence
                          </TactileButton>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
