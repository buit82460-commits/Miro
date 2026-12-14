"use client";

import React, { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clapperboard,
  Clock,
  Eye,
  FileCheck2,
  FileCode2,
  FileText,
  Film,
  FolderKanban,
  GitBranch,
  HelpCircle,
  Layers,
  Lock,
  MessageSquare,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import { useQuery } from '@tanstack/react-query';
import { EditorService } from '@/lib/services/miro.service';
import {
  FourDimStateBar,
  JOURNEY_11_STEPS,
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
import { MiroEvidenceCard } from '@/features/design-system/components/MiroDomainComponents';

export type ProjectDetailTabId =
  | 'overview'
  | 'context'
  | 'tasks'
  | 'resources'
  | 'research'
  | 'production'
  | 'history';

export function ProjectsPage({
  initialProjectId,
  initialTab = 'overview',
}: {
  initialProjectId?: string;
  initialTab?: ProjectDetailTabId;
}) {
  const navigate = useNavigate();
  const {
    projects,
    activeProject,
    activeProjectId,
    setActiveProjectId,
    tasks,
    setSelectedTaskId,
    assets,
    mediaAnalyses,
    researchSessions,
    studioProjects,
    publications,
    approvals,
    browserProfiles,
    setResourcePickerOpen,
    setArtifactViewerOpen,
    setEvidenceInspectorOpen,
    relinkMissingAsset,
    reconcilePublicationViaEye,
  } = useMiroScenario();

  const [viewMode, setViewMode] = useState<'list' | 'detail'>(
    initialProjectId ? 'detail' : 'detail'
  );
  const [activeTab, setActiveTab] = useState<ProjectDetailTabId>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [newContextRule, setNewContextRule] = useState('');
  const [localAddedRules, setLocalAddedRules] = useState<string[]>([]);

  useEffect(() => {
    if (initialProjectId && projects.some((p) => p.id === initialProjectId)) {
      setActiveProjectId(initialProjectId);
      setViewMode('detail');
    }
  }, [initialProjectId, projects, setActiveProjectId]);

  // BE-first: GET /projects/{id} (routers/projects.py, chi co GET-by-id, khong co
  // list endpoint) qua EditorService. BE co project tuong ung -> ghi nhan nguon BE
  // o thong bao duoi header; list van tu scenario/BE tasks hien co, khong bia endpoint.
  const beProjectQuery = useQuery({
    queryKey: ['editor-project', initialProjectId],
    queryFn: () => EditorService.get(initialProjectId!),
    enabled: !!initialProjectId,
    retry: false,
  });
  const beProjectTitle = beProjectQuery.isSuccess
    ? String(beProjectQuery.data.title ?? initialProjectId)
    : null;

  const currentProject =
    (initialProjectId ? projects.find((p) => p.id === initialProjectId) : undefined) ??
    activeProject;

  const projectTasks = tasks.filter(
    (t) =>
      t.projectId === currentProject.id ||
      currentProject.linkedIds.taskIds.includes(t.id)
  );
  const projectAssets = assets.filter(
    (a) =>
      a.projectId === currentProject.id ||
      currentProject.linkedIds.assetIds.includes(a.id)
  );
  const projectResearch = researchSessions.filter(
    (r) =>
      r.projectId === currentProject.id ||
      currentProject.linkedIds.researchIds.includes(r.id)
  );
  const projectStudio = studioProjects.filter(
    (s) =>
      s.projectId === currentProject.id ||
      currentProject.linkedIds.studioProjectIds.includes(s.id)
  );
  const projectPubs = publications.filter(
    (p) =>
      p.projectId === currentProject.id ||
      currentProject.linkedIds.publicationIds.includes(p.id)
  );
  const projectAnalyses = mediaAnalyses.filter(
    (m) =>
      m.projectId === currentProject.id ||
      currentProject.linkedIds.analysisIds.includes(m.id)
  );
  const projectApprovals = approvals.filter((a) => a.projectId === currentProject.id);

  const filteredProjects = projects.filter((p) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      p.title.toLowerCase().includes(q) ||
      p.code.toLowerCase().includes(q) ||
      p.summary.toLowerCase().includes(q)
    );
  });

  const TABS: { id: ProjectDetailTabId; label: string; count?: number }[] = [
    { id: 'overview', label: '1. Tổng quan (Overview)' },
    {
      id: 'context',
      label: '2. Ngữ cảnh & Ràng buộc (Context)',
      count:
        currentProject.contextInstructions.length +
        localAddedRules.length +
        currentProject.constraints.length,
    },
    { id: 'tasks', label: '3. Tác vụ (Tasks)', count: projectTasks.length },
    { id: 'resources', label: '4. Kho Tài nguyên (Resources)', count: projectAssets.length },
    { id: 'research', label: '5. Nghiên cứu (Research)', count: projectResearch.length },
    {
      id: 'production',
      label: '6. Sản xuất (Studio & Renders)',
      count: projectStudio.length + projectPubs.length,
    },
    {
      id: 'history',
      label: '7. Lịch sử & Bằng chứng (History & Evidence)',
      count: browserProfiles[0]?.eyeRecords.length ?? 0,
    },
  ];

  const handleAddRule = () => {
    if (!newContextRule.trim()) return;
    setLocalAddedRules((prev) => [...prev, newContextRule.trim()]);
    setNewContextRule('');
  };

  return (
    <div className="p-4 sm:p-6 max-w-[1440px] mx-auto space-y-5">
      {/* 1. 4-Dimensional State & Maturity Bar */}
      <FourDimStateBar
        screenTitle="Projects & Campaign Context Center"
        maturity="Verified"
        track="Track A"
      />

      {/* 2. Cross-Screen Project Context & 11-Step Journey Stepper */}
      <ProjectContextBar showJourneyStepper />

      {/* 3. Page Header Banner */}
      {beProjectTitle && (
        <p className="rounded-[12px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] px-3 py-2 text-[12px] font-semibold text-[var(--ds-ink-secondary)]">
          BE Studio Project (GET /projects/{initialProjectId}): {beProjectTitle} — đây là studio video project của BE; Campaign Project chưa có API thật (BE chưa có campaign-project/list endpoint).
        </p>
      )}
      {beProjectQuery.isError && initialProjectId && (
        <p className="rounded-[12px] bg-[#FDF6E3] border border-[#C9A227] px-3 py-2 text-[12px] font-semibold text-[#6E582C]">
          BE không có Studio Project {initialProjectId} (GET /projects/{initialProjectId} lỗi/404) — chưa có dữ liệu thật cho project này.
        </p>
      )}
      <TactilePageHeader
        topic="ai-workspace"
        moduleColor={currentProject.moduleColor}
        title={
          viewMode === 'list'
            ? 'Danh mục Dự án & Chiến dịch'
            : `${currentProject.code}: ${currentProject.title}`
        }
        subtitle="Demo local — G-PROJ-01: Campaign Project khác BE Studio Project; chưa có API campaign production, tách biệt BE GET /projects/{id} (studio video)."
        pills={[
          {
            id: 'mode-detail',
            label: `Chi tiết Dự án (${currentProject.code})`,
            icon: <FolderKanban className="size-3.5" />,
            active: viewMode === 'detail',
            onClick: () => setViewMode('detail'),
          },
          {
            id: 'mode-list',
            label: `Tất cả Dự án (${projects.length})`,
            icon: <Layers className="size-3.5" />,
            active: viewMode === 'list',
            onClick: () => setViewMode('list'),
          },
        ]}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <TactileButton
              variant="tactile-pill"
              size="sm"
              icon={<UploadCloud className="size-4" />}
              onClick={() => setResourcePickerOpen(true)}
            >
              Đính kèm Tài liệu
            </TactileButton>
            <TactileButton
              variant="primary-ink"
              size="sm"
              icon={<MessageSquare className="size-4" />}
              onClick={() => navigate('/workspace')}
            >
              Mở trong AI Workspace
            </TactileButton>
          </div>
        }
      />

      {/* 4. HARD BOUNDARY CALLOUT: PROJECT vs STUDIO PROJECT */}
      <div className="ds-tactile-card p-4 bg-[#FEFDFA] border-[1.5px] border-[#C2AA78] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#EFE6D1] border border-[#C9BBA0] text-[#6E582C] text-[11px] font-extrabold uppercase">
              Phân định Ranh giới Kiến trúc (Domain Boundary)
            </span>
            <h3 className="text-[14.5px] font-extrabold text-[#1D1C27]">
              Sự khác biệt giữa Project Tổng thể và Studio Project
            </h3>
          </div>
          <TactileMetaChip label="Chuẩn" value="Miro Domain Ontology v3" highlight />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12.5px]">
          <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#1D1C27] flex items-center gap-1.5">
                <FolderKanban className="size-4 text-[#6E582C]" />
                1. Project Tổng thể (Campaign / Workspace Project)
              </span>
              <TactileSemanticBadge tone="info">Màn hình hiện tại</TactileSemanticBadge>
            </div>
            <p className="text-[#4E4A40]">
              Ví dụ: <strong className="text-[#1D1C27]">Chiến dịch KANS 377 ({currentProject.id})</strong>. Sở hữu mục tiêu chiến dịch, chỉ dẫn ngữ cảnh (Grounding Context), ràng buộc an toàn, quyết định mở (<code className="font-mono">openDecisions</code>), và liên kết ngang tới Research, Library Assets, Studio Projects, Tasks, Approvals và Publications.
            </p>
          </div>

          <div className="rounded-[14px] bg-[#FCF0F4] border border-[#D686A1] p-3.5 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-[#571A30] flex items-center gap-1.5">
                <Clapperboard className="size-4 text-[#B8436B]" />
                2. Studio Project (Creative Production File)
              </span>
              <TactileButton
                variant="tactile-pill"
                size="xs"
                onClick={() => navigate('/studio/projects/stu-kans-review-01')}
              >
                Mở Studio Project →
              </TactileButton>
            </div>
            <p className="text-[#571A30]/90">
              Ví dụ: <strong className="text-[#571A30]">Video Review 01 (stu-kans-review-01)</strong>. Chỉ sở hữu trạng thái dựng phim 9 giai đoạn, kịch bản phân cảnh 16 shots, timeline 5 tracks, canvas 9:16 và mã revision/fingerprint của bản xuất MP4. Một Project tổng thể có thể chứa nhiều Studio Projects.
            </p>
          </div>
        </div>
      </div>

      {/* ====================================================================
         VIEW MODE A: PROJECT LIST DIRECTORY
         ==================================================================== */}
      {viewMode === 'list' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="max-w-md flex-1">
              <TactileInput
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                clearable
                onClear={() => setSearchQuery('')}
                icon={<Search className="size-4" />}
                placeholder="Tìm dự án theo mã (KANS-377), tên hoặc mục tiêu..."
              />
            </div>
            <div className="flex items-center gap-2 text-[12.5px] text-[#4E4A40]">
              <span>Hiển thị {filteredProjects.length} dự án chiến dịch</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {filteredProjects.map((proj) => {
              const isSelected = proj.id === currentProject.id;
              return (
                <div
                  key={proj.id}
                  onClick={() => {
                    setActiveProjectId(proj.id);
                    setViewMode('detail');
                    navigate(`/projects/${proj.id}`);
                  }}
                  className={`ds-tactile-card p-5 cursor-pointer transition-all flex flex-col justify-between gap-4 ${
                    isSelected
                      ? 'border-[2px] border-[#6E582C] bg-[#EFE5D0]/55 shadow-[0_4px_0_#6E582C]'
                      : 'hover:-translate-y-0.5'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#1D1C27] text-[#FEFDFA] font-mono text-[11.5px] font-extrabold">
                        {proj.code}
                      </span>
                      <TactileSemanticBadge
                        tone={
                          proj.status === 'active'
                            ? 'success'
                            : proj.status === 'draft'
                            ? 'warning'
                            : 'neutral'
                        }
                      >
                        {proj.status === 'active' ? 'Đang triển khai' : 'Bản nháp'}
                      </TactileSemanticBadge>
                    </div>

                    <div>
                      <h3 className="text-[17px] font-extrabold text-[#1D1C27] leading-snug">
                        {proj.title}
                      </h3>
                      <p className="mt-1.5 text-[12.5px] text-[#4E4A40] line-clamp-3">
                        {proj.summary}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-[#DED6C6]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <TactileMetaChip label="Research" value={String(proj.stats.researchSessions)} />
                      <TactileMetaChip label="Assets" value={String(proj.stats.mediaAssets)} />
                      <TactileMetaChip label="Studio" value={String(proj.stats.studioProjects)} />
                      <TactileMetaChip label="Tasks" value={String(proj.stats.activeTasks)} />
                      {proj.stats.pendingApprovals > 0 && (
                        <TactileMetaChip
                          label="Chờ duyệt"
                          value={String(proj.stats.pendingApprovals)}
                          highlight
                        />
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[12px] text-[#7C7465]">
                      <span>{proj.updatedAt}</span>
                      <span className="font-extrabold text-[#6E582C] inline-flex items-center gap-1">
                        Mở 7 Tabs <ArrowRight className="size-3.5" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
         VIEW MODE B: PROJECT DETAIL (7 FULL TABS)
         ==================================================================== */}
      {viewMode === 'detail' && (
        <div className="space-y-4">
          {/* 7-Tab Navigation Strip */}
          <div className="ds-tactile-card p-2 bg-[#FAF5EC] flex flex-wrap items-center gap-1.5">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-[12.5px] font-extrabold transition-all cursor-pointer flex items-center gap-2 ${
                    isActive
                      ? 'bg-[#1D1C27] text-[#FEFDFA] shadow-[0_2px_0_#0B0A10]'
                      : 'bg-[#FEFDFA] text-[#4E4A40] border border-[#CFC4B0] hover:bg-[#EFE6D1]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {tab.count !== undefined && (
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[11px] font-mono ${
                        isActive ? 'bg-[#6E582C] text-[#FEFDFA]' : 'bg-[#EDE3CE] text-[#4E4A40]'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ----------------------------------------------------------------
             TAB 1: OVERVIEW (Mục tiêu, Tiến độ 11 bước, Công việc đang chạy, Open Decisions)
             ---------------------------------------------------------------- */}
          {activeTab === 'overview' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left 8 Columns */}
              <div className="lg:col-span-8 space-y-4">
                {/* Campaign Summary & Goals */}
                <div className="ds-tactile-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="size-4 text-[#6E582C]" />
                      <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                        Mục tiêu Chiến dịch ({currentProject.code})
                      </h3>
                    </div>
                    <TactileMetaChip label="Cập nhật" value={currentProject.updatedAt} />
                  </div>
                  <p className="text-[13.5px] text-[#4E4A40] leading-relaxed">
                    {currentProject.summary}
                  </p>
                  <div className="space-y-2 pt-2">
                    <span className="text-[12px] font-extrabold uppercase tracking-wider text-[#6E582C]">
                      Các mục tiêu trọng tâm (Deliverable Goals):
                    </span>
                    <div className="grid grid-cols-1 gap-2">
                      {currentProject.goals.map((g, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#FAF5EC] border border-[#DED6C6] p-3 flex items-start gap-2.5 text-[13px]"
                        >
                          <CheckCircle2 className="size-4 text-[#2E7D4F] shrink-0 mt-0.5" />
                          <span className="font-semibold text-[#1D1C27]">{g}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* 11-Step End-to-End Campaign Progress Matrix */}
                <div className="ds-tactile-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                        Tiến độ Hành trình 11 Bước (End-to-End KANS 377 Pipeline)
                      </h3>
                      <p className="text-[12px] text-[#7C7465]">
                        Bấm vào từng bước để nhảy trực tiếp sang màn hình chuyên trách với cùng ngữ cảnh dự án
                      </p>
                    </div>
                    <TactileSemanticBadge tone="info">Bước 8–10 đang hoạt động</TactileSemanticBadge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {JOURNEY_11_STEPS.map((st) => {
                      const isDone = st.step <= 7;
                      const isActiveStep = st.step >= 8 && st.step <= 10;
                      return (
                        <button
                          key={st.step}
                          type="button"
                          onClick={() => navigate(st.to)}
                          className={`rounded-xl p-3 border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                            isActiveStep
                              ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_2px_0_#6E582C]'
                              : isDone
                              ? 'bg-[#EEF7F1]/70 border-[#8EC9A3] hover:bg-[#EEF7F1]'
                              : 'bg-[#FAF5EC] border-[#DED6C6] hover:bg-[#EFE6D1]'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-[12.5px] font-extrabold text-[#1D1C27] block truncate">
                              {st.label}
                            </span>
                            <span className="text-[11px] text-[#7C7465]">
                              {isDone
                                ? 'Đã xác minh ✓'
                                : isActiveStep
                                ? 'Đang xử lý / Chờ duyệt'
                                : 'Sẵn sàng'}
                            </span>
                          </div>
                          <ArrowRight className="size-3.5 text-[#6E582C] shrink-0" />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Active Tasks in Project */}
                <div className="ds-tactile-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                      Công việc đang chạy trong Dự án ({projectTasks.length})
                    </h3>
                    <TactileButton
                      variant="tactile-pill"
                      size="xs"
                      onClick={() => setActiveTab('tasks')}
                    >
                      Xem tất cả tác vụ →
                    </TactileButton>
                  </div>

                  <div className="space-y-2.5">
                    {projectTasks.slice(0, 4).map((tk) => (
                      <div
                        key={tk.id}
                        className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[11.5px] font-bold text-[#6E582C]">
                              {tk.id}
                            </span>
                            <span className="text-[14px] font-extrabold text-[#1D1C27]">
                              {tk.title}
                            </span>
                            <TactileSemanticBadge
                              tone={
                                tk.status === 'completed'
                                  ? 'success'
                                  : tk.status === 'awaiting_approval'
                                  ? 'approval'
                                  : tk.status === 'unknown_reconcile'
                                  ? 'unknown'
                                  : tk.status === 'partial'
                                  ? 'warning'
                                  : 'info'
                              }
                            >
                              {tk.status}
                            </TactileSemanticBadge>
                          </div>
                          <p className="text-[12.5px] text-[#4E4A40]">{tk.currentStepLabel}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            onClick={() => {
                              setSelectedTaskId(tk.id);
                              navigate(`/tasks/${tk.id}`);
                            }}
                          >
                            Chi tiết 4 tầng
                          </TactileButton>
                          <TactileButton
                            variant="warm-bronze"
                            size="xs"
                            onClick={() => {
                              setSelectedTaskId(tk.id);
                              navigate(`/live/${tk.id}`);
                            }}
                          >
                            Mở Live
                          </TactileButton>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 4 Columns: Open Decisions & Linked Stats */}
              <div className="lg:col-span-4 space-y-4">
                {/* Open Decisions Card */}
                <div className="ds-tactile-card p-5 space-y-3 bg-[#FAF5EC]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <HelpCircle className="size-4 text-[#C86728]" />
                      <h3 className="text-[15.5px] font-extrabold text-[#1D1C27]">
                        Quyết định mở (Open Decisions)
                      </h3>
                    </div>
                    <TactileMetaChip
                      label="Tổng"
                      value={String(currentProject.openDecisions.length)}
                      highlight
                    />
                  </div>

                  {currentProject.openDecisions.length === 0 ? (
                    <p className="text-[12.5px] text-[#7C7465]">
                      Không có quyết định nào đang chờ giải quyết.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {currentProject.openDecisions.map((dec) => (
                        <div
                          key={dec.id}
                          className={`rounded-xl p-3.5 border space-y-1.5 text-[12.5px] ${
                            dec.status === 'open'
                              ? 'bg-[#FCF0D8] border-[#E2B86B]'
                              : 'bg-[#FEFDFA] border-[#CFC4B0]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#6E582C]">
                              {dec.id}
                            </span>
                            <TactileSemanticBadge
                              tone={dec.status === 'open' ? 'warning' : 'success'}
                            >
                              {dec.status === 'open' ? 'Đang mở (Open)' : 'Đã chốt (Resolved)'}
                            </TactileSemanticBadge>
                          </div>
                          <p className="font-extrabold text-[#1D1C27]">{dec.question}</p>
                          {dec.answer && (
                            <p className="text-[#4E4A40] bg-[#FEFDFA]/80 p-2 rounded-lg border border-[#DED6C6]">
                              <strong className="text-[#185C37]">Phương án:</strong> {dec.answer}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Linked Domain Entities Summary */}
                <div className="ds-tactile-card p-5 space-y-3">
                  <h3 className="text-[15.5px] font-extrabold text-[#1D1C27]">
                    Bản đồ Thực thể Liên kết
                  </h3>
                  <div className="space-y-2 text-[13px]">
                    {[
                      {
                        label: 'Phiên Nghiên cứu (Research)',
                        val: projectResearch.length,
                        tab: 'research' as const,
                      },
                      {
                        label: 'Tài nguyên & Artifact (Library)',
                        val: projectAssets.length,
                        tab: 'resources' as const,
                      },
                      {
                        label: 'Phân tích Shot & Audio (Media Intel)',
                        val: projectAnalyses.length,
                        tab: 'resources' as const,
                      },
                      {
                        label: 'Dự án Dựng phim (Studio Projects)',
                        val: projectStudio.length,
                        tab: 'production' as const,
                      },
                      {
                        label: 'Lô Xuất bản & Đối soát (Publications)',
                        val: projectPubs.length,
                        tab: 'production' as const,
                      },
                      {
                        label: 'Cổng Phê duyệt Write Gate',
                        val: projectApprovals.length,
                        tab: 'history' as const,
                      },
                    ].map((row, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setActiveTab(row.tab)}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF5EC] hover:bg-[#EFE6D1] border border-[#DED6C6] cursor-pointer transition-colors"
                      >
                        <span className="font-semibold text-[#1D1C27]">{row.label}</span>
                        <span className="font-mono font-extrabold text-[#6E582C]">{row.val} →</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------------
             TAB 2: CONTEXT (GROUNDING) — contextInstructions, constraints, goals, attach from Library
             ---------------------------------------------------------------- */}
          {activeTab === 'context' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-8 space-y-4">
                {/* Context Instructions */}
                <div className="ds-tactile-card p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                        Chỉ dẫn Ngữ cảnh (Grounding Context Instructions)
                      </h3>
                      <p className="text-[12.5px] text-[#7C7465]">
                        Tự động nạp vào mọi phiên hội thoại AI Workspace, Research và Creative Studio của dự án
                      </p>
                    </div>
                    <TactileButton
                      variant="warm-bronze"
                      size="xs"
                      icon={<UploadCloud className="size-3.5" />}
                      onClick={() => setResourcePickerOpen(true)}
                    >
                      Đính kèm Tài liệu từ Library
                    </TactileButton>
                  </div>

                  <div className="space-y-2">
                    {[...currentProject.contextInstructions, ...localAddedRules].map(
                      (rule, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3.5 flex items-start gap-3 text-[13px]"
                        >
                          <span className="w-6 h-6 rounded-lg bg-[#1D1C27] text-[#FEFDFA] font-mono text-[11.5px] font-extrabold flex items-center justify-center shrink-0">
                            #{idx + 1}
                          </span>
                          <p className="text-[#1D1C27] font-medium leading-relaxed">{rule}</p>
                        </div>
                      )
                    )}
                  </div>

                  {/* Add new context instruction inline */}
                  <div className="pt-2 flex flex-col sm:flex-row gap-2">
                    <div className="flex-1">
                      <TactileInput
                        value={newContextRule}
                        onChange={(e) => setNewContextRule(e.target.value)}
                        placeholder="Thêm chỉ dẫn ngữ cảnh mới cho Agent (VD: Luôn kèm cảnh báo kiểm nghiệm da nhạy cảm)..."
                      />
                    </div>
                    <TactileButton
                      variant="primary-ink"
                      size="md"
                      icon={<Plus className="size-4" />}
                      onClick={handleAddRule}
                    >
                      Thêm chỉ dẫn
                    </TactileButton>
                  </div>
                </div>

                {/* Hard Safety & Domain Constraints */}
                <div className="ds-tactile-card p-5 space-y-3 border-[1.5px] border-[#C95B5B]">
                  <div className="flex items-center gap-2">
                    <Lock className="size-4 text-[#8A1C1C]" />
                    <h3 className="text-[16px] font-extrabold text-[#8A1C1C]">
                      Ràng buộc Cứng & Luật An toàn (Hard Constraints)
                    </h3>
                  </div>
                  <div className="space-y-2">
                    {currentProject.constraints.map((c, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-[#FCE6E6]/60 border border-[#C95B5B] p-3 flex items-start gap-2.5 text-[13px] text-[#8A1C1C]"
                      >
                        <ShieldAlert className="size-4 shrink-0 mt-0.5" />
                        <span className="font-bold">{c}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right 4 Columns: Grounding Documents Attached */}
              <div className="lg:col-span-4 space-y-4">
                <div className="ds-tactile-card p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[15.5px] font-extrabold text-[#1D1C27]">
                      Tài liệu Grounding đã gắn
                    </h3>
                    <TactileButton
                      variant="tactile-pill"
                      size="xs"
                      onClick={() => setResourcePickerOpen(true)}
                    >
                      + Chọn từ Kho
                    </TactileButton>
                  </div>
                  <div className="space-y-2.5">
                    {projectAssets.map((ast) => (
                      <div
                        key={ast.id}
                        className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1 text-[12.5px]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-[#1D1C27] truncate">
                            {ast.title}
                          </span>
                          <TactileSemanticBadge
                            tone={ast.status === 'verified' ? 'success' : 'warning'}
                          >
                            {ast.kind}
                          </TactileSemanticBadge>
                        </div>
                        <p className="font-mono text-[11px] text-[#7C7465] truncate">
                          {ast.filename} · {ast.sha256.slice(0, 18)}…
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------------
             TAB 3: TASKS (Các tác vụ thuộc dự án -> mở /tasks/[taskId] hoặc /live/[taskId])
             ---------------------------------------------------------------- */}
          {activeTab === 'tasks' && (
            <div className="ds-tactile-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                    Danh sách Tác vụ thuộc Dự án ({projectTasks.length})
                  </h3>
                  <p className="text-[12.5px] text-[#7C7465]">
                    Liên kết trực tiếp tới Task Center (4 tầng: Task → Run → Attempt → Step) và Live Workspace
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <TactileButton
                    variant="tactile-pill"
                    size="sm"
                    onClick={() => navigate('/tasks')}
                  >
                    Mở Task Center
                  </TactileButton>
                  <TactileButton
                    variant="warm-bronze"
                    size="sm"
                    onClick={() => navigate('/live')}
                  >
                    Mở Live Workspace
                  </TactileButton>
                </div>
              </div>

              <div className="space-y-3">
                {projectTasks.map((tk) => (
                  <div
                    key={tk.id}
                    className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded bg-[#1D1C27] text-[#FEFDFA] font-mono text-[11.5px] font-bold">
                          {tk.id}
                        </span>
                        <h4 className="text-[15px] font-extrabold text-[#1D1C27]">{tk.title}</h4>
                        <TactileSemanticBadge
                          tone={
                            tk.status === 'completed'
                              ? 'success'
                              : tk.status === 'awaiting_approval'
                              ? 'approval'
                              : tk.status === 'unknown_reconcile'
                              ? 'unknown'
                              : tk.status === 'partial'
                              ? 'warning'
                              : 'info'
                          }
                        >
                          {tk.status}
                        </TactileSemanticBadge>
                      </div>
                      <p className="text-[12.5px] text-[#4E4A40]">{tk.goal}</p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <TactileMetaChip label="Actor" value={tk.actorAccount} />
                        <TactileMetaChip label="Resource" value={tk.targetResource} />
                        <TactileMetaChip label="Tiến độ" value={tk.progressLabel} highlight />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <TactileButton
                        variant="tactile-pill"
                        size="sm"
                        onClick={() => {
                          setSelectedTaskId(tk.id);
                          navigate(`/tasks/${tk.id}`);
                        }}
                      >
                        Mở /tasks/{tk.id}
                      </TactileButton>
                      <TactileButton
                        variant="primary-ink"
                        size="sm"
                        onClick={() => {
                          setSelectedTaskId(tk.id);
                          navigate(`/live/${tk.id}`);
                        }}
                      >
                        Giám sát Live (/live/{tk.id})
                      </TactileButton>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------------
             TAB 4: RESOURCES (LIBRARY ASSETS & MEDIA INTEL)
             ---------------------------------------------------------------- */}
          {activeTab === 'resources' && (
            <div className="space-y-4">
              <div className="ds-tactile-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                      Kho Tài nguyên & Artifact liên kết ({projectAssets.length})
                    </h3>
                    <p className="text-[12.5px] text-[#7C7465]">
                      Khử trùng lặp bằng SHA-256 Fingerprint · Bảo vệ Delete Guard khi đang gắn với Studio/Publication
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <TactileButton
                      variant="tactile-pill"
                      size="sm"
                      onClick={() => setResourcePickerOpen(true)}
                    >
                      + Đính kèm từ Kho
                    </TactileButton>
                    <TactileButton
                      variant="warm-bronze"
                      size="sm"
                      onClick={() => navigate('/media-intelligence')}
                    >
                      Mở Media Intelligence
                    </TactileButton>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {projectAssets.map((ast) => (
                    <div
                      key={ast.id}
                      className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold text-[#6E582C]">
                            {ast.id} · {ast.kind.toUpperCase()}
                          </span>
                          <TactileSemanticBadge
                            tone={
                              ast.status === 'verified'
                                ? 'success'
                                : ast.status === 'missing_file'
                                ? 'error'
                                : 'warning'
                            }
                          >
                            {ast.status === 'verified'
                              ? 'SHA-256 Verified'
                              : ast.status === 'missing_file'
                              ? 'Missing File (Cần Relink)'
                              : 'PARTIAL'}
                          </TactileSemanticBadge>
                        </div>
                        <h4 className="text-[15px] font-extrabold text-[#1D1C27]">{ast.title}</h4>
                        <p className="font-mono text-[11.5px] text-[#7C7465] truncate">
                          {ast.filename} · {ast.sizeLabel}{' '}
                          {ast.duration ? `· ${ast.duration}` : ''} · {ast.sha256.slice(0, 22)}…
                        </p>
                        <p className="text-[12.5px] text-[#4E4A40]">{ast.previewSummary}</p>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DED6C6]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {ast.status === 'missing_file' ? (
                            <TactileButton
                              variant="warm-bronze"
                              size="xs"
                              onClick={() => relinkMissingAsset(ast.id)}
                            >
                              Relink tệp vật lý ngay
                            </TactileButton>
                          ) : (
                            <TactileButton
                              variant="tactile-pill"
                              size="xs"
                              onClick={() => setArtifactViewerOpen(true, ast.id)}
                            >
                              Xem nhanh Artifact
                            </TactileButton>
                          )}
                          <TactileButton
                            variant="tactile-pill"
                            size="xs"
                            onClick={() => navigate(`/library/assets/${ast.id}`)}
                          >
                            Chi tiết (/library/assets/{ast.id})
                          </TactileButton>
                        </div>

                        {ast.linkedAnalysisId && (
                          <TactileButton
                            variant="primary-ink"
                            size="xs"
                            onClick={() =>
                              navigate(`/media-intelligence/analyses/${ast.linkedAnalysisId}`)
                            }
                          >
                            Mở Phân tích Shot →
                          </TactileButton>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------------
             TAB 5: RESEARCH (Các phiên nghiên cứu -> bấm mở /research/res-kans-kol)
             ---------------------------------------------------------------- */}
          {activeTab === 'research' && (
            <div className="ds-tactile-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                    Các Phiên Nghiên cứu thuộc Dự án ({projectResearch.length})
                  </h3>
                  <p className="text-[12.5px] text-[#7C7465]">
                    Tách bạch 3 tầng nhận thức: Observation (Quan sát thật) · Inference (Suy dẫn) · Hypothesis (Giả thuyết)
                  </p>
                </div>
                <TactileButton
                  variant="warm-bronze"
                  size="sm"
                  onClick={() => navigate('/research/res-kans-kol')}
                >
                  Mở Bàn Nghiên cứu (/research/res-kans-kol)
                </TactileButton>
              </div>

              <div className="space-y-3.5">
                {projectResearch.map((res) => (
                  <div
                    key={res.id}
                    className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#1D1C27] text-[#FEFDFA] font-mono text-[11.5px] font-bold">
                          {res.id}
                        </span>
                        <h4 className="text-[15.5px] font-extrabold text-[#1D1C27]">{res.title}</h4>
                      </div>
                      <TactileSemanticBadge
                        tone={res.status === 'completed' ? 'success' : 'warning'}
                      >
                        {res.status} · {res.confidence}
                      </TactileSemanticBadge>
                    </div>

                    <p className="text-[13px] text-[#4E4A40] font-medium">{res.reportSummary}</p>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[12px]">
                      {res.findings.slice(0, 3).map((fd) => (
                        <div
                          key={fd.id}
                          className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3 space-y-1"
                        >
                          <span className="font-extrabold text-[#6E582C] uppercase text-[11px]">
                            [{fd.epistemicType}] · Tin cậy {fd.confidenceScore}%
                          </span>
                          <p className="text-[#1D1C27] font-semibold">{fd.statement}</p>
                          <p className="text-[11px] font-mono text-[#7C7465]">{fd.sourceCitation}</p>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#DED6C6]">
                      <span className="text-[12px] text-[#7C7465]">
                        Mẫu thu thập: {res.sampling}
                      </span>
                      <TactileButton
                        variant="primary-ink"
                        size="xs"
                        onClick={() => navigate(`/research/${res.id}`)}
                      >
                        Mở Phiên Nghiên cứu (/research/{res.id}) →
                      </TactileButton>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------------
             TAB 6: PRODUCTION (Studio Projects, Video Editor, Render Artifacts & Publications)
             ---------------------------------------------------------------- */}
          {activeTab === 'production' && (
            <div className="space-y-4">
              {/* Studio Projects */}
              <div className="ds-tactile-card p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                      1. Dự án Dựng phim (Studio Projects · 9 Stages)
                    </h3>
                    <p className="text-[12.5px] text-[#7C7465]">
                      Mỗi Studio Project sở hữu kịch bản phân cảnh, timeline đa làn và revision riêng biệt
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <TactileButton
                      variant="tactile-pill"
                      size="xs"
                      onClick={() => navigate('/studio/renders')}
                    >
                      Hàng đợi Render (/studio/renders)
                    </TactileButton>
                    <TactileButton
                      variant="warm-bronze"
                      size="xs"
                      onClick={() => navigate('/editor')}
                    >
                      Mở Video Editor (/editor)
                    </TactileButton>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {projectStudio.map((sp) => (
                    <div
                      key={sp.id}
                      className="rounded-[16px] bg-[#FCF0F4]/60 border-[1.5px] border-[#D686A1] p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#571A30] text-[#FEFDFA] font-mono text-[11px] font-bold">
                          {sp.id}
                        </span>
                        <TactileSemanticBadge tone="info">
                          Stage 0{sp.activeStageNumber}/09 · {sp.revision}
                        </TactileSemanticBadge>
                      </div>
                      <h4 className="text-[15.5px] font-extrabold text-[#1D1C27]">{sp.title}</h4>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <TactileMetaChip label="Method" value={sp.productionMethod} />
                        <TactileMetaChip label="Khung hình" value={sp.aspectRatio} />
                        <TactileMetaChip label="Thời lượng" value={`${sp.targetDurationSec}s`} />
                        <TactileMetaChip label="Hash" value={sp.fingerprint.slice(0, 18)} highlight />
                      </div>
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6B8C7]">
                        <TactileButton
                          variant="primary-ink"
                          size="xs"
                          onClick={() => navigate(`/studio/projects/${sp.id}`)}
                        >
                          Mở Creative Studio (/studio/projects/{sp.id})
                        </TactileButton>
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          onClick={() => navigate('/editor')}
                        >
                          Mở Timeline Editor (/editor)
                        </TactileButton>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Publications & Channels */}
              <div className="ds-tactile-card p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                      2. Lô Xuất bản Đa kênh & Đối soát Biên nhận (Publications)
                    </h3>
                    <p className="text-[12.5px] text-[#7C7465]">
                      Gắn chặt với Render Artifact qua SHA-256 Fingerprint & cổng duyệt Write Gate
                    </p>
                  </div>
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    onClick={() => navigate('/publishing')}
                  >
                    Mở Trung tâm Xuất bản (/publishing) →
                  </TactileButton>
                </div>

                <div className="space-y-2.5">
                  {projectPubs.map((pub) => (
                    <div
                      key={pub.id}
                      className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11.5px] font-bold text-[#6E582C]">
                            {pub.platform} · {pub.account}
                          </span>
                          <span className="text-[14px] font-extrabold text-[#1D1C27]">
                            {pub.title}
                          </span>
                          <TactileSemanticBadge
                            tone={
                              pub.status === 'Verified'
                                ? 'success'
                                : pub.status === 'UNKNOWN'
                                ? 'unknown'
                                : pub.status === 'Awaiting Approval'
                                ? 'approval'
                                : 'warning'
                            }
                          >
                            {pub.status}
                          </TactileSemanticBadge>
                        </div>
                        <p className="text-[12px] text-[#4E4A40]">{pub.reconcileNote}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {pub.status === 'UNKNOWN' && (
                          <TactileButton
                            variant="warm-bronze"
                            size="xs"
                            onClick={() => void reconcilePublicationViaEye(pub.id)}
                          >
                            Đối soát REA-MẮT ngay
                          </TactileButton>
                        )}
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          onClick={() => navigate(`/publishing/${pub.id}`)}
                        >
                          Chi tiết (/publishing/{pub.id})
                        </TactileButton>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ----------------------------------------------------------------
             TAB 7: HISTORY & EVIDENCE (Dòng thời gian sự kiện, revision & REA-MẮT)
             ---------------------------------------------------------------- */}
          {activeTab === 'history' && (
            <div className="space-y-4">
              <MiroEvidenceCard />

              <div className="ds-tactile-card p-5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                      Nhật ký Revision, Phê duyệt & Bằng chứng REA-MẮT
                    </h3>
                    <p className="text-[12.5px] text-[#7C7465]">
                      Toàn bộ dấu vết kiểm toán (Audit Trail) của chiến dịch {currentProject.code}
                    </p>
                  </div>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<Eye className="size-3.5" />}
                    onClick={() => setEvidenceInspectorOpen(true)}
                  >
                    Mở Thanh tra Bằng chứng REA
                  </TactileButton>
                </div>

                <div className="space-y-2.5">
                  {browserProfiles[0]?.eyeRecords.map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-extrabold text-[#1B3F60]">
                            [REA-MẮT EyeRecord] {rec.author}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[#EDE3CE] font-mono text-[11px] font-bold text-[#6E582C]">
                            Tag #{rec.tag}
                          </span>
                          <span className="font-mono text-[#7C7465]">post_id: {rec.post_id}</span>
                        </div>
                        <p className="text-[#1D1C27] font-medium">{rec.text}</p>
                      </div>
                      <TactileSemanticBadge tone={rec.fresh ? 'success' : 'warning'}>
                        {rec.capturedAt}
                      </TactileSemanticBadge>
                    </div>
                  ))}

                  {projectApprovals.map((appr) => (
                    <div
                      key={appr.id}
                      className="rounded-xl bg-[#FEFDFA] border border-[#D4B26A] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12.5px]"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-extrabold text-[#6B4D12]">
                            [Write Gate Approval] {appr.id}
                          </span>
                          <span className="font-bold text-[#1D1C27]">{appr.title}</span>
                        </div>
                        <p className="font-mono text-[11.5px] text-[#7C7465]">
                          Actor: {appr.account} · {appr.revision} · {appr.fingerprint.slice(0, 22)}…
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <TactileSemanticBadge
                          tone={
                            appr.status === 'approved'
                              ? 'success'
                              : appr.status === 'pending'
                              ? 'approval'
                              : 'error'
                          }
                        >
                          {appr.status.toUpperCase()}
                        </TactileSemanticBadge>
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          onClick={() => navigate(`/approvals/${appr.id}`)}
                        >
                          Chi tiết →
                        </TactileButton>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
