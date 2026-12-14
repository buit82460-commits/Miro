"use client";

import React, { useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  FileCheck2,
  Film,
  FolderKanban,
  GitBranch,
  Hand,
  Layers,
  Loader2,
  Play,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { useMiroScenario, type ExecutionStrategyId } from '@/lib/scenario/kans377-scenario';
import { useBeTasks, useRuntimeStatus } from '@/hooks/data/useRuntime';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
  TactileModuleCard,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';
import {
  MiroModuleIllustration,
  MiroSidebarModuleBadge,
  type MiroIllustrationTopic,
} from '@/features/design-system/assets/MiroIllustrations';
import type { ModuleColorId } from '@/features/design-system/tokens/design-tokens';

const QUICK_DELEGATION_CHIPS = [
  'Trinh sát 15 video KANS 377 trên Profile 20 & đối chiếu Hook khoa học',
  'Kiểm tra đối soát bài đăng Threads @kemkhongta đang UNKNOWN (#377901)',
  'Chuyển 19 shots từ Media Intel sang kịch bản Studio 48s (rev-4)',
  'Xem trạng thái Cổng duyệt Write Gate cho TikTok @haodaojrk5',
];

const DISCOVERY_MODULES: {
  id: string;
  topic: MiroIllustrationTopic;
  moduleColor: ModuleColorId;
  countBadge: string;
  title: string;
  description: string;
  route: string;
}[] = [
  {
    id: 'mod-workspace',
    topic: 'ai-workspace',
    moduleColor: 'lavender',
    countBadge: 'HỘI THOẠI & PLAN',
    title: 'AI Workspace.',
    description: 'Bàn làm việc điều phối AI, chọn chiến lược thực thi 5 phương pháp và kiểm chứng kết quả.',
    route: '/workspace',
  },
  {
    id: 'mod-research',
    topic: 'research',
    moduleColor: 'sand',
    countBadge: '15 NGUỒN · E02/E03',
    title: 'Nghiên cứu & Radar.',
    description: 'Thu thập tín hiệu KOL đa kênh, tách biệt Observed Heat với Opportunity Hypothesis.',
    route: '/research',
  },
  {
    id: 'mod-media-intel',
    topic: 'media-studio',
    moduleColor: 'pink',
    countBadge: '19 SHOTS · LEVEL 2',
    title: 'Media Intelligence.',
    description: 'Phân tích video qua miro/media_intel: cắt cảnh, OCR hoạt chất 377 và tách luồng âm thanh.',
    route: '/media-intelligence',
  },
  {
    id: 'mod-studio',
    topic: 'media-studio',
    moduleColor: 'pink',
    countBadge: '9 GIAI ĐOẠN · REV-4',
    title: 'Creative Studio (9 bước).',
    description: 'Quy trình sản xuất từ Creative Brief, Kịch bản, Bảng phân cảnh tới Timeline 5 tracks.',
    route: '/studio',
  },
  {
    id: 'mod-workflows',
    topic: 'workflow',
    moduleColor: 'apricot',
    countBadge: '7 NODES · VALIDATED',
    title: 'Workflows & Tự động hóa.',
    description: 'Sơ đồ quy trình định kỳ, trích xuất Candidate Workflow từ lịch sử (C04) và thao tác mẫu (C05).',
    route: '/workflows',
  },
  {
    id: 'mod-browser',
    topic: 'browser',
    moduleColor: 'blue',
    countBadge: 'PROFILE 20 · REA-MẮT',
    title: 'Browser & Desktop (Profile 20).',
    description: 'Quan sát DOM qua Eye Collector (read_via_eye) và kiểm soát Lease cửa sổ máy trạm.',
    route: '/browser',
  },
  {
    id: 'mod-publishing',
    topic: 'publishing',
    moduleColor: 'pink',
    countBadge: 'WRITE GATE · JOURNAL',
    title: 'Xuất bản & Đối soát.',
    description: 'Đăng bài đa nền tảng có khóa Fingerprint, chống đăng trùng và đối soát biên nhận UNKNOWN.',
    route: '/publishing',
  },
  {
    id: 'mod-capabilities',
    topic: 'runtime',
    moduleColor: 'mint',
    countBadge: 'C01–C13 · DOCTOR',
    title: 'Năng lực & Cầu nối.',
    description: 'Kiểm tra sẵn sàng Local Runtime Bridge, chẩn đoán thiếu hụt Sherpa STT và 13 năng lực hợp thành.',
    route: '/capabilities',
  },
];

export function OverviewPage() {
  const navigate = useNavigate();
  const {
    activeProject,
    tasks: scenarioTasks,
    approvals,
    researchSessions,
    assets,
    studioProjects,
    publications,
    capabilityGroups,
    compositeCapabilities,
    browserProfiles,
    fourDimPreset,
    setFourDimPreset,
    triggerQuickPromptTask,
    approveRequest,
    reconcilePublicationViaEye,
    setResourcePickerOpen,
    setArtifactViewerOpen,
    setEvidenceInspectorOpen,
    setRemoteCompanionOpen,
  } = useMiroScenario();

  // BE-first: GET /tasks/recent + GET /tasks/runtime/status la nguon chinh.
  // TRUNG THUC: chi dung BE that. BE down/trong -> rong + thong bao chua co, KHONG fallback scenario.
  const beTasksQuery = useBeTasks(20, 5000);
  const beRuntimeQuery = useRuntimeStatus(5000);
  const usingBeTasks = beTasksQuery.isSuccess && (beTasksQuery.data?.length ?? 0) > 0;
  const tasks = usingBeTasks
    ? (beTasksQuery.data ?? []).map((bt) => ({
        id: String(bt.id),
        projectId: '',
        title: typeof bt.request === 'object' && bt.request !== null
          ? String((bt.request as { message?: string }).message ?? bt.request_id ?? '')
          : String(bt.request_id ?? bt.id),
        goal: '',
        status: (String(bt.status) === 'completed' ? 'completed'
          : String(bt.status) === 'running' || String(bt.status) === 'queued' ? 'running'
          : String(bt.status) === 'awaiting_approval' || String(bt.status) === 'awaiting_review' ? 'awaiting_approval'
          : String(bt.status) === 'cancel_requested' ? 'cancel_requested'
          : String(bt.status) === 'failed' ? 'failed' : 'partial') as typeof scenarioTasks[number]['status'],
        priority: 'normal' as const,
        moduleColor: 'apricot' as const,
        progress: 0,
        progressLabel: String(bt.status),
        currentStepLabel: String(bt.status),
        targetResource: '',
        actorAccount: '',
        createdAt: bt.created_at ?? '',
        updatedAt: bt.updated_at ?? '',
        runs: [],
      }))
    : [];
  const beRuntimeNote = beRuntimeQuery.isError
    ? 'BE runtime unreachable (GET /tasks/runtime/status lỗi) — chưa có dữ liệu thật, không dùng scenario.'
    : beRuntimeQuery.isSuccess
      ? `BE runtime: ${beRuntimeQuery.data.be.status} · wiring ${beRuntimeQuery.data.wiring.ok ? 'ok' : beRuntimeQuery.data.wiring.wiring} · ${beRuntimeQuery.data.tasks.count} BE tasks · ${beRuntimeQuery.data.bridge.count} bridge tabs.`
      : null;

  const [quickPrompt, setQuickPrompt] = useState(
    'Tổng hợp tiến độ chiến dịch KANS 377 hôm nay, đối soát bài Threads @kemkhongta và chuẩn bị duyệt đăng TikTok @haodaojrk5'
  );
  const [selectedStrategy, setSelectedStrategy] = useState<ExecutionStrategyId>('hybrid');
  const [taskFilter, setTaskFilter] = useState<'all' | 'attention' | 'running' | 'done'>('all');
  const [taskSearch, setTaskSearch] = useState('');

  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const unknownPublications = publications.filter((p) => p.status === 'UNKNOWN');
  const runningTasksCount = tasks.filter((t) => t.status === 'running').length;
  const attentionTasksCount = tasks.filter((t) =>
    ['awaiting_approval', 'unknown_reconcile', 'partial', 'cancel_requested', 'failed'].includes(t.status)
  ).length;

  const filteredTasks = tasks.filter((t) => {
    const matchesSearch =
      !taskSearch.trim() ||
      t.title.toLowerCase().includes(taskSearch.toLowerCase()) ||
      t.actorAccount.toLowerCase().includes(taskSearch.toLowerCase()) ||
      t.currentStepLabel.toLowerCase().includes(taskSearch.toLowerCase());

    if (!matchesSearch) return false;
    if (taskFilter === 'running') return t.status === 'running';
    if (taskFilter === 'attention') {
      return ['awaiting_approval', 'unknown_reconcile', 'partial', 'cancel_requested', 'failed'].includes(t.status);
    }
    if (taskFilter === 'done') return t.status === 'completed';
    return true;
  });

  const handleQuickDelegate = () => {
    const trimmed = quickPrompt.trim();
    if (!trimmed) return;
    triggerQuickPromptTask(trimmed, selectedStrategy);
    navigate('/workspace');
  };

  const profile20 = browserProfiles[0] ?? ({ id: '', name: 'Chưa có profile', chromeDir: '', tabs: [], eyeRecords: [], bridgePort: 0 } as unknown as (typeof browserProfiles)[number]);
  const primaryResearch = researchSessions[0];
  const primaryStudio = studioProjects[0];
  // Batch 00.1 — Data Honesty: rỗng khi demo tắt → consumer guard hiển thị trống.
  // Sentinel đủ shape để prerender không sập (duration/sha256/title).
  const renderArtifact = assets.find((a) => a.id === 'ast-kans-render-v2') ?? assets[0] ?? ({ id: '', title: 'Chưa có artifact', filename: '', sha256: '', duration: '', sizeLabel: '' } as unknown as (typeof assets)[number]);

  return (
    <AppShell>
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 space-y-6">
        {/* AREA 1: ProjectContextBar & FourDimStateBar + Edge State Explicit Blocks */}
        <div className="space-y-3">
          <ProjectContextBar showJourneyStepper />
          {beRuntimeNote && (
            <p className={`rounded-[12px] border px-3 py-2 text-[12px] font-semibold ${beRuntimeQuery.isError ? 'bg-[#FDF6E3] border-[#C9A227] text-[#6E582C]' : 'bg-[var(--ds-surface-clean)] border-[var(--ds-border-standard)] text-[var(--ds-ink-secondary)]'}`}>
              {beRuntimeNote}
              {beTasksQuery.isError && !beRuntimeQuery.isError ? ' BE tasks unreachable — chưa có dữ liệu thật.' : usingBeTasks ? ' Task gần đây từ BE (GET /tasks/recent).' : beTasksQuery.isSuccess ? ' BE chưa có task nào.' : ''}
            </p>
          )}
          <FourDimStateBar
            screenTitle="Dashboard Điều hành Tổng quan (/overview)"
            maturity="Verified"
            track="Track A"
          />

          {/* Explicit State Blocks when testing Empty, Error, Loading, Blocked, Unknown */}
          {fourDimPreset === 'loading' && (
            <div className="ds-tactile-card p-5 bg-[var(--ds-surface-clean)] flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Loader2 className="size-6 animate-spin text-[var(--ds-bronze-dark)] shrink-0" />
                <div>
                  <h3 className="text-[15px] font-extrabold text-[var(--ds-ink-primary)]">
                    Đang đồng bộ trạng thái thực thi từ Browser Gateway & Journal...
                  </h3>
                  <p className="text-[12.5px] text-[var(--ds-ink-secondary)]">
                    Đang đọc lease Profile 20 (127.0.0.1:18767) và kiểm tra biên nhận REA-MẮT tươi.
                  </p>
                </div>
              </div>
              <TactileButton variant="tactile-pill" size="xs" onClick={() => setFourDimPreset('normal')}>
                Hoàn tất tải mẫu
              </TactileButton>
            </div>
          )}

          {fourDimPreset === 'empty' && (
            <div className="ds-section-tray p-6 text-center space-y-3">
              <div className="mx-auto w-28 h-22 flex items-center justify-center">
                <MiroModuleIllustration topic="ai-workspace" className="w-28 h-22" />
              </div>
              <h3 className="text-[18px] font-extrabold text-[var(--ds-ink-primary)]">
                Bàn làm việc đang ở trạng thái trống (Empty Workspace).
              </h3>
              <p className="text-[13px] text-[var(--ds-ink-secondary)] max-w-xl mx-auto">
                Chưa có tác vụ nào được lọc trong khung nhìn này. Bạn có thể nạp lại dữ liệu mẫu của Chiến dịch KANS 377 hoặc giao việc mới ngay bên dưới.
              </p>
              <div className="flex items-center justify-center gap-2 pt-1">
                <TactileButton variant="warm-bronze" size="sm" onClick={() => setFourDimPreset('normal')}>
                  Khôi phục kịch bản Chiến dịch KANS 377
                </TactileButton>
                <TactileButton variant="tactile-pill" size="sm" onClick={() => navigate('/workspace')}>
                  + Giao việc mới trong AI Workspace
                </TactileButton>
              </div>
            </div>
          )}

          {fourDimPreset === 'error' && (
            <div className="rounded-[18px] bg-[var(--sem-error-bg)] border-[1.5px] border-[var(--sem-error-border)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertOctagon className="size-5 text-[var(--sem-error-fg)] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h3 className="text-[15px] font-extrabold text-[var(--sem-error-fg)]">
                      Cảnh báo lỗi thực thi: FAILED_BEFORE_POST trên Tab #13029.
                    </h3>
                    <TactileSemanticBadge tone="error">FAILED_BEFORE_POST</TactileSemanticBadge>
                  </div>
                  <p className="text-[12.5px] text-[var(--ds-ink-primary)]">
                    Mất kết nối tab trình duyệt trước khi chạm cổng Write Gate. Chưa phát sinh thao tác ghi ra nền tảng bên ngoài — an toàn để kiểm tra lại Lease Profile 20.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <TactileButton variant="tactile-pill" size="xs" onClick={() => navigate('/browser')}>
                  Kiểm tra Profile 20
                </TactileButton>
                <TactileButton variant="primary-ink" size="xs" onClick={() => setFourDimPreset('normal')}>
                  Đã xử lý · Reset
                </TactileButton>
              </div>
            </div>
          )}
        </div>

        {/* AREA 2: Expressive Hero Banner + Quick Delegation Input + 4 Executive Questions */}
        <div className="space-y-4">
          <TactilePageHeader
            topic="ai-workspace"
            moduleColor="lavender"
            title="Workspace. Hôm nay bạn muốn làm gì với Miro?"
            subtitle="Trung tâm điều phối tác vụ tự nhiên, giám sát trình duyệt REA-MẮT (Profile 20), xưởng dựng 9 bước và xuất bản có cổng duyệt."
            pills={[
              {
                id: 'p-proj',
                label: `Dự án: ${activeProject.code}`,
                active: true,
                onClick: () => navigate(`/projects/${activeProject.id}`),
              },
              {
                id: 'p-running',
                label: `${runningTasksCount} Đang chạy`,
                onClick: () => setTaskFilter('running'),
              },
              {
                id: 'p-approval',
                label: `${pendingApprovals.length} Chờ phê duyệt Write Gate`,
                onClick: () => navigate('/approvals'),
              },
              {
                id: 'p-unknown',
                label: `${unknownPublications.length} UNKNOWN cần đối soát`,
                onClick: () => navigate('/publishing/pub-kans-threads-01'),
              },
            ]}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  icon={<Radio className="size-4 text-[var(--sem-success-fg)]" />}
                  onClick={() => navigate('/live')}
                >
                  Live Workspace (/live)
                </TactileButton>
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  icon={<Smartphone className="size-4" />}
                  onClick={() => setRemoteCompanionOpen(true)}
                >
                  Remote Companion
                </TactileButton>
                <TactileButton
                  variant="primary-ink"
                  size="sm"
                  icon={<Plus className="size-4" />}
                  onClick={() => navigate('/workspace')}
                >
                  + Giao việc mới
                </TactileButton>
              </div>
            }
          />

          {/* Quick Delegation Tray (Answers Q1: Hôm nay tôi muốn làm gì với Miro?) */}
          <div className="ds-section-tray p-4 sm:p-5 space-y-3.5 relative">
            <div
              className="ds-washi-tape absolute -top-[6px] right-10"
              style={{ backgroundColor: 'var(--ds-bronze-base)' }}
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[var(--ds-bronze-dark)] text-[var(--ds-surface-clean)] text-[11px] font-extrabold uppercase tracking-wider">
                  Câu hỏi 1 · Giao việc & Điều phối
                </span>
                <h2 className="text-[17px] font-extrabold text-[var(--ds-ink-primary)]">
                  Giao việc nhanh cho Miro trong ngữ cảnh {activeProject.code}.
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                <span className="text-[var(--ds-ink-muted)] font-bold">Chiến lược mặc định:</span>
                {(
                  [
                    { id: 'hybrid', label: 'Hybrid (Tái sử dụng + Bước mới)' },
                    { id: 'reuse_result', label: 'Reuse Results (0đ)' },
                    { id: 'execute_workflow', label: 'Chạy Workflow DAG' },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStrategy(st.id)}
                    className={`px-2.5 py-0.5 rounded-full text-[11.5px] font-bold border transition-all cursor-pointer ${
                      selectedStrategy === st.id
                        ? 'bg-[var(--ds-ink-primary)] text-[var(--ds-surface-clean)] border-[var(--ds-ink-primary)]'
                        : 'bg-[var(--ds-surface-clean)] text-[var(--ds-ink-secondary)] border-[var(--ds-border-standard)]'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
              <div className="flex-1">
                <TactileInput
                  value={quickPrompt}
                  onChange={(e) => setQuickPrompt(e.target.value)}
                  clearable
                  onClear={() => setQuickPrompt('')}
                  icon={<Sparkles className="size-4 text-[var(--ds-bronze-dark)]" />}
                  placeholder="Nhập yêu cầu bằng ngôn ngữ tự nhiên (VD: Nghiên cứu 10 video KANS 377, dựng kịch bản 48s, đối soát Threads)..."
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleQuickDelegate();
                    }
                  }}
                />
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <TactileButton
                  variant="tactile-pill"
                  size="md"
                  icon={<FolderKanban className="size-4" />}
                  onClick={() => setResourcePickerOpen(true)}
                >
                  Đính kèm Kho ({assets.length})
                </TactileButton>
                <TactileButton
                  variant="warm-bronze"
                  size="md"
                  icon={<Send className="size-4" />}
                  onClick={handleQuickDelegate}
                >
                  Khởi chạy trong AI Workspace
                </TactileButton>
              </div>
            </div>

            {/* Quick Prompt Suggestion Chips */}
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[11.5px] font-extrabold text-[var(--ds-ink-muted)] mr-1">
                Gợi ý KANS 377:
              </span>
              {QUICK_DELEGATION_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setQuickPrompt(chip)}
                  className="px-3 py-1 rounded-full bg-[var(--ds-surface-clean)] hover:bg-[var(--ds-surface-cream)] border border-[var(--ds-border-standard)] text-[12px] font-semibold text-[var(--ds-ink-secondary)] hover:text-[var(--ds-ink-primary)] transition-colors cursor-pointer"
                >
                  ✦ {chip}
                </button>
              ))}
            </div>
          </div>

          {/* 4 Executive Operational Questions Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div
              onClick={() => navigate('/workspace')}
              className="ds-tactile-card p-3.5 bg-[var(--ds-surface-clean)] cursor-pointer hover:-translate-y-0.5 transition-transform space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase text-[var(--ds-bronze-dark)]">
                  1. Hôm nay làm gì?
                </span>
                <TactileSemanticBadge tone="info">Hybrid Ready</TactileSemanticBadge>
              </div>
              <p className="text-[14px] font-extrabold text-[var(--ds-ink-primary)]">
                Hoàn tất lô 3 video KANS 377 & lên lịch Day-plan.
              </p>
              <p className="text-[12px] text-[var(--ds-ink-secondary)]">
                Tiết kiệm 78% thời gian nhờ tái sử dụng 19 shots Level 2 đã xác minh.
              </p>
            </div>

            <div
              onClick={() => navigate('/tasks')}
              className="ds-tactile-card p-3.5 bg-[var(--ds-surface-clean)] cursor-pointer hover:-translate-y-0.5 transition-transform space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase text-[var(--ds-bronze-dark)]">
                  2. Miro đang làm gì?
                </span>
                <TactileSemanticBadge tone="info">{runningTasksCount} Running</TactileSemanticBadge>
              </div>
              <p className="text-[14px] font-extrabold text-[var(--ds-ink-primary)]">
                Đang quét 11/15 video KOL trên Profile 20 (#13029).
              </p>
              <p className="text-[12px] text-[var(--ds-ink-secondary)]">
                Adapter <code className="font-mono font-bold">read_via_eye</code> thu thập post_id & tag 6 số.
              </p>
            </div>

            <div
              onClick={() => navigate('/approvals')}
              className="ds-tactile-card p-3.5 bg-[var(--ds-surface-clean)] cursor-pointer hover:-translate-y-0.5 transition-transform space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase text-[var(--ds-bronze-dark)]">
                  3. Việc cần can thiệp?
                </span>
                <TactileSemanticBadge tone="approval">
                  {pendingApprovals.length} Duyệt · {unknownPublications.length} UNKNOWN
                </TactileSemanticBadge>
              </div>
              <p className="text-[14px] font-extrabold text-[var(--ds-ink-primary)]">
                Duyệt đăng TikTok @haodaojrk5 & Đối soát Threads.
              </p>
              <p className="text-[12px] text-[var(--ds-ink-secondary)]">
                Cổng Write Gate khóa rev-4; bài Threads @kemkhongta cấm tự replay.
              </p>
            </div>

            <div
              onClick={() => navigate('/studio/projects/stu-kans-review-01')}
              className="ds-tactile-card p-3.5 bg-[var(--ds-surface-clean)] cursor-pointer hover:-translate-y-0.5 transition-transform space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase text-[var(--ds-bronze-dark)]">
                  4. Tiếp tục ở đâu?
                </span>
                <TactileSemanticBadge tone="success">Stage 7–9</TactileSemanticBadge>
              </div>
              <p className="text-[14px] font-extrabold text-[var(--ds-ink-primary)]">
                Studio Giai đoạn 7 (Timeline) & Artifact v2 (48s).
              </p>
              <p className="text-[12px] text-[var(--ds-ink-secondary)]">
                Đã render MP4 <code className="font-mono">sha256:8f9a…21c</code> sẵn sàng bàn giao.
              </p>
            </div>
          </div>
        </div>

        {/* AREA 3: Module Discovery Area (8 Illustrated Tactile Module Cards with Washi Tape) */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                className="text-[21px] font-extrabold text-[var(--ds-ink-primary)]"
                style={{ fontFamily: 'var(--ds-font-display)' }}
              >
                Khám phá Không gian Năng lực Miro.
              </h2>
              <p className="text-[13px] text-[var(--ds-ink-secondary)]">
                Mỗi phân hệ sử dụng một dải màu Tactile Pastel riêng biệt kèm minh họa đồ vật đa lớp và bằng chứng nguồn thật.
              </p>
            </div>
            <TactileMetaChip label="Thiết kế" value="Expressive Mode · Washi Tape Active" highlight />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            {DISCOVERY_MODULES.map((mod) => (
              <TactileModuleCard
                key={mod.id}
                topic={mod.topic}
                moduleColor={mod.moduleColor}
                countBadge={mod.countBadge}
                title={mod.title}
                description={mod.description}
                showWashiTape
                onClick={() => navigate(mod.route)}
              />
            ))}
          </div>
        </section>

        {/* AREA 4: Khay "Công việc hôm nay." (ds-section-tray like AIO English "Kế hoạch hôm nay." with circular badge & 2-row items) */}
        <section className="ds-section-tray p-5 space-y-4 relative">
          <div
            className="ds-washi-tape absolute -top-[6px] left-1/2 -translate-x-1/2"
            style={{ backgroundColor: 'var(--ds-bronze-base)' }}
          />

          {/* Row 1 of List Header: Title + Circular Count Badge on Left, Search Input on Right */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-[var(--ds-bronze-dark)] text-[var(--ds-surface-clean)] border-2 border-[var(--ds-surface-clean)] shadow-2xs flex flex-col items-center justify-center shrink-0">
                <span className="text-[14px] font-extrabold leading-none">{tasks.length}</span>
                <span className="text-[9px] font-bold uppercase">tác vụ</span>
              </span>
              <div>
                <h2
                  className="text-[21px] font-extrabold text-[var(--ds-ink-primary)]"
                  style={{ fontFamily: 'var(--ds-font-display)' }}
                >
                  Công việc hôm nay.
                </h2>
                <p className="text-[12.5px] text-[var(--ds-ink-secondary)]">
                  Trả lời câu hỏi 2 & 3: Miro đang thực thi gì và tác vụ nào cần người vận hành phê duyệt / đối soát.
                </p>
              </div>
            </div>

            <div className="w-full md:w-[340px]">
              <TactileInput
                value={taskSearch}
                onChange={(e) => setTaskSearch(e.target.value)}
                clearable
                onClear={() => setTaskSearch('')}
                icon={<Search className="size-4" />}
                placeholder="Lọc nhanh tác vụ, tài khoản (@kemkhongta)..."
              />
            </div>
          </div>

          {/* Row 2 of List Header: Segmented Pill Filters + Quick Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 border-t border-[var(--ds-border-hairline)]">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tất cả hôm nay', count: tasks.length },
                  { id: 'attention', label: 'Cần can thiệp (Duyệt / UNKNOWN / PARTIAL)', count: attentionTasksCount },
                  { id: 'running', label: 'Đang chạy', count: runningTasksCount },
                  { id: 'done', label: 'Đã hoàn tất (ĐẠT)', count: tasks.filter((t) => t.status === 'completed').length },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTaskFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold border transition-all cursor-pointer ${
                    taskFilter === tab.id
                      ? 'bg-[var(--ds-ink-primary)] text-[var(--ds-surface-clean)] border-[var(--ds-ink-primary)]'
                      : 'bg-[var(--ds-surface-clean)] text-[var(--ds-ink-secondary)] border-[var(--ds-border-standard)] hover:bg-[var(--ds-surface-cream)]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10.5px] font-extrabold ${
                      taskFilter === tab.id
                        ? 'bg-[var(--ds-bronze-dark)] text-[var(--ds-surface-clean)]'
                        : 'bg-[var(--ds-paper-inset)] text-[var(--ds-ink-primary)]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <TactileButton
                variant="tactile-pill"
                size="xs"
                icon={<Activity className="size-3.5" />}
                onClick={() => navigate('/tasks')}
              >
                Mở Quản lý Tác vụ (/tasks)
              </TactileButton>
              <TactileButton
                variant="warm-bronze"
                size="xs"
                icon={<ShieldAlert className="size-3.5" />}
                onClick={() => navigate('/approvals')}
              >
                Trung tâm Phê duyệt ({pendingApprovals.length})
              </TactileButton>
            </div>
          </div>

          {/* 2-Row Task Items List */}
          <div className="space-y-2.5">
            {filteredTasks.map((task) => {
              const statusSpec: Record<
                typeof task.status,
                { label: string; tone: SemanticBadgeTone; topic: MiroIllustrationTopic }
              > = {
                running: { label: 'Đang chạy (Lease Active)', tone: 'info', topic: 'browser' },
                awaiting_approval: { label: 'Chờ phê duyệt Write Gate', tone: 'approval', topic: 'publishing' },
                unknown_reconcile: { label: 'UNKNOWN · Cần đối soát REA-MẮT', tone: 'unknown', topic: 'publishing' },
                partial: { label: 'PARTIAL (2/5 Full · 3 Audio-only)', tone: 'warning', topic: 'media-studio' },
                completed: { label: 'ĐẠT · Đã xác minh', tone: 'success', topic: 'research' },
                cancel_requested: { label: 'Cancel Requested (Dừng 2-Pha)', tone: 'approval', topic: 'automation' },
                failed: { label: 'Thất bại', tone: 'error', topic: 'runtime' },
              };

              const spec = statusSpec[task.status];
              const linkedPendingApproval = pendingApprovals.find((a) => a.taskId === task.id);

              return (
                <div
                  key={task.id}
                  className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3.5 shadow-[0_2px_0_var(--ds-border-standard)] hover:bg-[var(--ds-surface-cream)] transition-colors space-y-2"
                >
                  {/* Row 1: Category Badge + Bold Title + Semantic Status Badge */}
                  <div className="flex flex-wrap items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MiroSidebarModuleBadge topic={spec.topic} color={task.moduleColor} />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-extrabold px-2 py-0.5 rounded bg-[var(--ds-paper-inset)] text-[var(--ds-bronze-dark)]">
                            {task.id}
                          </span>
                          <h3 className="text-[14.5px] font-extrabold text-[var(--ds-ink-primary)]">
                            {task.title}
                          </h3>
                        </div>
                        <p className="text-[12.5px] text-[var(--ds-ink-secondary)] mt-0.5">
                          {task.currentStepLabel}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <TactileSemanticBadge tone={spec.tone}>{spec.label}</TactileSemanticBadge>
                    </div>
                  </div>

                  {/* Row 2: Timestamp + Metadata Chips + Direct Contextual Action Buttons */}
                  <div className="pt-2 border-t border-[var(--ds-border-hairline)] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <TactileMetaChip label="Tài nguyên" value={task.targetResource} />
                      <TactileMetaChip label="Actor" value={task.actorAccount} highlight />
                      <TactileMetaChip label="Tiến độ" value={task.progressLabel} />
                      <span className="text-[11.5px] text-[var(--ds-ink-muted)] font-medium">
                        Cập nhật: {task.updatedAt}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {task.status === 'awaiting_approval' && linkedPendingApproval && (
                        <>
                          <TactileButton
                            variant="warm-bronze"
                            size="xs"
                            icon={<CheckCircle2 className="size-3.5" />}
                            onClick={() => approveRequest(linkedPendingApproval.id)}
                          >
                            Phê duyệt nhanh ({linkedPendingApproval.revision})
                          </TactileButton>
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            onClick={() => navigate('/approvals')}
                          >
                            Mở Cổng duyệt
                          </TactileButton>
                        </>
                      )}

                      {task.status === 'unknown_reconcile' && (
                        <>
                          <TactileButton
                            variant="primary-ink"
                            size="xs"
                            icon={<Eye className="size-3.5" />}
                            onClick={() => reconcilePublicationViaEye('pub-kans-threads-01')}
                          >
                            Đối soát REA-MẮT ngay
                          </TactileButton>
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            onClick={() => navigate('/publishing/pub-kans-threads-01')}
                          >
                            Chi tiết biên nhận
                          </TactileButton>
                        </>
                      )}

                      {task.status === 'partial' && (
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          icon={<Eye className="size-3.5" />}
                          onClick={() => navigate('/media-intelligence/analyses/ana-kans-01')}
                        >
                          Xem phân tích 2/5 Full & Residual Unknown
                        </TactileButton>
                      )}

                      {task.status === 'running' && (
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          icon={<Radio className="size-3.5" />}
                          onClick={() => navigate('/live')}
                        >
                          Giám sát trên Live Workspace
                        </TactileButton>
                      )}

                      <TactileButton
                        variant="ghost"
                        size="xs"
                        trailingIcon={<ArrowRight className="size-3.5" />}
                        onClick={() => navigate(`/tasks`)}
                      >
                        Chi tiết
                      </TactileButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* AREA 5: "Tiếp tục công việc." (Continue Previous Work) & "Kết quả & Bằng chứng gần đây." (Recent Results) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 7 cols: Continue Previous Work */}
          <section className="lg:col-span-7 ds-section-tray p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)]">
                  Câu hỏi 4 · Điểm nối mạch công việc
                </span>
                <h2
                  className="text-[20px] font-extrabold text-[var(--ds-ink-primary)]"
                  style={{ fontFamily: 'var(--ds-font-display)' }}
                >
                  Tiếp tục công việc trước đó.
                </h2>
              </div>
              <TactileMetaChip label="Ngữ cảnh" value={activeProject.code} highlight />
            </div>

            {/* Batch 00.1 — Data Honesty: BE/scenario trống (activeProject.id rỗng)
                → empty state trung thực, không render card dự án/research/studio mẫu. */}
            {!activeProject.id ? (
              <div className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-dashed border-[var(--ds-border-standard)] p-5 text-center space-y-1.5">
                <h3 className="text-[15px] font-extrabold text-[var(--ds-ink-primary)]">Chưa có dự án</h3>
                <p className="text-[12.5px] text-[var(--ds-ink-secondary)]">Backend chưa có dự án nào. Bật Demo Mode (?demo=1) để xem dữ liệu mẫu KANS 377.</p>
              </div>
            ) : (
            <div className="space-y-2.5">
              {/* 1. Active Project Card */}
              <div className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <TactileSemanticBadge tone="info">Dự án Đang mở</TactileSemanticBadge>
                    <h3 className="text-[14.5px] font-extrabold text-[var(--ds-ink-primary)]">
                      {activeProject.title}
                    </h3>
                  </div>
                  <p className="text-[12.5px] text-[var(--ds-ink-secondary)] line-clamp-2">
                    {activeProject.summary}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                    <TactileMetaChip label="Research" value={String(activeProject.stats.researchSessions)} />
                    <TactileMetaChip label="Assets" value={String(activeProject.stats.mediaAssets)} />
                    <TactileMetaChip label="Studio" value={String(activeProject.stats.studioProjects)} />
                  </div>
                </div>
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  trailingIcon={<ArrowRight className="size-3.5" />}
                  onClick={() => navigate(`/projects/${activeProject.id}`)}
                >
                  Mở Dự án
                </TactileButton>
              </div>

              {/* 2. KOL Research Session */}
              {primaryResearch ? (
              <div className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <TactileSemanticBadge tone="success">Level 2 Verified</TactileSemanticBadge>
                    <h3 className="text-[14.5px] font-extrabold text-[var(--ds-ink-primary)]">
                      {primaryResearch.title}
                    </h3>
                  </div>
                  <p className="text-[12.5px] text-[var(--ds-ink-secondary)]">
                    Đã phân tách 3 Findings (Observation / Inference / Hypothesis) & 2 phản chứng từ 15 video KOL.
                  </p>
                </div>
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  trailingIcon={<ArrowRight className="size-3.5" />}
                  onClick={() => navigate(`/research/${primaryResearch.id}`)}
                >
                  Mở Báo cáo
                </TactileButton>
              </div>
              ) : null}

              {/* 3. Studio Project in Stage 4-7 & Video Editor */}
              {primaryStudio ? (
              <div className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <TactileSemanticBadge tone="approval">
                      Giai đoạn {primaryStudio.activeStageNumber}/9 · {primaryStudio.revision}
                    </TactileSemanticBadge>
                    <h3 className="text-[14.5px] font-extrabold text-[var(--ds-ink-primary)]">
                      {primaryStudio.title}
                    </h3>
                  </div>
                  <p className="text-[12.5px] text-[var(--ds-ink-secondary)]">
                    Phương pháp: KOL Footage + Scientific Overlay · 16 shots · Timeline 5 tracks đã khóa Reference.
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    onClick={() => navigate(`/studio/projects/${primaryStudio.id}`)}
                  >
                    Studio 9 bước
                  </TactileButton>
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    icon={<Film className="size-3.5" />}
                    onClick={() => navigate('/editor')}
                  >
                    Mở Video Editor
                  </TactileButton>
                </div>
              </div>
              ) : null}
            </div>
            )}
          </section>

          {/* Right 5 cols: Recent Results & REA-MẮT Evidence */}
          <section className="lg:col-span-5 ds-section-tray p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)]">
                  Đầu ra & Nguồn thật
                </span>
                <h2
                  className="text-[20px] font-extrabold text-[var(--ds-ink-primary)]"
                  style={{ fontFamily: 'var(--ds-font-display)' }}
                >
                  Kết quả & Bằng chứng gần đây.
                </h2>
              </div>
              <TactileMetaChip label="SHA-256" value="Verified" highlight />
            </div>

            {/* Batch 00.1 — Data Honesty: artifact rỗng (sentinel id '') → empty state,
                không render card artifact mẫu. */}
            {!renderArtifact.id ? (
              <div className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-dashed border-[var(--ds-border-standard)] p-5 text-center space-y-1.5">
                <h3 className="text-[15px] font-extrabold text-[var(--ds-ink-primary)]">Chưa có kết quả</h3>
                <p className="text-[12.5px] text-[var(--ds-ink-secondary)]">Backend chưa có artifact render nào. Bật Demo Mode (?demo=1) để xem dữ liệu mẫu.</p>
              </div>
            ) : (
            <div className="space-y-2.5">
              {/* Render Artifact Card */}
              <div className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-[var(--ds-bronze-dark)]">
                      RENDER ARTIFACT · {renderArtifact.duration}
                    </span>
                    <h3 className="text-[14px] font-extrabold text-[var(--ds-ink-primary)]">
                      {renderArtifact.title}
                    </h3>
                  </div>
                  <TactileSemanticBadge tone="success">rev-4</TactileSemanticBadge>
                </div>
                <p className="text-[12px] font-mono text-[var(--ds-ink-muted)] truncate">
                  {renderArtifact.filename} · {renderArtifact.sha256.slice(0, 26)}…
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    icon={<Play className="size-3.5" />}
                    onClick={() => setArtifactViewerOpen(true, renderArtifact.id)}
                  >
                    Mở Artifact Viewer
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    onClick={() => navigate(`/library/assets/${renderArtifact.id}`)}
                  >
                    Xem trong Kho
                  </TactileButton>
                </div>
              </div>

              {/* REA-MẮT & REA-MEDIA Evidence Inspector Trigger Card */}
              <div className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3.5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-[var(--sem-info-fg)]">
                      REA-MẮT & REA-MEDIA · EPISTEMIC SPLIT
                    </span>
                    <h3 className="text-[14px] font-extrabold text-[var(--ds-ink-primary)]">
                      Biên bản 19 Shots (@kans.official.vn) & Eye Records Profile 20
                    </h3>
                  </div>
                  <TactileSemanticBadge tone="info">rea-eye</TactileSemanticBadge>
                </div>
                <p className="text-[12px] text-[var(--ds-ink-secondary)]">
                  Tách biệt rõ Observed (106s, giọng nữ 68.7%), Derived (Hook 3s đầu) và Residual Unknown (3 video audio-only).
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <TactileButton
                    variant="primary-ink"
                    size="xs"
                    icon={<Eye className="size-3.5" />}
                    onClick={() => setEvidenceInspectorOpen(true, 'ana-kans-01')}
                  >
                    Thanh tra Bằng chứng REA
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    onClick={() => navigate('/publishing/pub-kans-threads-01')}
                  >
                    Đối soát Threads (#377901)
                  </TactileButton>
                </div>
              </div>
            </div>
            )}
          </section>
        </div>

        {/* AREA 6: System & Capability Readiness Overview (Honest runtime bridge, Profile 20, Media Intel status; NO fake revenue/AI charts) */}
        <section className="ds-tactile-card p-5 bg-[var(--ds-surface-clean)] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <MiroSidebarModuleBadge topic="runtime" color="mint" />
              <div>
                <h2
                  className="text-[19px] font-extrabold text-[var(--ds-ink-primary)]"
                  style={{ fontFamily: 'var(--ds-font-display)' }}
                >
                  Trạng thái Sẵn sàng Hệ thống & Năng lực Thực thi (Capability Readiness).
                </h2>
                <p className="text-[12.5px] text-[var(--ds-ink-secondary)]">
                  Báo cáo trung thực từ Capability Doctor — Không hiển thị biểu đồ doanh thu giả hoặc tỷ lệ AI thành công ảo.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <TactileMetaChip
                label="Composite Capabilities"
                value={`${compositeCapabilities.filter((c) => c.status === 'Verified').length}/${compositeCapabilities.length} Verified`}
                highlight
              />
              <TactileButton
                variant="tactile-pill"
                size="xs"
                icon={<Wrench className="size-3.5" />}
                onClick={() => navigate('/system')}
              >
                Mở Capability Center (/system)
              </TactileButton>
            </div>
          </div>

          {/* 3 Primary Runtime Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {/* 1. Local Runtime Bridge & Browser Gateway */}
            <div className="rounded-[14px] bg-[var(--ds-surface-cream)] border border-[var(--ds-border-standard)] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-extrabold text-[var(--ds-ink-primary)]">
                  1. Browser Gateway & REA-MẮT
                </span>
                <TactileSemanticBadge tone="success">Online · 18767</TactileSemanticBadge>
              </div>
              <p className="text-[12px] font-mono text-[var(--ds-ink-secondary)]">
                Adapter: miro/browser/gateway.py
              </p>
              <p className="text-[12px] text-[var(--ds-ink-secondary)]">
                Mọi thao tác READ qua <code className="font-mono font-bold">read_via_eye</code>, WRITE qua <code className="font-mono font-bold">write_via_adapter</code>. Chặn cứng gọi trực tiếp ngoài Gateway.
              </p>
            </div>

            {/* 2. Chrome Profile 20 Lease Status */}
            <div className="rounded-[14px] bg-[var(--ds-surface-cream)] border border-[var(--ds-border-standard)] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-extrabold text-[var(--ds-ink-primary)]">
                  2. {profile20.name.split(' (')[0]}
                </span>
                <TactileSemanticBadge tone="info">
                  {profile20.tabs.length} Tabs · Lease Active
                </TactileSemanticBadge>
              </div>
              <p className="text-[12px] font-mono text-[var(--ds-ink-secondary)]">
                Flag: {profile20.chromeDir}
              </p>
              <p className="text-[12px] text-[var(--ds-ink-secondary)]">
                Đã xác minh Actor <code className="font-mono font-bold">@haodaojrk5</code> (TikTok) và <code className="font-mono font-bold">@kemkhongta</code> (Threads). Giữ nguyên cửa sổ người dùng.
              </p>
            </div>

            {/* 3. Media Intelligence (Honest Partial Gap Warning) */}
            <div className="rounded-[14px] bg-[var(--sem-warning-bg)] border border-[var(--sem-warning-border)] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-extrabold text-[var(--sem-warning-fg)]">
                  3. Media Intel (miro/media_intel)
                </span>
                <TactileSemanticBadge tone="warning">PARTIAL · Gap Detected</TactileSemanticBadge>
              </div>
              <p className="text-[12px] font-mono text-[var(--sem-warning-fg)]">
                Visual Shot Cut + OCR + Demucs: ĐẠT (Level 2)
              </p>
              <p className="text-[12px] text-[var(--sem-warning-fg)]">
                <strong>Cảnh báo Blocker trung thực:</strong> Thiếu gói <code className="font-mono font-bold">sherpa-onnx-zipformer-vi</code> local nên 3 video phụ chỉ ở mức Level 1 (Audio-only).
              </p>
            </div>
          </div>

          {/* Compact Capability Group Checklist */}
          <div className="pt-2 border-t border-[var(--ds-border-hairline)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {capabilityGroups.map((cap) => {
              const toneMap: Record<typeof cap.status, SemanticBadgeTone> = {
                Available: 'success',
                Partial: 'warning',
                Conditional: 'approval',
                Blocked: 'blocked',
                Unverified: 'unknown',
                Planned: 'neutral',
              };
              return (
                <div
                  key={cap.id}
                  onClick={() => navigate('/system')}
                  className="rounded-[12px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-hairline)] px-3 py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-[var(--ds-surface-cream)]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] font-extrabold text-[var(--ds-bronze-dark)]">
                        {cap.code}
                      </span>
                      <span className="text-[12.5px] font-bold text-[var(--ds-ink-primary)] truncate">
                        {cap.title}
                      </span>
                    </div>
                    <p className="text-[11px] font-mono text-[var(--ds-ink-muted)] truncate">
                      {cap.doctorCheck}
                    </p>
                  </div>
                  <TactileSemanticBadge tone={toneMap[cap.status]}>{cap.status}</TactileSemanticBadge>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
