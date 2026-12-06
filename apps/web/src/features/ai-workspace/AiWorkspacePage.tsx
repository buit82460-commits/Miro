"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  AlertTriangle,
  ArrowRight,
  ChevronDown,
  Eye,
  Film,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Paperclip,
  Pin,
  Play,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  User,
} from 'lucide-react';
import { AppShell } from '@/components/miro-layout/AppShell';
import {
  useMiroScenario,
  isScenarioDemoEnabled,
  type ConversationTimelineItem,
  type ExecutionStrategyId,
} from '@/lib/scenario/kans377-scenario';
import {
  resolveAutoStrategyId,
  useWorkspaceRuntime,
} from '@/hooks/data/useWorkspaceRuntime';
import { RuntimeService } from '@/lib/services/runtime.service';
import { BeConversationPanel } from '@/features/ai-workspace/BeConversationPanel';
import { useIdemKey } from '@/lib/api/idempotency';
import {
  ExecutionStrategyCard,
  FourDimStateBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';
import {
  MiroApprovalGateCard,
  MiroEvidenceCard,
  MiroPlanCardDemo,
} from '@/features/design-system/components/MiroDomainComponents';
import { MiroSidebarModuleBadge } from '@/features/design-system/assets/MiroIllustrations';

const QUICK_COMPOSER_CHIPS = [
  'Nghiên cứu 10 video KANS 377',
  'Phân tích shot & transcript video KOL',
  'Chuyển findings sang kịch bản Studio',
  'Kiểm tra đối soát bài đăng Threads UNKNOWN',
];

const MODEL_OPTIONS = [
  'Miro Core · Plan-Act v3',
  'Miro Deep Research · Epistemic E02',
  'Miro Studio Planner · 9-Stage',
  'Miro Safety Guard · REA-MẮT Reconciler',
];

type InspectorTabId = 'plan' | 'strategy' | 'context' | 'resources' | 'artifacts' | 'evidence';

export interface AiWorkspacePageProps {
  initialConversationId?: string;
}

function DeveloperToolsPanel() {
  return (
    <div className="mt-2 space-y-2">
      <FourDimStateBar
        screenTitle="AI Workspace (/workspace)"
        maturity="Verified"
        track="Track A"
        compact
      />
    </div>
  );
}

export function AiWorkspacePage({ initialConversationId }: AiWorkspacePageProps = {}) {
  const navigate = useNavigate();
  const {
    activeProject,
    projects,
    setActiveProjectId,
    conversations,
    executionStrategies,
    tasks,
    approvals,
    assets,
    publications,
    setResourcePickerOpen,
    setArtifactViewerOpen,
    setEvidenceInspectorOpen,
    triggerQuickPromptTask,
    approveRequest,
    rejectRequest,
    reconcilePublicationViaEye,
    ownershipStatus,
    stopPhase,
  } = useMiroScenario();

  // Left & Right Collapsible Panels — Inspector mặc định ĐÓNG (Progressive Disclosure)
  const [leftPanelOpen, setLeftPanelOpen] = useState(true);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [inspectorTab, setInspectorTab] = useState<InspectorTabId>('strategy');
  // F-TAB-01: sync inspector tab từ URL sau mount (tránh hydration mismatch) +
  // ghi lại URL khi đổi tab để reload/deep-link giữ đúng.
  const INSPECTOR_TABS: InspectorTabId[] = ['plan', 'strategy', 'context', 'resources', 'artifacts', 'evidence'];
  React.useEffect(() => {
    const t = new URLSearchParams(window.location.search).get('inspector') as InspectorTabId | null;
    if (t && INSPECTOR_TABS.includes(t)) setInspectorTab(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Resizable navigation (240–280px) & inspector (320–380px)
  const [navWidth, setNavWidth] = useState(264);
  const [inspectorWidth] = useState(344);

  // Developer Tools / Debug Mode — 4-Dim State + simulation chỉ sống ở đây
  const [debugMode, setDebugMode] = useState(false);
  // Project Context compact selector + expandable popover
  const [contextOpen, setContextOpen] = useState(false);

  // Conversation selection & pinning
  const [selectedConvId, setSelectedConvId] = useState<string>(
    initialConversationId || conversations[0]?.id || 'conv-kans-main'
  );
  const [convSearch, setConvSearch] = useState('');
  const [pinnedConvIds, setPinnedConvIds] = useState<string[]>(['conv-kans-main']);
  const [customConversations, setCustomConversations] = useState<
    { id: string; projectId: string; title: string; updatedAt: string }[]
  >([]);

  // Local extra timeline messages per conversation for instant interactive chatting
  const [localTimelineMap, setLocalTimelineMap] = useState<
    Record<string, ConversationTimelineItem[]>
  >({});

  // Execution Strategy Selector State
  // Auto = heuristic FE (resolveAutoStrategyId) dựa trên availability thật
  // (BE online + tab Bridge LIVE). Không phải Backend Strategy Engine.
  const [strategyMode, setStrategyMode] = useState<'auto' | 'manual'>('auto');
  const [selectedStrategyId, setSelectedStrategyId] = useState<ExecutionStrategyId>('hybrid');
  const [showStrategyComparison, setShowStrategyComparison] = useState(false);

  // Runtime thật (read-only): GET /health + GET /tasks/runtime/status +
  // GET /platforms. BE offline -> hiển thị demo local, không fake availability.
  const workspaceRuntime = useWorkspaceRuntime(8000);
  const [beSubmitState, setBeSubmitState] = useState<
    'idle' | 'submitting' | 'submitted' | 'error' | 'unavailable'
  >('idle');
  const [beSubmitNote, setBeSubmitNote] = useState<string>('');
  // WP-B.1 Workspace Idempotency: 1 key mỗi "ý định submit" — giữ tới success rồi rotate.
  // Chống double-click tạo task trùng (BE dedupe theo request_id fingerprint).
  const wsIdem = useIdemKey('ws');

  const autoResolution = useMemo(
    () =>
      resolveAutoStrategyId({
        beOnline: workspaceRuntime.beOnline,
        bridgeTabCount: workspaceRuntime.bridgeTabCount,
      }),
    [workspaceRuntime.beOnline, workspaceRuntime.bridgeTabCount]
  );
  const effectiveStrategyId: ExecutionStrategyId =
    strategyMode === 'auto' ? autoResolution.strategyId : selectedStrategyId;

  // Composer State
  const [composerText, setComposerText] = useState('');
  const [selectedModel, setSelectedModel] = useState(MODEL_OPTIONS[0]);

  // Active Conversation resolution
  const activeConversation = useMemo(() => {
    const found = conversations.find((c) => c.id === selectedConvId);
    if (found) return found;
    const custom = customConversations.find((c) => c.id === selectedConvId);
    if (custom) {
      return {
        id: custom.id,
        projectId: custom.projectId,
        title: custom.title,
        updatedAt: custom.updatedAt,
        activeStrategyId: selectedStrategyId,
        modelName: selectedModel,
        attachedAssetIds: ['ast-kans-kol-01', 'ast-kans-render-v2'],
        timeline: [],
      };
    }
    return conversations[0];
  }, [conversations, customConversations, selectedConvId, selectedStrategyId, selectedModel]);

  const combinedTimeline = useMemo(() => {
    const base = activeConversation?.timeline ?? [];
    const extra = localTimelineMap[activeConversation?.id ?? ''] ?? [];
    return [...base, ...extra];
  }, [activeConversation, localTimelineMap]);

  const currentStrategy = useMemo(
    () =>
      executionStrategies.find((s) => s.id === effectiveStrategyId) ??
      executionStrategies.find((s) => s.id === activeConversation?.activeStrategyId) ??
      executionStrategies[3],
    [executionStrategies, effectiveStrategyId, activeConversation]
  );

  const attachedAssets = useMemo(
    () =>
      assets.filter((a) =>
        (activeConversation?.attachedAssetIds ?? ['ast-kans-kol-01', 'ast-kans-render-v2']).includes(
          a.id
        )
      ),
    [assets, activeConversation]
  );

  const projectTasks = useMemo(
    () => tasks.filter((t) => t.projectId === activeProject.id),
    [tasks, activeProject.id]
  );

  const pendingTiktokApproval = approvals.find((a) => a.id === 'appr-kans-tiktok-01');
  const unknownThreadsPub = publications.find((p) => p.id === 'pub-kans-threads-01');

  // Batch 00.1 — Data Honesty: hiển thị trống trung thực khi BE/scenario rỗng.
  // Không tự bịa hội thoại, dự án, task — số liệu 0 là thật (BE trống).
  const hasProjects = projects.length > 0;
  const hasConversations = conversations.length > 0 || customConversations.length > 0;

  // Ownership banner chỉ hiện khi có execution liên quan (takeover / stop / unknown / pending gate)
  const pendingApprovalsCount = approvals.filter((a) => a.status === 'pending').length;
  const unknownPubsCount = publications.filter((p) => p.status === 'UNKNOWN').length;
  const activeWorkspaceRuns = useMemo(
    () =>
      projectTasks.filter((t) =>
        ['running', 'cancel_requested', 'awaiting_approval', 'unknown_reconcile', 'partial'].includes(t.status)
      ),
    [projectTasks]
  );
  const showOwnershipBanner =
    ownershipStatus !== 'agent_owns_execution' ||
    stopPhase !== 'running' ||
    pendingApprovalsCount > 0 ||
    unknownPubsCount > 0 ||
    activeWorkspaceRuns.length > 0;

  // Quick Suggestions chỉ khi hội thoại trống hoặc có gợi ý phù hợp
  const showQuickSuggestions = combinedTimeline.length === 0;

  const togglePinConversation = (id: string) => {
    setPinnedConvIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  };

  const handleCreateNewConversation = () => {
    const newId = `conv-kans-${Date.now().toString().slice(-4)}`;
    const newConv = {
      id: newId,
      projectId: activeProject.id,
      title: `Phiên điều phối mới (${activeProject.code}) #${customConversations.length + 4}`,
      updatedAt: 'Vừa xong',
    };
    setCustomConversations((prev) => [newConv, ...prev]);
    setSelectedConvId(newId);
    setLocalTimelineMap((prev) => ({
      ...prev,
      [newId]: [
        {
          id: `tl-init-${Date.now()}`,
          kind: 'strategy',
          timestamp: 'Vừa xong',
          title: `Khởi tạo phiên điều phối với chiến lược ${currentStrategy.viName}`,
          content: currentStrategy.rationale,
          meta: `Strategy: ${currentStrategy.id} · Ngữ cảnh: ${activeProject.code}`,
          statusTone: 'info',
          strategyId: currentStrategy.id,
        },
      ],
    }));
  };

  const handleSendMessage = (overridePrompt?: string) => {
    const text = (overridePrompt ?? composerText).trim();
    if (!text) return;

    // Batch 00.1 — Data Honesty: không có hội thoại thật thì không tự bịa.
    // Hướng dẫn bật Demo Mode hoặc tạo hội thoại local rõ ràng.
    if (!activeConversation) {
      setBeSubmitNote('Chưa có hội thoại — BE trống. Tạo hội thoại mới (local) hoặc bật Demo Mode (?demo=1) để xem dữ liệu mẫu.');
      return;
    }
    const convId = activeConversation.id;
    // Demo local: luôn tạo task scenario để timeline phản hồi tức thì.
    // F-DUALID-01: gắn nhãn "Demo local" rõ để không nhầm với BE task thật.
    const createdTaskId = triggerQuickPromptTask(text, effectiveStrategyId);

    // BE thật (đủ điều kiện mới gửi): BE online mới POST /tasks.
    // Thiếu BE -> giữ demo local, hiển thị rõ "chưa gửi BE".
    // WP-B.1: guard double-submit (submitting) + idem key ổn định tới success rồi rotate.
    if (workspaceRuntime.beOnline) {
      if (beSubmitState === 'submitting') return;
      setBeSubmitState('submitting');
      setBeSubmitNote('');
      RuntimeService.create({
        request_id: wsIdem.current(),
        message: text.slice(0, 4000),
        videos: [{ title: text.slice(0, 100), project_id: activeProject.id }],
        description: `AI Workspace · strategy=${effectiveStrategyId} (heuristic FE)`,
        tags: ['ai-workspace', effectiveStrategyId],
        language: 'vi',
      }).then(
        async (rec) => {
          wsIdem.rotate();
          setBeSubmitState('submitted');
          // Đọc lại actual state + events từ BE — không hiển thị fixture như kết quả task thật.
          let stateLine = `status=${rec.status}`;
          let eventsLine = '';
          try {
            const [detail, evts] = await Promise.all([
              RuntimeService.get(rec.id),
              RuntimeService.events(rec.id).catch(() => []),
            ]);
            const errCode =
              detail.error && typeof detail.error === 'object'
                ? String((detail.error as { code?: string }).code ?? 'ERROR')
                : '';
            stateLine = `status=${String(detail.status)}${errCode ? ` · ${errCode}` : ''}`;
            const types = (evts as { type: string }[]).map((e) => e.type);
            if (types.length) eventsLine = ` · ${types.length} events (${types.slice(-3).join(' → ')})`;
          } catch {
            stateLine = `status=${String(rec.status)} (không đọc được detail/events)`;
          }
          setBeSubmitNote(
            `BE task ${rec.id} · ${stateLine}${eventsLine}. Xem tại /tasks/${rec.id}.`
          );
          const beItem: ConversationTimelineItem = {
            id: `tl-be-${rec.id}`,
            kind: 'tool_result',
            timestamp: 'Vừa xong',
            title: `BE task thật ${rec.id}`,
            content: `Đã tạo trên Backend · ${stateLine}${eventsLine}. Task thật — tách biệt fixture demo local ${createdTaskId}.`,
            meta: `request_id=${String(rec.request_id)} · Task ID: ${rec.id}`,
            statusTone: 'success',
            linkedEntityId: rec.id,
            linkedRoute: `/tasks/${rec.id}`,
          };
          setLocalTimelineMap((prev) => ({
            ...prev,
            [convId]: [...(prev[convId] ?? []), beItem],
          }));
        },
        (e: unknown) => {
          // Fail-closed: BE lỗi -> giữ demo local, không tự retry, không fake kết quả.
          setBeSubmitState('error');
          setBeSubmitNote(`Gửi BE thất bại (${e instanceof Error ? e.message : 'unknown'}) — giữ demo local ${createdTaskId}, không retry tự động.`);
        }
      );
    } else {
      setBeSubmitState('unavailable');
      setBeSubmitNote('BE offline — chỉ tạo task demo local, chưa gửi BE. Bật BE để submit thật.');
    }

    // If non-first conversation is selected, also append local interactive messages so user sees immediate chat response
    if (convId !== conversations[0]?.id) {
      const nowItems: ConversationTimelineItem[] = [
        {
          id: `tl-local-u-${Date.now()}`,
          kind: 'user',
          timestamp: 'Vừa xong',
          content: text,
        },
        {
          id: `tl-local-s-${Date.now() + 1}`,
          kind: 'strategy',
          timestamp: 'Vừa xong',
          title: `Áp dụng ${currentStrategy.viName}`,
          content: `Đã liên kết với tác vụ ${createdTaskId} (Quan hệ Conversation ↔ Task N:M). Không rò rỉ chain-of-thought nội bộ.`,
          meta: `Task ID: ${createdTaskId} · ${selectedModel}`,
          statusTone: 'info',
          linkedEntityId: createdTaskId,
          linkedRoute: '/tasks',
          strategyId: effectiveStrategyId,
        },
      ];
      setLocalTimelineMap((prev) => ({
        ...prev,
        [convId]: [...(prev[convId] ?? []), ...nowItems],
      }));
    }

    setComposerText('');
  };

  const allConversationsList = useMemo(() => {
    const merged = [
      ...conversations.map((c) => ({
        id: c.id,
        projectId: c.projectId,
        title: c.title,
        updatedAt: c.updatedAt,
        msgCount: c.timeline.length + (localTimelineMap[c.id]?.length ?? 0),
        artifactCount: c.attachedAssetIds.length,
      })),
      ...customConversations.map((c) => ({
        id: c.id,
        projectId: c.projectId,
        title: c.title,
        updatedAt: c.updatedAt,
        msgCount: localTimelineMap[c.id]?.length ?? 1,
        artifactCount: 2,
      })),
    ];

    return merged.filter(
      (c) =>
        !convSearch.trim() ||
        c.title.toLowerCase().includes(convSearch.toLowerCase()) ||
        c.id.toLowerCase().includes(convSearch.toLowerCase())
    );
  }, [conversations, customConversations, localTimelineMap, convSearch]);

  return (
    <AppShell>
      <div className="flex flex-col h-full w-full overflow-hidden">
        {/* Calm header: title + compact Project Context selector + Demo/Debug toggle */}
        <div className="shrink-0 px-4 py-2 border-b border-[var(--ds-border-standard)] bg-[var(--ds-paper-canvas)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <TactileButton
                variant="tactile-pill"
                size="xs"
                icon={leftPanelOpen ? <PanelLeftClose className="size-3.5" /> : <PanelLeftOpen className="size-3.5" />}
                onClick={() => setLeftPanelOpen((v) => !v)}
              >
                {leftPanelOpen ? 'Ẩn điều hướng' : 'Hiện điều hướng'}
              </TactileButton>

              <span className="text-[14px] font-extrabold text-[var(--ds-ink-primary)] truncate">
                AI Workspace
              </span>
              <TactileMetaChip label="Quan hệ" value="Conversation ↔ Task (N:M)" highlight />

              {/* Project Context — compact selector + expandable popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setContextOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--ds-surface-cream)] border border-[var(--ds-border-standard)] text-[12px] font-bold text-[var(--ds-ink-primary)] cursor-pointer hover:bg-[var(--ds-paper-inset)]"
                  aria-expanded={contextOpen}
                >
                  <span className="font-mono">{activeProject.code}</span>
                  <span className="max-w-[180px] truncate font-medium">{activeProject.title.split(' — ')[0]}</span>
                  <ChevronDown className="size-3.5" />
                </button>
                {contextOpen && (
                  <div className="absolute z-20 top-full mt-1.5 left-0 w-[300px] rounded-[14px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-lg p-2 space-y-1">
                    {projects.map((proj) => (
                      <button
                        key={proj.id}
                        type="button"
                        onClick={() => {
                          setActiveProjectId(proj.id);
                          setContextOpen(false);
                        }}
                        className={`w-full text-left px-2.5 py-2 rounded-lg text-[12.5px] cursor-pointer ${
                          proj.id === activeProject.id
                            ? 'bg-[var(--ds-paper-inset)] font-extrabold text-[var(--ds-ink-primary)]'
                            : 'text-[var(--ds-ink-secondary)] hover:bg-[var(--ds-surface-cream)]'
                        }`}
                      >
                        <span className="font-mono font-bold">{proj.code}</span>
                        {' · '}
                        {proj.title}
                      </button>
                    ))}
                    <div className="px-2.5 py-1.5 flex flex-wrap gap-1.5 border-t border-[var(--ds-border-hairline)]">
                      <TactileMetaChip label="Research" value={String(activeProject.stats.researchSessions)} />
                      <TactileMetaChip label="Assets" value={String(activeProject.stats.mediaAssets)} />
                      <TactileMetaChip label="Approvals" value={String(activeProject.stats.pendingApprovals)} highlight={activeProject.stats.pendingApprovals > 0} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--ds-paper-inset)] border border-[var(--ds-border-standard)] text-[11px] font-bold text-[var(--ds-ink-secondary)]">
                Demo
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={debugMode}
                onClick={() => setDebugMode((v) => !v)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                  debugMode
                    ? 'bg-[var(--ds-ink-primary)] text-[var(--ds-surface-clean)] border-[var(--ds-ink-primary)]'
                    : 'bg-[var(--ds-surface-clean)] text-[var(--ds-ink-secondary)] border-[var(--ds-border-standard)]'
                }`}
              >
                Developer Tools{debugMode ? ' · Bật' : ' · Tắt'}
              </button>
              <TactileButton
                variant="tactile-pill"
                size="xs"
                icon={rightPanelOpen ? <PanelRightClose className="size-3.5" /> : <PanelRightOpen className="size-3.5" />}
                onClick={() => setRightPanelOpen((v) => !v)}
              >
                {rightPanelOpen ? 'Đóng Inspector' : 'Mở Inspector'}
              </TactileButton>
            </div>
          </div>

          {/* Developer Tools / Debug Mode: 4-Dim + simulation chỉ sống ở đây */}
          {debugMode && (
            <DeveloperToolsPanel />
          )}

          {/* Ownership banner — chỉ khi có execution liên quan */}
          {showOwnershipBanner && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--ds-paper-inset)] border border-[var(--ds-border-standard)] px-3 py-1.5 text-[12px]">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-[var(--ds-ink-primary)]">Đang thực thi:</span>
                {activeWorkspaceRuns.length > 0 && (
                  <TactileMetaChip label="Tasks" value={`${activeWorkspaceRuns.length} đang chạy`} highlight />
                )}
                {unknownPubsCount > 0 && (
                  <span className="font-bold text-[var(--sem-warning-fg)]">{unknownPubsCount} bài UNKNOWN chờ đối soát</span>
                )}
                {pendingApprovalsCount > 0 && (
                  <TactileButton variant="warm-bronze" size="xs" onClick={() => navigate('/approvals')}>
                    Duyệt Write Gate ({pendingApprovalsCount})
                  </TactileButton>
                )}
                {ownershipStatus !== 'agent_owns_execution' && (
                  <TactileMetaChip label="Quyền điều khiển" value={ownershipStatus} highlight />
                )}
                {stopPhase !== 'running' && (
                  <TactileMetaChip label="Worker" value={stopPhase} highlight />
                )}
              </div>
              <TactileButton variant="tactile-pill" size="xs" onClick={() => navigate('/tasks')}>
                Mở Tasks
              </TactileButton>
            </div>
          )}
        </div>

        {/* 3-ZONE FLEXIBLE WORKSPACE BODY */}
        <div className="flex-1 min-h-0 flex overflow-hidden">
          {/* =================================================================
              ZONE 1 (LEFT): CONVERSATION NAVIGATION & N:M TASK RELATION
              ================================================================= */}
          {leftPanelOpen && (
            <aside
              style={{ width: navWidth }}
              className="min-w-[240px] max-w-[280px] shrink-0 h-full bg-[var(--ds-paper-sidebar)] border-r-[1.5px] border-[var(--ds-border-standard)] flex overflow-hidden"
            >
              <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
              <div className="p-3 space-y-2.5 border-b border-[var(--ds-border-hairline)]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-extrabold text-[var(--ds-ink-primary)]">
                    Hội thoại
                  </span>
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    icon={<MessageSquarePlus className="size-3.5" />}
                    onClick={handleCreateNewConversation}
                  >
                    Mới
                  </TactileButton>
                </div>

                <TactileInput
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                  clearable
                  onClear={() => setConvSearch('')}
                  icon={<Search className="size-3.5" />}
                  placeholder="Tìm hội thoại..."
                  className="h-8 text-[12.5px]"
                />
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-2.5 space-y-4">
                {/* Group by Project */}
                {projects.map((proj) => {
                  const projConvs = allConversationsList.filter((c) => c.projectId === proj.id);
                  if (projConvs.length === 0) return null;

                  return (
                    <div key={proj.id} className="space-y-1.5">
                      <div className="flex items-center justify-between px-1.5">
                        <button
                          type="button"
                          onClick={() => setActiveProjectId(proj.id)}
                          className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)] hover:underline cursor-pointer"
                        >
                          {proj.code} · {proj.title.split(' — ')[0]}
                        </button>
                        <span className="text-[10.5px] font-bold text-[var(--ds-ink-muted)]">
                          {projConvs.length} phiên
                        </span>
                      </div>

                      <div className="space-y-1">
                        {projConvs.map((conv) => {
                          const isSelected = conv.id === activeConversation?.id;
                          const isPinned = pinnedConvIds.includes(conv.id);

                          return (
                            <div
                              key={conv.id}
                              onClick={() => {
                                setSelectedConvId(conv.id);
                                setActiveProjectId(conv.projectId);
                              }}
                              className={`group rounded-xl px-2.5 py-2 border transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--ds-surface-clean)] border-[var(--ds-bronze-dark)] shadow-[0_2px_0_var(--ds-bronze-dark)]'
                                  : 'bg-transparent border-transparent hover:bg-[var(--ds-surface-clean)] hover:border-[var(--ds-border-hairline)]'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <p className="text-[12.5px] font-bold text-[var(--ds-ink-primary)] leading-snug truncate">
                                  {conv.title}
                                </p>
                                <button
                                  type="button"
                                  title={isPinned ? 'Bỏ ghim' : 'Ghim hội thoại'}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    togglePinConversation(conv.id);
                                  }}
                                  className={`p-1 rounded-md shrink-0 cursor-pointer ${
                                    isPinned
                                      ? 'text-[var(--ds-bronze-dark)]'
                                      : 'text-[var(--ds-ink-muted)] opacity-0 group-hover:opacity-100 hover:opacity-100 hover:text-[var(--ds-ink-primary)]'
                                  }`}
                                >
                                  <Pin className="size-3" />
                                </button>
                              </div>

                              <div className="flex items-center justify-between text-[11px] text-[var(--ds-ink-muted)]">
                                <span>{conv.updatedAt}</span>
                                <span className="font-medium">
                                  {conv.msgCount} tin · {conv.artifactCount} tệp
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* N:M Conversation <-> Task Architectural Rule & Workflow/Schedule Tasks */}
                <div className="rounded-[14px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-standard)] p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase text-[var(--ds-bronze-dark)]">
                      Quy tắc Kiến trúc N:M
                    </span>
                    <TactileMetaChip label="Tasks" value={String(projectTasks.length)} highlight />
                  </div>
                  <p className="text-[11.5px] text-[var(--ds-ink-secondary)] leading-snug">
                    <strong>Quan hệ Conversation ↔ Task là N:M:</strong> Không ép mọi tin nhắn chat thành Task; một hội thoại có thể điều phối nhiều Task, và các Task từ <strong>Workflow / Schedule Day-plan</strong> cũng gắn trực tiếp vào Project.
                  </p>

                  <div className="space-y-1.5 pt-1">
                    {projectTasks.slice(0, 3).map((t) => (
                      <div
                        key={t.id}
                        onClick={() => navigate('/tasks')}
                        className="rounded-lg bg-[var(--ds-surface-clean)] border border-[var(--ds-border-hairline)] p-2 text-[11px] cursor-pointer hover:bg-[var(--ds-surface-cream)] space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-extrabold text-[var(--ds-bronze-dark)]">
                            {t.id}
                          </span>
                          <span className="font-bold text-[var(--ds-ink-muted)]">
                            {t.runs[0]?.triggeredBy?.includes('Schedule') ? 'Từ Schedule' : 'Từ Workspace'}
                          </span>
                        </div>
                        <p className="font-bold text-[var(--ds-ink-primary)] truncate">{t.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              </div>
              {/* Resize handle 240–280px */}
              <div
                role="separator"
                aria-orientation="vertical"
                aria-label="Đổi rộng điều hướng"
                onMouseDown={(e) => {
                  e.preventDefault();
                  const startX = e.clientX;
                  const startW = navWidth;
                  const onMove = (ev: MouseEvent) => {
                    setNavWidth(Math.min(280, Math.max(240, startW + ev.clientX - startX)));
                  };
                  const onUp = () => {
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onUp);
                  };
                  window.addEventListener('mousemove', onMove);
                  window.addEventListener('mouseup', onUp);
                }}
                className="w-1.5 shrink-0 cursor-col-resize hover:bg-[var(--ds-bronze-base)]/40"
              />
            </aside>
          )}

          {/* =================================================================
              ZONE 2 (CENTER): MAIN CONVERSATION TIMELINE & SMART COMPOSER
              ================================================================= */}
          <div className="flex-1 min-w-0 h-full flex flex-col overflow-hidden bg-[var(--ds-paper-canvas)]">
            {/* Execution Strategy — mặc định gọn Auto + popover chi tiết 5 strategies */}
            <div className="shrink-0 px-4 py-2 bg-[var(--ds-surface-cream)] border-b border-[var(--ds-border-standard)]">
              <div className="relative flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowStrategyComparison((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--ds-ink-primary)] text-[var(--ds-surface-clean)] text-[11px] font-extrabold cursor-pointer"
                  aria-expanded={showStrategyComparison}
                >
                  <Sparkles className="size-3" />
                  <span>{strategyMode === 'auto' ? 'Auto' : 'Manual'} · {currentStrategy.viName}</span>
                  <ChevronDown className="size-3.5" />
                </button>
                <TactileSemanticBadge tone={workspaceRuntime.beOnline ? 'success' : 'neutral'}>
                  {workspaceRuntime.beOnline ? `BE online · ${workspaceRuntime.bridgeTabCount} tab LIVE` : 'BE offline · demo local'}
                </TactileSemanticBadge>
                <TactileMetaChip
                  label="Auto heuristic (FE)"
                  value={strategyMode === 'auto' ? autoResolution.reason : 'Manual — người dùng chọn tay'}
                />
                <TactileMetaChip label="Chi phí" value={currentStrategy.estimatedCost} />
                {workspaceRuntime.platformCount > 0 && (
                  <TactileMetaChip
                    label="Platforms BE"
                    value={`${workspaceRuntime.platformCount} (${workspaceRuntime.platformIds.slice(0, 4).join(', ')})`}
                  />
                )}
                {workspaceRuntime.error && (
                  <span className="text-[11px] font-bold text-[var(--ds-ink-muted)]">
                    {workspaceRuntime.error}
                  </span>
                )}

                {showStrategyComparison && (
                  <div className="absolute z-20 top-full mt-1.5 left-0 w-[min(720px,90vw)] rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-lg p-3">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto">
                      {executionStrategies.map((st) => (
                        <ExecutionStrategyCard
                          key={st.id}
                          strategy={st}
                          selected={st.id === currentStrategy.id}
                          onSelect={(id) => {
                            setSelectedStrategyId(id);
                            setStrategyMode('manual');
                            setShowStrategyComparison(false);
                          }}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Conversation Timeline Stream */}
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-4">
              {/* Slice 05 — hội thoại BE-thật (SSE replay after_seq). Demo/fixture cũ giữ bên dưới. */}
              <BeConversationPanel />
              {/* Demo Mode banner — chỉ hiện khi demo bật tường minh.
                  Demo tắt (mặc định): timeline trống trung thực, không gắn nhãn demo sai. */}
              {isScenarioDemoEnabled() && (
              <div
                role="note"
                className="px-3 py-2 rounded-xl bg-[var(--sem-warning-bg)] border border-[var(--sem-warning-border)] text-[12px] text-[var(--sem-warning-fg)]"
              >
                Chế độ Demo — hội thoại KANS 377 là kịch bản mẫu (fixture local). Backend chưa có
                Conversation API nên timeline chưa phản ánh execution thật. Runtime thật (BE
                online/offline, platforms, tasks) hiển thị ở banner phía trên.
              </div>
              )}
              {/* Epistemic & No Private Chain-of-Thought Notice */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[var(--ds-paper-inset)] border border-[var(--ds-border-standard)] text-[11.5px] text-[var(--ds-ink-secondary)]">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-3.5 text-[var(--sem-success-fg)] shrink-0" />
                  <span>
                    <strong>Kỷ luật Hiển thị Nhận thức:</strong> Chỉ hiển thị Rationale chiến lược, Kế hoạch (Plan), Trạng thái thực thi và Bằng chứng REA-MẮT/REA-MEDIA (Không hiển thị private chain-of-thought).
                  </span>
                </div>
                <span className="font-mono font-bold text-[var(--ds-bronze-dark)]">
                  {activeConversation?.id}
                </span>
              </div>

              {/* Render each timeline item by kind */}
              {combinedTimeline.map((item) => {
                if (item.kind === 'user') {
                  return (
                    <div key={item.id} className="flex justify-end">
                      <div className="max-w-[85%] rounded-[18px] bg-[var(--ds-ink-primary)] text-[var(--ds-surface-clean)] px-4 py-3 shadow-[0_3px_0_var(--ds-bronze-dark)] space-y-1.5">
                        <div className="flex items-center justify-between gap-3 text-[11px] text-[var(--ds-paper-tray)]">
                          <span className="font-extrabold uppercase tracking-wider flex items-center gap-1">
                            <User className="size-3" /> Người vận hành (Operator)
                          </span>
                          <span className="font-mono">{item.timestamp}</span>
                        </div>
                        <p className="text-[14px] leading-relaxed font-medium">{item.content}</p>
                      </div>
                    </div>
                  );
                }

                if (item.kind === 'assistant') {
                  return (
                    <div
                      key={item.id}
                      className="ds-tactile-card p-4 bg-[var(--ds-surface-clean)] space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MiroSidebarModuleBadge topic="ai-workspace" color="lavender" />
                          <span className="text-[13.5px] font-extrabold text-[var(--ds-ink-primary)]">
                            {item.title ?? 'Miro AI Coordinator'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {item.meta && <TactileMetaChip value={item.meta} />}
                          <span className="text-[11px] font-mono text-[var(--ds-ink-muted)]">
                            {item.timestamp}
                          </span>
                        </div>
                      </div>
                      <p className="text-[13.5px] text-[var(--ds-ink-secondary)] leading-relaxed">
                        {item.content}
                      </p>
                      {item.linkedRoute && (
                        <div className="pt-1">
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            trailingIcon={<ArrowRight className="size-3.5" />}
                            onClick={() => navigate(item.linkedRoute!)}
                          >
                            Mở {item.linkedEntityId ?? item.linkedRoute}
                          </TactileButton>
                        </div>
                      )}
                    </div>
                  );
                }

                if (item.kind === 'strategy') {
                  return (
                    <div
                      key={item.id}
                      className="rounded-[18px] bg-[var(--ds-surface-cream)] border-[1.5px] border-[var(--ds-bronze-base)] p-4 shadow-[0_2.5px_0_var(--ds-bronze-base)] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <MiroSidebarModuleBadge topic="workflow" color="apricot" />
                          <div>
                            <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)] block">
                              Rationale Chọn Phương Pháp Thực Thi
                            </span>
                            <h4 className="text-[14.5px] font-extrabold text-[var(--ds-ink-primary)]">
                              {item.title}
                            </h4>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <TactileSemanticBadge tone="info">Hybrid Execution</TactileSemanticBadge>
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            onClick={() => {
                              setRightPanelOpen(true);
                              setInspectorTab('strategy');
                            }}
                          >
                            Xem đủ 10 thông tin Strategy
                          </TactileButton>
                        </div>
                      </div>
                      <p className="text-[13px] text-[var(--ds-ink-secondary)] leading-snug">
                        {item.content}
                      </p>
                    </div>
                  );
                }

                if (item.kind === 'plan') {
                  return (
                    <div key={item.id} className="space-y-2">
                      <MiroPlanCardDemo title={item.title} />
                      <div className="flex items-center justify-end gap-2 px-1">
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          onClick={() => {
                            setRightPanelOpen(true);
                            setInspectorTab('plan');
                          }}
                        >
                          Mở Tab Plan trong Inspector
                        </TactileButton>
                        {item.linkedRoute && (
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            trailingIcon={<ArrowRight className="size-3.5" />}
                            onClick={() => navigate(item.linkedRoute!)}
                          >
                            Theo dõi Task ({item.linkedEntityId})
                          </TactileButton>
                        )}
                      </div>
                    </div>
                  );
                }

                if (item.kind === 'tool_call' || item.kind === 'tool_result') {
                  return (
                    <div
                      key={item.id}
                      className="rounded-[14px] bg-[var(--ds-ink-primary)] text-[var(--ds-paper-canvas)] p-3.5 border-[1.5px] border-[var(--ds-bronze-dark)] space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Terminal className="size-4 text-[var(--ds-paper-tray)]" />
                          <span className="font-mono text-[13px] font-extrabold">
                            {item.title}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-[var(--ds-bronze-dark)] text-[var(--ds-surface-clean)]">
                            {item.meta}
                          </span>
                          <span className="font-mono text-[11px] opacity-75">{item.timestamp}</span>
                        </div>
                      </div>
                      <p className="text-[12.5px] font-mono opacity-90">{item.content}</p>
                    </div>
                  );
                }

                if (item.kind === 'evidence') {
                  return (
                    <div key={item.id} className="space-y-2">
                      <MiroEvidenceCard />
                      <div className="flex flex-wrap items-center justify-end gap-2 px-1">
                        <TactileButton
                          variant="primary-ink"
                          size="xs"
                          icon={<Eye className="size-3.5" />}
                          onClick={() => setEvidenceInspectorOpen(true, item.linkedEntityId ?? 'ana-kans-01')}
                        >
                          Mở Evidence Inspector (REA-MẮT & SHA-256)
                        </TactileButton>
                        {item.linkedRoute && (
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            onClick={() => navigate(item.linkedRoute!)}
                          >
                            Mở trang Media Intel
                          </TactileButton>
                        )}
                      </div>
                    </div>
                  );
                }

                if (item.kind === 'partial') {
                  return (
                    <div
                      key={item.id}
                      className="rounded-[16px] bg-[var(--sem-warning-bg)] border-[1.5px] border-[var(--sem-warning-border)] p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="size-4 text-[var(--sem-warning-fg)]" />
                          <h4 className="text-[14px] font-extrabold text-[var(--sem-warning-fg)]">
                            {item.title}
                          </h4>
                        </div>
                        <TactileSemanticBadge tone="warning">
                          PARTIAL (2/5 Visual · 3 Audio-only)
                        </TactileSemanticBadge>
                      </div>
                      <p className="text-[12.5px] text-[var(--ds-ink-primary)] leading-snug">
                        {item.content}
                      </p>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-[11.5px] font-mono text-[var(--sem-warning-fg)]">
                          {item.meta}
                        </span>
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          onClick={() => navigate('/system')}
                        >
                          Kiểm tra gói Sherpa STT trong Capability Doctor
                        </TactileButton>
                      </div>
                    </div>
                  );
                }

                if (item.kind === 'artifact') {
                  return (
                    <div
                      key={item.id}
                      className="ds-tactile-card p-4 bg-[var(--ds-surface-clean)] space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <MiroSidebarModuleBadge topic="media-studio" color="pink" />
                          <div>
                            <h4 className="text-[14.5px] font-extrabold text-[var(--ds-ink-primary)]">
                              {item.title}
                            </h4>
                            <p className="text-[11.5px] font-mono text-[var(--ds-ink-muted)]">
                              {item.meta}
                            </p>
                          </div>
                        </div>
                        <TactileSemanticBadge tone="success">SHA-256 Verified</TactileSemanticBadge>
                      </div>
                      <p className="text-[13px] text-[var(--ds-ink-secondary)]">{item.content}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <TactileButton
                          variant="warm-bronze"
                          size="xs"
                          icon={<Play className="size-3.5" />}
                          onClick={() =>
                            setArtifactViewerOpen(true, item.linkedEntityId ?? 'ast-kans-render-v2')
                          }
                        >
                          Xem trong Artifact Viewer
                        </TactileButton>
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          icon={<Film className="size-3.5" />}
                          onClick={() => navigate('/studio')}
                        >
                          Chuyển sang Creative Studio (/studio)
                        </TactileButton>
                      </div>
                    </div>
                  );
                }

                if (item.kind === 'approval') {
                  const apprStatus = pendingTiktokApproval?.status ?? 'pending';
                  return (
                    <div key={item.id} className="space-y-2">
                      <MiroApprovalGateCard
                        status={apprStatus === 'revoked' ? 'rejected' : apprStatus}
                        onApprove={() => approveRequest('appr-kans-tiktok-01')}
                        onReject={() => rejectRequest('appr-kans-tiktok-01')}
                      />
                      <div className="flex items-center justify-end gap-2 px-1">
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          onClick={() => navigate('/approvals')}
                        >
                          Mở Trung tâm Phê duyệt (/approvals)
                        </TactileButton>
                      </div>
                    </div>
                  );
                }

                return null;
              })}
            </div>

            {/* Smart Tactile Composer — luôn dễ truy cập; gợi ý chỉ khi trống */}
            <div className="shrink-0 p-3.5 bg-[var(--ds-surface-cream)] border-t-[1.5px] border-[var(--ds-border-standard)] space-y-2.5">
              {showQuickSuggestions && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-extrabold uppercase text-[var(--ds-bronze-dark)] mr-1">
                    Gợi ý nhanh:
                  </span>
                  {QUICK_COMPOSER_CHIPS.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setComposerText(chip)}
                      className="px-2.5 py-1 rounded-full bg-[var(--ds-surface-clean)] hover:bg-[var(--ds-paper-inset)] border border-[var(--ds-border-standard)] text-[11.5px] font-bold text-[var(--ds-ink-secondary)] hover:text-[var(--ds-ink-primary)] transition-colors cursor-pointer"
                    >
                      ✦ {chip}
                    </button>
                  ))}
                </div>
              )}

              {/* Multi-line Tactile Textarea */}
              <div className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3 shadow-[0_2px_0_var(--ds-border-standard)] space-y-2.5">
                <textarea
                  rows={2}
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage();
                    }
                  }}
                  placeholder={`Giao việc hoặc đặt câu hỏi trong ngữ cảnh ${activeProject.code} (Enter để gửi, Shift+Enter xuống dòng)...`}
                  className="w-full resize-none bg-transparent text-[13.5px] text-[var(--ds-ink-primary)] placeholder:text-[var(--ds-ink-muted)] focus:outline-none"
                />

                {/* Composer Controls Footer */}
                <div className="pt-2 border-t border-[var(--ds-border-hairline)] flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <TactileButton
                      variant="tactile-pill"
                      size="xs"
                      icon={<Paperclip className="size-3.5" />}
                      onClick={() => setResourcePickerOpen(true)}
                    >
                      Đính kèm từ Library ({attachedAssets.length})
                    </TactileButton>

                    {/* Model / Provider Pill Selector (No raw <select>) */}
                    {/* BE chưa có endpoint provider/model — đây là nhãn local, không phải provider thật. */}
                    <div
                      className="inline-flex items-center rounded-full bg-[var(--ds-paper-inset)] p-0.5 border border-[var(--ds-border-standard)]"
                      title="Nhãn local — BE chưa có endpoint provider/model"
                    >
                      {MODEL_OPTIONS.slice(0, 2).map((mdl) => (
                        <button
                          key={mdl}
                          type="button"
                          onClick={() => setSelectedModel(mdl)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                            selectedModel === mdl
                              ? 'bg-[var(--ds-ink-primary)] text-[var(--ds-surface-clean)]'
                              : 'text-[var(--ds-ink-secondary)]'
                          }`}
                        >
                          {mdl.split(' · ')[0]}
                        </button>
                      ))}
                    </div>

                    {/* Strategy Auto / Manual Toggle (hiển thị effective id) */}
                    <button
                      type="button"
                      onClick={() =>
                        setStrategyMode((m) => (m === 'auto' ? 'manual' : 'auto'))
                      }
                      className="px-2.5 py-1 rounded-full bg-[var(--ds-surface-cream)] border border-[var(--ds-border-standard)] text-[11px] font-bold text-[var(--ds-bronze-dark)] cursor-pointer"
                      title={strategyMode === 'auto' ? autoResolution.reason : 'Chế độ chọn tay — heuristic Auto tắt'}
                    >
                      Strategy: {strategyMode === 'auto' ? 'Auto' : 'Manual'} ({effectiveStrategyId})
                    </button>
                    {beSubmitState !== 'idle' && beSubmitNote && (
                      <span
                        className={`text-[11px] font-bold ${
                          beSubmitState === 'submitted'
                            ? 'text-[var(--sem-success-fg)]'
                            : beSubmitState === 'submitting'
                            ? 'text-[var(--ds-ink-secondary)]'
                            : 'text-[var(--sem-warning-fg)]'
                        }`}
                      >
                        {beSubmitState === 'submitting' ? 'Đang gửi BE…' : beSubmitNote}
                      </span>
                    )}
                  </div>

                  <TactileButton
                    variant="warm-bronze"
                    size="sm"
                    icon={<Send className="size-3.5" />}
                    disabled={!composerText.trim()}
                    onClick={() => handleSendMessage()}
                  >
                    Gửi & Điều phối
                  </TactileButton>
                </div>
              </div>
            </div>
          </div>

          {/* ZONE 3 (RIGHT): CONTEXT & EXECUTION INSPECTOR — mặc định ĐÓNG, overlay khi hẹp */}
          {rightPanelOpen && (
            <>
              <div
                className="fixed inset-0 z-10 bg-black/20 xl:hidden"
                onClick={() => setRightPanelOpen(false)}
              />
              <aside
                style={{ width: inspectorWidth }}
                className="fixed z-20 right-0 top-0 bottom-0 xl:static xl:z-auto min-w-[320px] max-w-[380px] shrink-0 h-full bg-[var(--ds-paper-sidebar)] border-l-[1.5px] border-[var(--ds-border-standard)] flex flex-col overflow-hidden shadow-xl xl:shadow-none"
              >
              {/* 6-Tab Bar */}
              <div className="p-2.5 border-b border-[var(--ds-border-standard)] bg-[var(--ds-paper-inset)]">
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: 'plan', label: '1. Plan' },
                      { id: 'strategy', label: '2. Strategy (10)' },
                      { id: 'context', label: '3. Context' },
                      { id: 'resources', label: '4. Resources' },
                      { id: 'artifacts', label: '5. Artifacts' },
                      { id: 'evidence', label: '6. Evidence' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setInspectorTab(tab.id);
                        const url = new URL(window.location.href);
                        url.searchParams.set('inspector', tab.id);
                        window.history.replaceState(null, '', url.toString());
                      }}
                      className={`px-2 py-1.5 rounded-lg text-[11.5px] font-extrabold transition-all cursor-pointer ${
                        inspectorTab === tab.id
                          ? 'bg-[var(--ds-ink-primary)] text-[var(--ds-surface-clean)] shadow-2xs'
                          : 'bg-[var(--ds-surface-clean)]/75 text-[var(--ds-ink-secondary)] hover:bg-[var(--ds-surface-clean)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Inspector Tab Content */}
              <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
                {/* TAB 1: PLAN */}
                {inspectorTab === 'plan' && (
                  <div className="space-y-3">
                    <div className="rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] p-3 space-y-1.5">
                      <span className="text-[11px] font-extrabold uppercase text-[var(--ds-bronze-dark)]">
                        Mục tiêu Kế hoạch (Plan Goal)
                      </span>
                      <p className="text-[13px] font-bold text-[var(--ds-ink-primary)]">
                        Tổng hợp 15 video KOL KANS 377, hoàn thiện bản dựng 48s (rev-4) và xuất bản có cổng duyệt lên Threads & TikTok.
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <TactileMetaChip label="Capabilities" value="G01 · G02 · G03 · G05" highlight />
                        <TactileMetaChip label="Verification" value="REA-MẮT + SHA-256" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      {[
                        {
                          step: 'Bước 1: Đọc kho Evidence KANS 377',
                          cap: 'read_via_eye (G01)',
                          status: 'ĐẠT (5/5 records)',
                          tone: 'success' as SemanticBadgeTone,
                        },
                        {
                          step: 'Bước 2: Phân tích 19 shots & nhịp âm thanh',
                          cap: 'miro/media_intel (G02)',
                          status: 'PARTIAL (2/5 Level 2)',
                          tone: 'warning' as SemanticBadgeTone,
                        },
                        {
                          step: 'Bước 3: Đối soát bài đăng Threads @kemkhongta',
                          cap: 'miro/publishing/reconciler (G03)',
                          status: unknownThreadsPub?.status === 'Verified' ? 'ĐẠT' : 'UNKNOWN (#377901)',
                          tone: (unknownThreadsPub?.status === 'Verified' ? 'success' : 'unknown') as SemanticBadgeTone,
                        },
                        {
                          step: 'Bước 4: Cổng duyệt Write Gate TikTok @haodaojrk5',
                          cap: 'write_via_adapter (G03)',
                          status: pendingTiktokApproval?.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt (rev-4)',
                          tone: (pendingTiktokApproval?.status === 'approved' ? 'success' : 'approval') as SemanticBadgeTone,
                        },
                      ].map((s, i) => (
                        <div
                          key={i}
                          className="rounded-[12px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] p-2.5 space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[12.5px] font-extrabold text-[var(--ds-ink-primary)]">
                              {s.step}
                            </span>
                            <TactileSemanticBadge tone={s.tone}>{s.status}</TactileSemanticBadge>
                          </div>
                          <p className="text-[11px] font-mono text-[var(--ds-ink-muted)]">
                            Capability yêu cầu: {s.cap}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* TAB 2: STRATEGY (10 Mandatory Information Fields) */}
                {inspectorTab === 'strategy' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[13.5px] font-extrabold text-[var(--ds-ink-primary)]">
                        Hồ sơ 10 Thông tin Chiến lược Thực thi.
                      </h4>
                      <TactileSemanticBadge tone="info">{currentStrategy.id}</TactileSemanticBadge>
                    </div>

                    {[
                      {
                        num: '01. Mục tiêu (Objective)',
                        val: 'Hoàn tất kịch bản & gói xuất bản KANS 377 v2 mà không quét lại từ đầu các video đã có mã băm.',
                      },
                      {
                        num: '02. Phương pháp được chọn (Selected Method)',
                        val: `${currentStrategy.viName} (${currentStrategy.name}) · Chế độ ${strategyMode === 'auto' ? `Auto (heuristic FE: ${autoResolution.reason})` : 'Manual (người dùng chọn tay)'}`,
                      },
                      {
                        num: '03. Context sử dụng (Active Context)',
                        val: `Dự án ${activeProject.code} · 3 chỉ dẫn INCI 377 · 3 ràng buộc an toàn nguồn thật.`,
                      },
                      {
                        num: '04. Capability & Provider',
                        val: `${selectedModel} + Browser Gateway (Profile 20) + miro/media_intel.`,
                      },
                      {
                        num: '05. Dữ liệu tái sử dụng (Reused Data)',
                        val: 'Dữ liệu demo local của dự án (phiên nghiên cứu + phân tích mẫu KANS 377). ID demo chỉ dùng để điều hướng nội bộ, không phải bằng chứng availability.',
                      },
                      {
                        num: '06. Bước thực thi mới (New Live Steps)',
                        val: workspaceRuntime.beOnline
                          ? `Đối soát live khi có tab Bridge LIVE (hiện có ${workspaceRuntime.bridgeTabCount} tab) + đệ trình Write Gate qua BE.`
                          : 'BE offline — chưa chạy bước live. Bật BE + Bridge để thực thi thật.',
                      },
                      {
                        num: '07. Preconditions (Điều kiện tiên quyết)',
                        val: `${currentStrategy.preflightReadiness} · Runtime thật: BE ${workspaceRuntime.beOnline ? `online (health=${workspaceRuntime.healthStatus})` : 'offline'} · Bridge ${workspaceRuntime.bridgeTabCount} tab LIVE · Platforms BE ${workspaceRuntime.platformCount} · BE tasks ${workspaceRuntime.beTaskCount}.`,
                      },
                      {
                        num: '08. Limitations (Giới hạn nhận thức)',
                        val: '3/5 video phụ thiếu Sherpa ONNX STT local (giữ nhãn PARTIAL, không suy diễn lời thoại).',
                      },
                      {
                        num: '09. Verification (Cơ chế kiểm chứng)',
                        val: currentStrategy.verificationMethod,
                      },
                      {
                        num: '10. Result (Kết quả hiện tại)',
                        // F-FIELD10-01: không claim artifact/sha256 fixture như kết quả thật.
                        val: 'Demo local: kịch bản KANS 377 rev-4 (fixture). Artifact MP4/sha256 chỉ có khi render thật qua BE POST /studio/render — hiện chưa có.',
                      },
                    ].map((row) => (
                      <div
                        key={row.num}
                        className="rounded-[12px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] p-2.5 space-y-0.5"
                      >
                        <span className="text-[11px] font-extrabold text-[var(--ds-bronze-dark)] block">
                          {row.num}
                        </span>
                        <p className="text-[12px] text-[var(--ds-ink-primary)] leading-snug">
                          {row.val}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB 3: CONTEXT */}
                {inspectorTab === 'context' && (
                  <div className="space-y-3">
                    <div className="rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] p-3 space-y-2">
                      <span className="text-[11px] font-extrabold uppercase text-[var(--ds-bronze-dark)]">
                        Chỉ dẫn Dự án (Project Instructions)
                      </span>
                      <ul className="space-y-1.5 text-[12px] text-[var(--ds-ink-primary)] list-disc pl-4">
                        {activeProject.contextInstructions.map((inst, i) => (
                          <li key={i}>{inst}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-[14px] bg-[var(--sem-warning-bg)] border border-[var(--sem-warning-border)] p-3 space-y-2">
                      <span className="text-[11px] font-extrabold uppercase text-[var(--sem-warning-fg)]">
                        Ràng buộc Cứng (Safety Constraints)
                      </span>
                      <ul className="space-y-1.5 text-[12px] text-[var(--ds-ink-primary)] list-disc pl-4">
                        {activeProject.constraints.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-extrabold uppercase text-[var(--ds-bronze-dark)]">
                          Tài nguyên Đang đính kèm ({attachedAssets.length})
                        </span>
                        <TactileButton
                          variant="warm-bronze"
                          size="xs"
                          onClick={() => setResourcePickerOpen(true)}
                        >
                          + Đính kèm từ Library
                        </TactileButton>
                      </div>
                      <div className="space-y-1.5">
                        {attachedAssets.map((ast) => (
                          <div
                            key={ast.id}
                            className="rounded-lg bg-[var(--ds-surface-cream)] border border-[var(--ds-border-hairline)] p-2 text-[11.5px]"
                          >
                            <p className="font-extrabold text-[var(--ds-ink-primary)]">{ast.title}</p>
                            <p className="font-mono text-[10.5px] text-[var(--ds-ink-muted)] truncate">
                              {ast.filename} · {ast.sha256.slice(0, 18)}…
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* TAB 4: RESOURCES */}
                {inspectorTab === 'resources' && (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12.5px] font-extrabold text-[var(--ds-ink-primary)]">
                        Kho Tài nguyên {activeProject.code} ({assets.length})
                      </span>
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        onClick={() => setResourcePickerOpen(true)}
                      >
                        Mở Resource Picker
                      </TactileButton>
                    </div>
                    {assets.map((asset) => (
                      <div
                        key={asset.id}
                        className="rounded-[12px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] p-2.5 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-[12.5px] font-extrabold text-[var(--ds-ink-primary)] truncate">
                            {asset.title}
                          </span>
                          <TactileSemanticBadge
                            tone={
                              asset.status === 'verified'
                                ? 'success'
                                : asset.status === 'missing_file'
                                ? 'error'
                                : 'warning'
                            }
                          >
                            {asset.status}
                          </TactileSemanticBadge>
                        </div>
                        <p className="text-[11px] font-mono text-[var(--ds-ink-muted)] truncate">
                          {asset.filename} · {asset.sizeLabel}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {/* TAB 5: ARTIFACTS */}
                {inspectorTab === 'artifacts' && (
                  <div className="space-y-2.5">
                    <span className="text-[12.5px] font-extrabold text-[var(--ds-ink-primary)] block">
                      Đầu ra đã sinh (Generated Artifacts)
                    </span>
                    {assets
                      .filter((a) => a.kind === 'render_artifact' || a.kind === 'document')
                      .map((art) => (
                        <div
                          key={art.id}
                          className="rounded-[14px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-extrabold text-[var(--ds-ink-primary)]">
                              {art.title}
                            </span>
                            <TactileSemanticBadge tone="success">Verified</TactileSemanticBadge>
                          </div>
                          <p className="text-[11.5px] text-[var(--ds-ink-secondary)]">
                            {art.previewSummary}
                          </p>
                          <div className="flex items-center gap-1.5 pt-1">
                            <TactileButton
                              variant="warm-bronze"
                              size="xs"
                              icon={<Eye className="size-3.5" />}
                              onClick={() => setArtifactViewerOpen(true, art.id)}
                            >
                              Mở Artifact Viewer
                            </TactileButton>
                            <TactileButton
                              variant="tactile-pill"
                              size="xs"
                              onClick={() => navigate('/studio')}
                            >
                              Mở Studio
                            </TactileButton>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

                {/* TAB 6: EVIDENCE */}
                {inspectorTab === 'evidence' && (
                  <div className="space-y-3">
                    <div className="rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[12.5px] font-extrabold text-[var(--ds-ink-primary)]">
                          Biên nhận REA-MẮT & SHA-256
                        </span>
                        <TactileMetaChip label="Gateway" value="18767" highlight />
                      </div>
                      <p className="text-[12px] text-[var(--ds-ink-secondary)]">
                        Mọi bằng chứng được thu thập qua <code className="font-mono font-bold">read_via_eye</code> (Profile 20) và <code className="font-mono font-bold">miro/media_intel</code>.
                      </p>
                      <TactileButton
                        variant="primary-ink"
                        size="xs"
                        className="w-full"
                        icon={<Eye className="size-3.5" />}
                        onClick={() => setEvidenceInspectorOpen(true, 'ana-kans-01')}
                      >
                        Mở Thanh tra Bằng chứng (Evidence Inspector)
                      </TactileButton>
                    </div>

                    {unknownThreadsPub && (
                      <div className="rounded-[14px] bg-[var(--sem-warning-bg)] border border-[var(--sem-warning-border)] p-3 space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[12px] font-extrabold text-[var(--sem-warning-fg)]">
                            Threads @kemkhongta (#377901)
                          </span>
                          <TactileSemanticBadge
                            tone={unknownThreadsPub.status === 'Verified' ? 'success' : 'unknown'}
                          >
                            {unknownThreadsPub.status}
                          </TactileSemanticBadge>
                        </div>
                        <p className="text-[11.5px] text-[var(--ds-ink-primary)]">
                          {unknownThreadsPub.reconcileNote}
                        </p>
                        {unknownThreadsPub.status === 'UNKNOWN' && (
                          <TactileButton
                            variant="warm-bronze"
                            size="xs"
                            className="w-full"
                            onClick={() => void reconcilePublicationViaEye('pub-kans-threads-01')}
                          >
                            Chạy Đối soát REA-MẮT (Không Replay)
                          </TactileButton>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
              </aside>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
