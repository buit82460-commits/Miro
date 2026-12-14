"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clapperboard,
  Clock,
  Cpu,
  Download,
  Eye,
  FileCheck2,
  FileText,
  Film,
  FolderKanban,
  GitBranch,
  Layers,
  Lock,
  Mic,
  Music,
  Play,
  Plus,
  RefreshCw,
  Scissors,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Subtitles,
  Unlock,
  UserCheck,
  Video,
  Volume2,
  Wand2,
  XCircle,
} from 'lucide-react';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import {
  TactileButton,
  TactileFormField,
  TactileInput,
  TactileMetaChip,
  TactileModal,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';
import { StudioService } from '@/lib/services/studio.service';

// Chuẩn hoá lỗi BE/BFF thành message đọc được (envelope FastAPI 422 hoặc MiroApiError).
function friendlyBeError(e: unknown): string {
  if (e && typeof e === 'object') {
    const err = e as { message?: string; body?: { detail?: unknown; error?: { message?: string } } };
    const detail = err.body?.detail;
    if (typeof detail === 'string') return detail;
    if (detail && typeof detail === 'object') return JSON.stringify(detail).slice(0, 160);
    const em = err.body?.error?.message ?? err.message;
    if (em) return String(em).slice(0, 160);
  }
  return 'Không nối được BE :8770';
}
import {
  useMiroScenario,
  type ProductionMethodId,
  type ScenarioStudioProject,
} from '@/lib/scenario/kans377-scenario';

/* ============================================================================
   1. 7 PRODUCTION METHODS SPECIFICATION (Creative Production Platform)
   ============================================================================ */

export interface ProductionMethodSpec {
  id: ProductionMethodId;
  code: string;
  title: string;
  shortLabel: string;
  trackBadge: string;
  description: string;
  adapterName: string;
  requiresPaidApproval?: boolean;
  highlightFeature: string;
}

export const PRODUCTION_METHODS: ProductionMethodSpec[] = [
  {
    id: 'kol_footage',
    code: 'M1',
    title: '1. Tận dụng footage KOL (KOL Footage Assembly)',
    shortLabel: '1. Tận dụng footage KOL',
    trackBadge: 'Track A · Verified',
    description:
      'Lắp ráp các cảnh quay KOL đã xác minh Level 2 (ast-kans-kol-01, ast-kans-kol-02) kết hợp thẻ đồ họa khoa học da liễu.',
    adapterName: 'miro/studio/kol_assembler',
    highlightFeature: '19 Shots Verified + INCI Graphic Overlay',
  },
  {
    id: 'video_remake',
    code: 'M2',
    title: '2. Video Remake (Shot-by-Shot Structural Remake)',
    shortLabel: '2. Video Remake',
    trackBadge: 'Track A/B · Hybrid',
    description:
      'Giữ nguyên nhịp cắt 16 shots từ video mẫu KANS 377 nhưng thay toàn bộ lời thoại, voiceover TTS và phụ đề theo góc tiếp cận mới.',
    adapterName: 'miro/studio/remake_planner',
    highlightFeature: 'Khóa nhịp Timecode + Revoice LUFS',
  },
  {
    id: 'ai_video',
    code: 'M3',
    title: '3. Video AI (Track B/C Demo Adapter · Paid Generation Gate)',
    shortLabel: '3. Video AI (Paid Gate)',
    trackBadge: 'Track B/C · Approval Gate',
    description:
      'Sinh B-Roll cận cảnh giọt serum 377 và mô phỏng cấu trúc biểu bì bằng AI Video. Bắt buộc qua cổng require_generation_approval.',
    adapterName: 'miro/media_intel/vlm_gen_adapter',
    requiresPaidApproval: true,
    highlightFeature: 'Cổng duyệt ngân sách $0.24 / 2 clips',
  },
  {
    id: 'fashion_video',
    code: 'M4',
    title: '4. Video Thời trang (Outfit & Pose Continuity)',
    shortLabel: '4. Video Thời trang',
    trackBadge: 'Track B · Continuity Lock',
    description:
      'Kiểm soát tính liên tục của trang phục, ánh sáng studio 5200K và dáng chuyển động giữa các phân cảnh lookbook.',
    adapterName: 'miro/studio/fashion_continuity',
    highlightFeature: 'Outfit & Pose Reference Lock',
  },
  {
    id: 'ai_short_drama',
    code: 'M5',
    title: '5. AI Short Drama (Character Sheets & Scene Continuity)',
    shortLabel: '5. AI Short Drama',
    trackBadge: 'Track B · Multi-Episode',
    description:
      'Sản xuất phim ngắn nhiều tập (Chuyện Phòng Lab Da Liễu) với bảng khóa nhân vật (Character Sheet) và bối cảnh xuyên suốt.',
    adapterName: 'miro/studio/drama_director',
    requiresPaidApproval: true,
    highlightFeature: 'Character Sheet & Multi-Scene Continuity',
  },
  {
    id: 'manual_editing',
    code: 'M6',
    title: '6. Chỉnh sửa thủ công (Manual Timeline Pro Editing)',
    shortLabel: '6. Chỉnh sửa thủ công',
    trackBadge: 'Track A · Full Control',
    description:
      'Can thiệp trực tiếp trên Timeline 5 lớp, cắt ghép chính xác từng phần mười giây, chỉnh keyframe, EQ và burn-in SRT.',
    adapterName: 'miro/studio/timeline_engine',
    highlightFeature: '5-Track Non-Destructive Revision rev-4',
  },
  {
    id: 'batch_production',
    code: 'M7',
    title: '7. Sản xuất hàng loạt (Parameterized Batch Templates)',
    shortLabel: '7. Sản xuất hàng loạt',
    trackBadge: 'Track A · High Throughput',
    description:
      'Nhân bản từ 1 Master Template ra nhiều biến thể Hook 3 giây đầu và CTA riêng cho Threads, TikTok, Facebook Reels.',
    adapterName: 'miro/studio/batch_matrix',
    highlightFeature: 'Parameterized Hook × Platform Matrix',
  },
];

/* ============================================================================
   2. DEFAULT 9 STAGES FALLBACK (For Studio Projects with empty stage arrays)
   ============================================================================ */

const DEFAULT_NINE_STAGES: ScenarioStudioProject['stages'] = [
  {
    stageNumber: 1,
    id: 'stg-01',
    title: '01. Creative Brief',
    status: 'completed',
    summary: 'Sản phẩm KANS 377, đối tượng, mục tiêu, product facts & constraints đã xác minh.',
    deliverableCount: 1,
  },
  {
    stageNumber: 2,
    id: 'stg-02',
    title: '02. Research & Insights',
    status: 'completed',
    summary: 'Liên kết phiên nghiên cứu res-kans-kol & phân tích ana-kans-01 kèm phản chứng.',
    deliverableCount: 3,
  },
  {
    stageNumber: 3,
    id: 'stg-03',
    title: '03. Creative Exploration',
    status: 'completed',
    summary: 'Khám phá và chọn góc tiếp cận sáng tạo (Khoa học da liễu, Kết cấu thật, Tối giản).',
    deliverableCount: 3,
  },
  {
    stageNumber: 4,
    id: 'stg-04',
    title: '04. Scripts & Storyboards',
    status: 'active',
    summary: 'So sánh kịch bản v1, v2, v3, lời thoại, phân cảnh và chốt Creative Decisions.',
    deliverableCount: 3,
  },
  {
    stageNumber: 5,
    id: 'stg-05',
    title: '05. Production Planning',
    status: 'pending',
    summary: '4 nhóm References, bảng Shot Mapping nối câu thoại với sourceShotId, Prompts & Voiceover.',
    deliverableCount: 16,
  },
  {
    stageNumber: 6,
    id: 'stg-06',
    title: '06. Production Workspace',
    status: 'pending',
    summary: 'Media Bins, công cụ TTS/Revoice, Dịch phụ đề song ngữ, Tách nhạc nền & Beat Detection.',
    deliverableCount: 8,
  },
  {
    stageNumber: 7,
    id: 'stg-07',
    title: '07. Video Editor (Timeline)',
    status: 'pending',
    summary: 'Bàn dựng 5 tracks đồng bộ trực tiếp với /editor ở mức Focused.',
    deliverableCount: 5,
  },
  {
    stageNumber: 8,
    id: 'stg-08',
    title: '08. Review & Export',
    status: 'pending',
    summary: 'So sánh Reference gốc, hàng đợi Render SHA-256 (1080x1920) & Artifact Viewer.',
    deliverableCount: 2,
  },
  {
    stageNumber: 9,
    id: 'stg-09',
    title: '09. Publishing Handoff',
    status: 'needs_approval',
    summary: 'Bàn giao Render Artifact ast-kans-render-v2 (rev-4 + SHA-256) sang /publishing/compose.',
    deliverableCount: 2,
  },
];

/* ============================================================================
   3. CREATIVE STUDIO WORKSPACE PROPS & MAIN COMPONENT
   ============================================================================ */

export interface CreativeStudioWorkspaceProps {
  initialView?: 'workspace' | 'projects' | 'renders';
  projectIdFromRoute?: string;
  assetIdFromRoute?: string;
  initialStageNumber?: number;
}

export function CreativeStudioWorkspace({
  initialView = 'workspace',
  projectIdFromRoute,
  assetIdFromRoute,
  initialStageNumber,
}: CreativeStudioWorkspaceProps) {
  const navigate = useNavigate();
  const {
    activeProject,
    studioProjects,
    selectedStudioProject,
    selectedStudioProjectId,
    setSelectedStudioProjectId,
    advanceStudioStage,
    setStudioProductionMethod,
    assets,
    mediaAnalyses,
    researchSessions,
    approvals,
    approveRequest,
    setResourcePickerOpen,
    setArtifactViewerOpen,
    setEvidenceInspectorOpen,
  } = useMiroScenario();

  // Synchronize route projectId if provided
  React.useEffect(() => {
    if (projectIdFromRoute && studioProjects.some((p) => p.id === projectIdFromRoute)) {
      setSelectedStudioProjectId(projectIdFromRoute);
    }
  }, [projectIdFromRoute, studioProjects, setSelectedStudioProjectId]);

  // Synchronize initialStageNumber (e.g., /studio/renders -> stage 8)
  React.useEffect(() => {
    if (initialStageNumber && selectedStudioProject) {
      advanceStudioStage(selectedStudioProject.id, initialStageNumber);
    }
  }, [initialStageNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  const [viewTab, setViewTab] = useState<'workspace' | 'projects' | 'renders'>(initialView);
  const [selectedAngleId, setSelectedAngleId] = useState<string>('ang-01');
  const [approvedScriptId, setApprovedScriptId] = useState<string>('scr-a');
  const [creativeDecisionNote, setCreativeDecisionNote] = useState<string>(
    'Ưu tiên Góc 1 (Khoa học Da liễu) kết hợp Shot #4 test thẩm thấu thực tế 15 giây trên mu bàn tay; thêm cảnh báo chống nắng ban ngày.'
  );
  const [ttsVoice, setTtsVoice] = useState<string>('Nữ Hà Nội · Điềm tĩnh Khoa học (-14 LUFS)');
  const [ttsSampleText, setTtsSampleText] = useState<string>(
    'Tổ hợp 377 kết hợp Tranexamic Acid và Niacinamide giúp vừa ức chế gốc, vừa ngăn vận chuyển melanin lên bề mặt da.'
  );
  const [stemStatus, setStemStatus] = useState<string>('Đã tách 2 Stems: Vocal (-14 LUFS) & Acoustic BGM (-26 LUFS) · 118 BPM');
  const [actionToast, setActionToast] = useState<string | null>(null);
  const [newProjectModalOpen, setNewProjectModalOpen] = useState<boolean>(false);
  const [newProjectTitle, setNewProjectTitle] = useState<string>('');
  const [creatingProject, setCreatingProject] = useState<boolean>(false);
  const [canceledRenderIds, setCanceledRenderIds] = useState<string[]>([]);
  // UX-C: progressive disclosure — asset bins / advanced settings gọn mặc định
  const [methodsExpanded, setMethodsExpanded] = useState<boolean>(false);
  const [refsExpanded, setRefsExpanded] = useState<boolean>(false);
  const [previewsExpanded, setPreviewsExpanded] = useState<boolean>(false);
  const [customRenderQueue, setCustomRenderQueue] = useState<
    { id: string; version: string; resolution: string; status: 'completed' | 'rendering' | 'queued' | 'queued-demo' | 'canceled'; sha256: string; outputAssetId?: string }[]
  >([]);

  // Legacy Backend bridge state for /media compatibility
  const [beVideoId, setBeVideoId] = useState<string>(assetIdFromRoute ?? 'stu-kans-review-01');
  const [beProbeStatus, setBeProbeStatus] = useState<string | null>(null);
  const [beSourceUrl, setBeSourceUrl] = useState<string>('');
  const [handoffTranscript, setHandoffTranscript] = useState<string>('');

  const currentProject = useMemo(() => {
    if (projectIdFromRoute) {
      const found = studioProjects.find((p) => p.id === projectIdFromRoute);
      if (found) return found;
    }
    return selectedStudioProject ?? studioProjects[0];
  }, [projectIdFromRoute, studioProjects, selectedStudioProject]);

  // Fallback to primary KANS 377 data if secondary project has empty arrays
  // Batch 00.1 — Data Honesty: demo tắt → studioProjects rỗng → dùng sentinel đủ shape, không sập prerender.
  const primaryTemplateProject = studioProjects[0] ?? selectedStudioProject ?? ({ id: '', stages: [], activeStageNumber: 0, creativeAngles: [], scriptVariants: [], references: [], shotMappings: [], timelineClips: [], renderQueue: [], productionMethod: 'manual_editing' } as unknown as (typeof studioProjects)[number]);
  const stages = currentProject.stages.length > 0 ? currentProject.stages : DEFAULT_NINE_STAGES;
  const activeStage = currentProject.activeStageNumber || 7;
  const creativeAngles =
    currentProject.creativeAngles.length > 0
      ? currentProject.creativeAngles
      : primaryTemplateProject.creativeAngles;
  const scriptVariants =
    currentProject.scriptVariants.length > 0
      ? currentProject.scriptVariants
      : primaryTemplateProject.scriptVariants;
  const references =
    currentProject.references.length > 0
      ? currentProject.references
      : primaryTemplateProject.references;
  const shotMappings =
    currentProject.shotMappings.length > 0
      ? currentProject.shotMappings
      : primaryTemplateProject.shotMappings;
  const timelineClips =
    currentProject.timelineClips.length > 0
      ? currentProject.timelineClips
      : primaryTemplateProject.timelineClips;
  const renderQueue = useMemo(() => {
    const base =
      currentProject.renderQueue.length > 0
        ? currentProject.renderQueue
        : primaryTemplateProject.renderQueue;
    return [...customRenderQueue, ...base].map((r) =>
      canceledRenderIds.includes(r.id) ? { ...r, status: 'canceled' as const } : r
    );
  }, [currentProject.renderQueue, primaryTemplateProject.renderQueue, customRenderQueue, canceledRenderIds]);

  const currentMethodSpec =
    PRODUCTION_METHODS.find((m) => m.id === currentProject.productionMethod) ??
    PRODUCTION_METHODS[0];

  const primaryResearch = researchSessions.find((r) => r.id === 'res-kans-kol') ?? researchSessions[0] ?? ({ id: '', findings: [], counterevidence: [], sources: [], comparison: [] } as unknown as (typeof researchSessions)[number]);
  const primaryAnalysis = mediaAnalyses.find((a) => a.id === 'ana-kans-01') ?? mediaAnalyses[0] ?? ({ id: '', assetId: '', projectId: '', title: 'Chưa có phân tích', verificationLevel: 'Level 1 Partial (Audio-only)', status: 'partial', adapterUsed: 'miro/media_intel', durationSec: 0, shotCount: 0, femaleVoiceRatio: '', bpmEstimate: 0, observedFacts: [], derivedInsights: [], residualUnknowns: [], shots: [], audioStems: [] } as unknown as (typeof mediaAnalyses)[number]);
  const paidGenApproval = approvals.find((a) => a.id === 'appr-kans-vlm-02') ?? approvals[0];

  const handleSelectStage = (stageNumber: number) => {
    advanceStudioStage(currentProject.id, stageNumber);
    setViewTab('workspace');
    setActionToast(`Đã chuyển trực tiếp sang Giai đoạn 0${stageNumber} (${stages.find((s) => s.stageNumber === stageNumber)?.title ?? ''}).`);
  };

  const handleSelectMethod = (method: ProductionMethodId) => {
    setStudioProductionMethod(currentProject.id, method);
    const spec = PRODUCTION_METHODS.find((m) => m.id === method);
    setActionToast(
      `Đã kích hoạt Phương pháp sản xuất: ${spec?.title ?? method}${
        spec?.requiresPaidApproval ? ' — Lưu ý cổng require_generation_approval cho tác vụ trả phí.' : ''
      }`
    );
  };

  const handleQueueNewRender = () => {
    // Submit thật qua BE POST /studio/render (video_id từ ô "Nhập video_id..."/project
    // BE vừa tạo). BE chưa có render.done cho video này → lỗi BE hiện nguyên văn (fail-closed),
    // không queue bản demo giả.
    const videoId = beVideoId.trim();
    if (!videoId) {
      setActionToast('Cần video_id BE thật (ô "Nhập video_id..." ở thanh Backend Studio) trước khi render.');
      return;
    }
    setActionToast(`Đang submit render thật qua BE POST /studio/render (${videoId})…`);
    void (async () => {
      try {
        const data = await StudioService.render(videoId);
        const newId = data.render_id ?? `render-${videoId}`;
        setCustomRenderQueue((prev) => [
          {
            id: newId,
            version: `v3 · ${currentProject.revision} (BE POST /studio/render)`,
            resolution: '1080x1920 · MP4 H.264 (60fps)',
            status: data.status === 'completed' ? 'completed' : 'rendering',
            sha256: data.output ?? 'BE render — chưa có sha256 trong response',
            outputAssetId: 'ast-kans-render-v2',
          },
          ...prev,
        ]);
        setActionToast(
          `BE render ${newId}: ${data.status}${data.message ? ` — ${data.message}` : ''}`,
        );
      } catch (e) {
        setActionToast(`Render BE thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const handleCancelRender = (renderId: string) => {
    setCanceledRenderIds((prev) => [...prev, renderId]);
    // Hủy pipeline BE cho video_id hiện tại (POST /studio/cancel); lỗi BE hiện nguyên văn,
    // hàng đợi local vẫn đánh dấu canceled như trước nhưng không giả vờ BE đã xác nhận.
    void (async () => {
      try {
        await StudioService.cancel(beVideoId.trim() || currentProject.id);
        setActionToast(`Đã gửi BE POST /studio/cancel — hủy tiến trình Render ${renderId} an toàn.`);
      } catch (e) {
        setActionToast(`Đã đánh dấu hủy local ${renderId}; BE cancel báo lỗi: ${friendlyBeError(e)}`);
      }
    })();
  };

  const handleStage09Handoff = () => {
    // Stage 09 "Publishing Handoff": submit thật qua BE POST /studio/submit trước khi
    // chuyển sang Publishing Compose; BE chưa có render.done → lỗi BE hiện nguyên văn, giữ nguyên UI (không navigate).
    const videoId = beVideoId.trim();
    if (!videoId) {
      setActionToast('Cần video_id BE thật (ô "Nhập video_id..." ở thanh Backend Studio) trước khi bàn giao.');
      return;
    }
    setActionToast(`Đang submit bàn giao qua BE POST /studio/submit (${videoId})…`);
    void (async () => {
      try {
        const data = await StudioService.submit(videoId, {
          title: currentProject.title,
          description: currentProject.fingerprint,
          tags: 'kans377',
        });
        setActionToast(
          `Đã submit BE: ${data.message ?? data.status ?? 'awaiting_review'} — chuyển sang Publishing Compose.`,
        );
        navigate('/publishing/compose');
      } catch (e) {
        setActionToast(`Submit BE thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const handleResolveSource = () => {
    const source = beSourceUrl.trim();
    if (!source) { setActionToast('Cần nhập Source URL trước khi Resolve.'); return; }
    setActionToast(`Đang gọi BE GET /studio/resolve?source=… (${source})…`);
    void (async () => {
      try {
        const data = await StudioService.resolve(source);
        setActionToast(`BE resolve: ${JSON.stringify(data)}`);
      } catch (e) {
        setActionToast(`Resolve BE thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const handlePlatformSource = () => {
    const source = beSourceUrl.trim();
    if (!source) { setActionToast('Cần nhập Source URL trước khi kiểm tra Platform.'); return; }
    setActionToast(`Đang gọi BE GET /studio/platform?source=… (${source})…`);
    void (async () => {
      try {
        const data = await StudioService.platform(source);
        setActionToast(`BE platform: ${JSON.stringify(data)}`);
      } catch (e) {
        setActionToast(`Platform BE thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const handlePipelineUnblock = () => {
    const videoId = beVideoId.trim() || currentProject.id;
    setActionToast(`Đang gọi BE POST /studio/pipeline/unblock (${videoId})…`);
    void (async () => {
      try {
        const data = await StudioService.pipelineUnblock(videoId);
        setActionToast(`BE pipeline/unblock: ${data.message ?? data.status ?? 'ok'} — ${JSON.stringify(data).slice(0, 160)}`);
      } catch (e) {
        setActionToast(`Pipeline unblock BE thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const handleHandoff = () => {
    const videoId = beVideoId.trim();
    const transcript = handoffTranscript.trim();
    if (!videoId) { setActionToast('Cần video_id BE thật (ô video_id ở thanh Backend Studio) trước khi Handoff.'); return; }
    if (!transcript) { setActionToast('Chưa có transcript/segments thật — không gọi BE Handoff với dữ liệu giả.'); return; }
    setActionToast(`Đang gọi BE POST /studio/handoff (${videoId})…`);
    void (async () => {
      try {
        const data = await StudioService.handoff(videoId, {
          title: currentProject.title,
          description: currentProject.fingerprint,
          tags: 'kans377',
          transcript,
          language: 'vi',
        });
        setActionToast(`BE handoff: ${data.message ?? data.status ?? 'ok'} — ${JSON.stringify(data).slice(0, 160)}`);
      } catch (e) {
        setActionToast(`Handoff BE thất bại: ${friendlyBeError(e)}`);
      }
    })();
  };

  const probeBackendStudioProject = async () => {
    // FE-C: probe BE Studio thật qua GET /studio/project/{id} — 404/409 là
    // kết quả thật (G-STUDIO-01: chưa có project thật), không fallback fixture.
    if (!beVideoId.trim()) return;
    setBeProbeStatus('Đang kiểm tra BE GET /studio/project/{id}…');
    try {
      const res = await fetch(`/api/studio/project/${encodeURIComponent(beVideoId.trim())}`);
      const data = await res.json().catch(() => null);
      const detail = (data as { detail?: string; ok?: boolean; error?: { code?: string; message?: string } } | null);
      if (res.ok) {
        setBeProbeStatus(`BE Online (200): project ${beVideoId} tồn tại — ${JSON.stringify(data).slice(0, 160)}`);
      } else {
        setBeProbeStatus(
          `BE trả ${res.status} (kết quả thật, không fixture): ${detail?.detail ?? detail?.error?.message ?? 'unknown'} — chưa có project này; tạo project thật qua nút "+ Khởi tạo Studio Project" (POST /studio/project, BE 181ebd2).`
        );
      }
    } catch {
      setBeProbeStatus('Không nối được BE :8770 — kiểm tra BE rồi thử lại (fail-closed, không dùng fixture thay).');
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1600px] mx-auto" data-testid="creative-studio-workspace">
      {/* 1. 4-Dimensional State Bar */}
      <FourDimStateBar
        screenTitle="Creative Studio (9-Stage & 7 Production Methods)"
        maturity="Verified"
        track={currentMethodSpec.requiresPaidApproval ? 'Track B' : 'Track A'}
        customDomainLabel={`Studio ${currentProject.id} · Stage 0${activeStage}/09 · ${currentProject.revision}`}
        customEvidenceLabel={`REA-MEDIA (${(primaryAnalysis.verificationLevel ?? '').split(' ')[0] ?? ''} ${(primaryAnalysis.verificationLevel ?? '').split(' ')[1] ?? ''})`}
      />

      {/* 2. Project Context & 11-Step Journey Stepper */}
      <ProjectContextBar showJourneyStepper />

      {/* 3. Tactile Page Header Banner (Dusty Pink Module Ramp) */}
      <TactilePageHeader
        topic="media-studio"
        moduleColor="pink"
        title="Xưởng Sáng Tạo Đa Phương Thức 9 Giai Đoạn."
        subtitle={`Dự án Studio: ${currentProject.title} (${currentProject.id}) · Phương pháp: ${currentMethodSpec.shortLabel} · Khóa phiên bản: ${currentProject.revision} (${currentProject.fingerprint.slice(0, 20)}…)`}
        pills={[
          {
            id: 'workspace',
            label: `Bàn làm việc 9 Giai đoạn (Đang ở 0${activeStage})`,
            icon: <Clapperboard className="size-3.5" />,
            active: viewTab === 'workspace',
            onClick: () => setViewTab('workspace'),
          },
          {
            id: 'projects',
            label: `Danh sách Studio Projects (${studioProjects.length})`,
            icon: <FolderKanban className="size-3.5" />,
            active: viewTab === 'projects',
            onClick: () => setViewTab('projects'),
          },
          {
            id: 'renders',
            label: `Review & Hàng đợi Render (${renderQueue.length})`,
            icon: <Film className="size-3.5" />,
            active: viewTab === 'renders',
            onClick: () => {
              setViewTab('renders');
              advanceStudioStage(currentProject.id, 8);
            },
          },
          {
            id: 'editor',
            label: 'Mở Bàn dựng Video Editor 5-Track (/editor)',
            icon: <Scissors className="size-3.5" />,
            active: false,
            onClick: () => navigate(`/editor?project=${currentProject.id}`),
          },
        ]}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <TactileButton
              variant="tactile-pill"
              size="sm"
              icon={<Plus className="size-4" />}
              onClick={() => setNewProjectModalOpen(true)}
            >
              + Dự án Studio mới
            </TactileButton>
            <TactileButton
              variant="primary-ink"
              size="sm"
              icon={<Scissors className="size-4" />}
              onClick={() => navigate(`/editor?project=${currentProject.id}`)}
            >
              Mở Video Editor
            </TactileButton>
            <TactileButton
              variant="warm-bronze"
              size="sm"
              icon={<Send className="size-4" />}
              onClick={() => {
                advanceStudioStage(currentProject.id, 9);
                navigate('/publishing/compose');
              }}
            >
              Bàn giao Xuất bản (rev-4)
            </TactileButton>
          </div>
        }
      />

      {/* Action Feedback Toast Banner */}
      {actionToast && (
        <div className="rounded-[14px] bg-[#FEFDFA] border-[1.5px] border-[#8B713E] px-4 py-2.5 flex items-center justify-between gap-3 shadow-[0_2px_0_#8B713E]">
          <div className="flex items-center gap-2 text-[13px] font-bold text-[#1D1C27]">
            <CheckCircle2 className="size-4 text-[#185C37] shrink-0" />
            <span>{actionToast}</span>
          </div>
          <TactileButton variant="ghost" size="xs" onClick={() => setActionToast(null)}>
            Đóng
          </TactileButton>
        </div>
      )}

      {/* ====================================================================
          SECTION A: STUDIO PROJECT SWITCHER & 7 PRODUCTION METHODS SELECTOR
          ==================================================================== */}
      <div className="ds-section-tray p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-extrabold text-[#1D1C27]">
              7 Phương Pháp Sản Xuất Trên Cùng Nền Tảng Dùng Chung.
            </h2>
            <p className="text-[12.5px] text-[#4E4A40]">
              Chọn dự án Studio và chuyển đổi linh hoạt giữa 7 phương pháp sản xuất theo chuẩn <code className="font-mono font-bold">content3.md §8</code>. Mọi phân tích media đi qua adapter <code className="font-mono font-bold">miro/media_intel</code>.
            </p>
          </div>

          {/* Studio Project Selector Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[12px] font-extrabold text-[#6E582C]">Studio Project:</span>
            {studioProjects.map((sp) => {
              const isSelected = sp.id === currentProject.id;
              return (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    setSelectedStudioProjectId(sp.id);
                    setActionToast(`Đã chọn Studio Project: ${sp.title} (${sp.id})`);
                  }}
                  className={`px-3 py-1 rounded-full text-[12px] font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27] shadow-[0_2px_0_#0B0A10]'
                      : 'bg-[#FEFDFA] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                  }`}
                >
                  {sp.id} · {sp.revision}
                </button>
              );
            })}
          </div>
        </div>

        {/* 7 Production Methods Cards Grid — collapsible, gọn mặc định */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <p className="text-[12px] text-[#4E4A40]">
            Đang dùng: <strong className="text-[#1D1C27]">{currentMethodSpec.shortLabel}</strong> · {currentMethodSpec.highlightFeature}
          </p>
          <button
            type="button"
            onClick={() => setMethodsExpanded((v) => !v)}
            aria-expanded={methodsExpanded}
            className="px-2.5 py-1 rounded-full bg-[#FEFDFA] text-[#4E4A40] border border-[#CFC4B0] text-[11.5px] font-bold hover:bg-[#FAF5EC] cursor-pointer flex items-center gap-1"
          >
            <ChevronDown className={`size-3.5 transition-transform ${methodsExpanded ? 'rotate-180' : ''}`} />
            {methodsExpanded ? 'Thu gọn 7 phương pháp' : 'Xem 7 phương pháp'}
          </button>
        </div>
        {methodsExpanded && (
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-2.5"
          data-testid="production-methods-bar"
        >
          {PRODUCTION_METHODS.map((method) => {
            const isActive = currentProject.productionMethod === method.id;
            return (
              <button
                key={method.id}
                type="button"
                data-testid={`production-method-${method.id}`}
                onClick={() => handleSelectMethod(method.id)}
                className={`text-left rounded-[16px] p-3 border-[1.5px] transition-all cursor-pointer flex flex-col justify-between gap-2 ${
                  isActive
                    ? 'bg-[#F1D1DB] border-[#571A30] shadow-[0_3px_0_#571A30] -translate-y-0.5'
                    : 'bg-[#FEFDFA] border-[#CFC4B0] hover:bg-[#FAF5EC] hover:border-[#8B713E]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="px-2 py-0.5 rounded-md bg-[#1D1C27] text-[#FEFDFA] font-mono text-[10.5px] font-extrabold">
                      {method.code}
                    </span>
                    <TactileSemanticBadge
                      tone={
                        method.requiresPaidApproval
                          ? 'approval'
                          : isActive
                          ? 'success'
                          : 'neutral'
                      }
                      dot={false}
                    >
                      {method.requiresPaidApproval ? 'Paid Gate' : isActive ? 'Đang dùng' : 'Sẵn sàng'}
                    </TactileSemanticBadge>
                  </div>
                  <h3 className="text-[13px] font-extrabold text-[#1D1C27] leading-snug pt-0.5">
                    {method.shortLabel}
                  </h3>
                  <p className="text-[11.5px] text-[#4E4A40] line-clamp-2 leading-snug">
                    {method.description}
                  </p>
                </div>

                <div className="pt-1.5 border-t border-[#DED6C6]/80 flex items-center justify-between text-[10.5px] font-mono text-[#6E582C]">
                  <span className="truncate">{method.highlightFeature}</span>
                </div>
              </button>
            );
          })}
        </div>
        )}

        {/* Paid Generation Approval Gate Banner when AI Video or AI Short Drama is selected */}
        {currentMethodSpec.requiresPaidApproval && (
          <div className="rounded-[16px] bg-[#F7ECD5] border-[1.5px] border-[#D4B26A] p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="size-5 text-[#6B4D12] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[13.5px] font-extrabold text-[#1D1C27]">
                    Cổng Kiểm Soát Sinh Media Trả Phí (`require_generation_approval`)
                  </span>
                  <TactileSemanticBadge tone={paidGenApproval.status === 'approved' ? 'success' : 'approval'}>
                    {paidGenApproval.status === 'approved'
                      ? 'Đã cấp phép ($0.24 / 2 clips)'
                      : 'Chờ phê duyệt ngân sách'}
                  </TactileSemanticBadge>
                </div>
                <p className="text-[12px] text-[#4E4A40]">
                  Luật cứng REA-MEDIA: VLM / Remake / AI Video Generation trả phí cấm tự động chạy ngầm — bắt buộc gắn Approval Token đúng task (<code className="font-mono font-bold">{paidGenApproval.id}</code>).
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {paidGenApproval.status !== 'approved' && (
                <TactileButton
                  variant="warm-bronze"
                  size="xs"
                  onClick={() => approveRequest(paidGenApproval.id)}
                >
                  Phê duyệt Ngân sách AI Video
                </TactileButton>
              )}
              <TactileButton
                variant="tactile-pill"
                size="xs"
                onClick={() => navigate('/approvals')}
              >
                Xem Trung tâm Phê duyệt
              </TactileButton>
            </div>
          </div>
        )}
      </div>

      {/* ====================================================================
          SECTION B: STUDIO PROJECTS DIRECTORY VIEW (/studio/projects)
          ==================================================================== */}
      {viewTab === 'projects' && (
        <div className="ds-tactile-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-extrabold text-[#1D1C27]">
                Danh Bạ Dự Án Creative Studio ({studioProjects.length}).
              </h2>
              <p className="text-[13px] text-[#4E4A40]">
                Mỗi dự án Studio lưu giữ độc lập 9 giai đoạn, phương pháp sản xuất, mã phiên bản Revision và SHA-256 Fingerprint.
              </p>
            </div>
            <TactileButton
              variant="warm-bronze"
              size="sm"
              icon={<Plus className="size-4" />}
              onClick={() => setNewProjectModalOpen(true)}
            >
              + Khởi tạo Studio Project
            </TactileButton>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {studioProjects.map((sp) => {
              const methodSpec = PRODUCTION_METHODS.find((m) => m.id === sp.productionMethod) ?? PRODUCTION_METHODS[0];
              const isSelected = sp.id === currentProject.id;
              return (
                <div
                  key={sp.id}
                  className={`rounded-[18px] p-4 border-[1.5px] space-y-3 transition-all ${
                    isSelected
                      ? 'bg-[#FAF5EC] border-[#6E582C] shadow-[0_3px_0_#6E582C]'
                      : 'bg-[#FEFDFA] border-[#CFC4B0]'
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[12px] font-extrabold text-[#6E582C]">
                          {sp.id}
                        </span>
                        <TactileSemanticBadge
                          tone={sp.status === 'ready_for_export' ? 'success' : 'info'}
                        >
                          {sp.status === 'ready_for_export' ? 'Ready for Export (rev-4)' : 'In Production'}
                        </TactileSemanticBadge>
                      </div>
                      <h3 className="text-[16px] font-extrabold text-[#1D1C27] mt-1">
                        {sp.title}
                      </h3>
                    </div>
                    <TactileMetaChip label="Stage" value={`0${sp.activeStageNumber}/09`} highlight />
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px] bg-[#FEFDFA] p-2.5 rounded-xl border border-[#DED6C6]">
                    <div>
                      <span className="text-[#7C7465] block">Phương pháp</span>
                      <strong className="text-[#1D1C27]">{methodSpec.shortLabel}</strong>
                    </div>
                    <div>
                      <span className="text-[#7C7465] block">Khung hình</span>
                      <strong className="font-mono text-[#1D1C27]">{sp.aspectRatio}</strong>
                    </div>
                    <div>
                      <span className="text-[#7C7465] block">Thời lượng đích</span>
                      <strong className="font-mono text-[#1D1C27]">{sp.targetDurationSec}s</strong>
                    </div>
                    <div>
                      <span className="text-[#7C7465] block">Revision / SHA</span>
                      <strong className="font-mono text-[#185C37]">{sp.revision} · {sp.fingerprint.slice(7, 15)}</strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <TactileMetaChip label="Shots" value={`${sp.shotMappings.length || 16} mapped`} />
                      <TactileMetaChip label="Clips" value={`${sp.timelineClips.length || 8} tracks`} />
                    </div>
                    <div className="flex items-center gap-2">
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        icon={<Scissors className="size-3.5" />}
                        onClick={() => {
                          setSelectedStudioProjectId(sp.id);
                          navigate(`/editor?project=${sp.id}`);
                        }}
                      >
                        Mở Timeline Editor
                      </TactileButton>
                      <TactileButton
                        variant="primary-ink"
                        size="xs"
                        icon={<ArrowRight className="size-3.5" />}
                        onClick={() => {
                          setSelectedStudioProjectId(sp.id);
                          setViewTab('workspace');
                          navigate(`/studio/projects/${sp.id}`);
                        }}
                      >
                        Mở 9 Giai đoạn
                      </TactileButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          SECTION C: FLEXIBLE 9-STAGE NAVIGATION BAR & STAGE CONTENT WORKSPACE
          ==================================================================== */}
      {(viewTab === 'workspace' || viewTab === 'renders') && (
        <div className="space-y-4">
          {/* Non-Sequential 9-Stage Stepper Bar */}
          <div className="ds-tactile-card p-4 space-y-3 bg-[#FEFDFA]" data-testid="nine-stage-navigator">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-md bg-[#1D1C27] text-[#FEFDFA] text-[11px] font-extrabold uppercase">
                  9-Stage Flexible Pipeline
                </span>
                <span className="text-[13px] font-extrabold text-[#1D1C27]">
                  Điều hướng 9 Giai đoạn Linh hoạt (Bấm nhảy tự do từ 01 → 09 không bắt buộc tuần tự)
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[12px]">
                <TactileMetaChip label="Revision" value={currentProject.revision} highlight />
                <TactileMetaChip label="Fingerprint" value={currentProject.fingerprint.slice(0, 19)} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-9 gap-2">
              {stages.map((st) => {
                const isCurrent = activeStage === st.stageNumber;
                const toneMap: Record<typeof st.status, SemanticBadgeTone> = {
                  completed: 'success',
                  active: 'info',
                  pending: 'neutral',
                  needs_approval: 'approval',
                };
                return (
                  <button
                    key={st.id}
                    type="button"
                    data-testid={`studio-stage-btn-${st.stageNumber}`}
                    onClick={() => handleSelectStage(st.stageNumber)}
                    className={`text-left rounded-[14px] p-2.5 border-[1.5px] transition-all cursor-pointer flex flex-col justify-between gap-1.5 ${
                      isCurrent
                        ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27] shadow-[0_3px_0_#6E582C] -translate-y-0.5'
                        : st.status === 'completed'
                        ? 'bg-[#FAF5EC] text-[#1D1C27] border-[#8B713E]/60 hover:bg-[#EFE5D0]'
                        : 'bg-[#FEFDFA] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span
                        className={`font-mono text-[11px] font-extrabold px-1.5 py-0.5 rounded ${
                          isCurrent
                            ? 'bg-[#6E582C] text-[#FEFDFA]'
                            : 'bg-[#E8DFCE] text-[#4E4A40]'
                        }`}
                      >
                        0{st.stageNumber}
                      </span>
                      <TactileSemanticBadge tone={toneMap[st.status]} dot={false}>
                        {st.status === 'completed'
                          ? 'ĐẠT'
                          : st.status === 'active'
                          ? 'Đang mở'
                          : st.status === 'needs_approval'
                          ? 'Write Gate'
                          : 'Sẵn sàng'}
                      </TactileSemanticBadge>
                    </div>
                    <div className="text-[12px] font-extrabold leading-tight">
                      {st.title.replace(/^0[1-9]\.\s*/, '')}
                    </div>
                    <div
                      className={`text-[10.5px] font-mono ${
                        isCurrent ? 'text-[#E8DBBE]' : 'text-[#7C7465]'
                      }`}
                    >
                      {st.deliverableCount} deliverables
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* ================================================================
              ACTIVE STAGE PANEL (01 .. 09)
              ================================================================ */}

          {/* STAGE 01: CREATIVE BRIEF */}
          {activeStage === 1 && (
            <div className="ds-tactile-card p-5 space-y-4" data-testid="stage-01-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C6] pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                    STAGE 01 / 09 · CREATIVE BRIEF & VERIFIED FACTS
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#1D1C27]">
                    01. Hồ Sơ Định Hướng Sáng Tạo & Ràng Buộc Khoa Học KANS 377.
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<FileText className="size-3.5" />}
                    onClick={() => setArtifactViewerOpen(true, 'ast-kans-script-doc')}
                  >
                    Xem Tài liệu Brief gốc (48 KB)
                  </TactileButton>
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    trailingIcon={<ArrowRight className="size-3.5" />}
                    onClick={() => handleSelectStage(2)}
                  >
                    Sang 02. Research & Insights
                  </TactileButton>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
                  <h4 className="text-[14.5px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                    <Sparkles className="size-4 text-[#6E582C]" />
                    <span>Sản phẩm & Mục tiêu Chiến dịch</span>
                  </h4>
                  <p className="text-[13px] text-[#4E4A40] leading-relaxed">
                    <strong>Sản phẩm:</strong> Serum Dưỡng Trắng & Phục Hồi KANS 377 (Phenylethyl Resorcinol + Tranexamic Acid + Niacinamide 5%).
                  </p>
                  <p className="text-[13px] text-[#4E4A40] leading-relaxed">
                    <strong>Đối tượng mục tiêu:</strong> Nữ 22–35 tuổi gặp tình trạng thâm mụn, da xỉn màu không đều màu, ưu tiên kết cấu thấm nhanh không gây bí da trong khí hậu nóng ẩm.
                  </p>
                  <div className="pt-1 space-y-1">
                    {activeProject.goals.map((g, i) => (
                      <div key={i} className="text-[12px] text-[#1D1C27] flex items-start gap-1.5">
                        <CheckCircle2 className="size-3.5 text-[#185C37] shrink-0 mt-0.5" />
                        <span>{g}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[16px] bg-[#EEF7F1] border-[1.5px] border-[#8EC9A3] p-4 space-y-2.5">
                  <h4 className="text-[14.5px] font-extrabold text-[#185C37] flex items-center gap-2">
                    <ShieldCheck className="size-4" />
                    <span>Product Facts Đã Xác Minh (INCI & OCR)</span>
                  </h4>
                  <ul className="space-y-2 text-[12.5px] text-[#164228]">
                    {activeProject.contextInstructions.map((inst, i) => (
                      <li key={i} className="rounded-xl bg-[#FEFDFA]/90 p-2.5 border border-[#8EC9A3]">
                        {inst}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[16px] bg-[#FCE6E6]/60 border-[1.5px] border-[#E09494] p-4 space-y-2.5">
                  <h4 className="text-[14.5px] font-extrabold text-[#8A1C1C] flex items-center gap-2">
                    <Lock className="size-4" />
                    <span>Ràng Buộc An Toàn & Pháp Lý Mỹ Phẩm</span>
                  </h4>
                  <ul className="space-y-2 text-[12.5px] text-[#571A30]">
                    {activeProject.constraints.map((c, i) => (
                      <li key={i} className="rounded-xl bg-[#FEFDFA] p-2.5 border border-[#E09494]">
                        {c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 02: RESEARCH & INSIGHTS */}
          {activeStage === 2 && (
            <div className="ds-tactile-card p-5 space-y-4" data-testid="stage-02-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C6] pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                    STAGE 02 / 09 · LINKED RESEARCH & MEDIA INTEL COUNTEREVIDENCE
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#1D1C27]">
                    02. Nghiên Cứu Tín Hiệu KOL (`res-kans-kol`) & Phân Tích Shot (`ana-kans-01`).
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<BookOpen className="size-3.5" />}
                    onClick={() => navigate('/research/res-kans-kol')}
                  >
                    Mở Phiên Nghiên cứu res-kans-kol
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<Eye className="size-3.5" />}
                    onClick={() => setEvidenceInspectorOpen(true, 'ana-kans-01')}
                  >
                    Thanh tra Bằng chứng ana-kans-01
                  </TactileButton>
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    trailingIcon={<ArrowRight className="size-3.5" />}
                    onClick={() => handleSelectStage(3)}
                  >
                    Sang 03. Creative Exploration
                  </TactileButton>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {primaryResearch.findings.map((f) => (
                  <div
                    key={f.id}
                    className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <TactileSemanticBadge
                        tone={
                          f.epistemicType === 'Observation'
                            ? 'success'
                            : f.epistemicType === 'Inference'
                            ? 'info'
                            : 'approval'
                        }
                      >
                        {f.epistemicType.toUpperCase()}
                      </TactileSemanticBadge>
                      <TactileMetaChip label="Confidence" value={`${f.confidenceScore}%`} highlight />
                    </div>
                    <p className="text-[13px] font-bold text-[#1D1C27] leading-snug">{f.statement}</p>
                    <p className="text-[11.5px] font-mono text-[#7C7465]">Nguồn: {f.sourceCitation}</p>
                    {f.opportunityHypothesis && (
                      <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5 text-[12px] text-[#4E4A40]">
                        <strong className="text-[#6E582C]">Ứng dụng vào Studio:</strong> {f.opportunityHypothesis}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Counterevidence & Limitations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-[16px] bg-[#FCF0D8] border-[1.5px] border-[#E2B86B] p-4 space-y-2">
                  <h4 className="text-[14px] font-extrabold text-[#7A4B0A] flex items-center gap-2">
                    <AlertTriangle className="size-4" />
                    <span>Phản chứng bắt buộc lưu ý (Counterevidence)</span>
                  </h4>
                  <ul className="space-y-1.5 text-[12.5px] text-[#5A3606]">
                    {primaryResearch.counterevidence.map((ce, idx) => (
                      <li key={idx}>• {ce}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-[16px] bg-[#EDF4FA] border-[1.5px] border-[#90B8DF] p-4 space-y-2">
                  <h4 className="text-[14px] font-extrabold text-[#1E4E79] flex items-center gap-2">
                    <Film className="size-4" />
                    <span>Thông số Media Intel (`ana-kans-01` · {primaryAnalysis.verificationLevel})</span>
                  </h4>
                  <p className="text-[12.5px] text-[#1B3F60]">
                    Đã trích xuất <strong>{primaryAnalysis.shotCount} shots</strong> ({primaryAnalysis.durationSec}s), tỷ lệ giọng nữ <strong>{primaryAnalysis.femaleVoiceRatio}</strong>, nhịp nhạc nền <strong>{primaryAnalysis.bpmEstimate} BPM</strong>.
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <TactileMetaChip label="Adapter" value={primaryAnalysis.adapterUsed} highlight />
                    <TactileMetaChip label="Partial Guard" value="3 video phụ giữ Level 1 Audio-only" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 03: CREATIVE EXPLORATION */}
          {activeStage === 3 && (
            <div className="ds-tactile-card p-5 space-y-4" data-testid="stage-03-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C6] pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                    STAGE 03 / 09 · CREATIVE ANGLES & HOOK EXPLORATION
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#1D1C27]">
                    03. Khám Phá & Chốt Góc Tiếp Cận Sáng Tạo (`creativeAngles`).
                  </h3>
                </div>
                <TactileButton
                  variant="warm-bronze"
                  size="xs"
                  trailingIcon={<ArrowRight className="size-3.5" />}
                  onClick={() => handleSelectStage(4)}
                >
                  Sang 04. Scripts & Storyboards
                </TactileButton>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {creativeAngles.map((angle) => {
                  const isChosen = selectedAngleId === angle.id;
                  return (
                    <div
                      key={angle.id}
                      onClick={() => {
                        setSelectedAngleId(angle.id);
                        setActionToast(`Đã chọn góc tiếp cận chủ đạo: ${angle.name}`);
                      }}
                      className={`rounded-[18px] p-4 border-[1.5px] transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        isChosen
                          ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_3px_0_#6E582C]'
                          : 'bg-[#FEFDFA] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-extrabold text-[#6E582C] uppercase">
                            {angle.id}
                          </span>
                          <TactileSemanticBadge tone={isChosen ? 'success' : 'neutral'}>
                            {isChosen ? 'Góc chủ đạo đã chọn ✓' : 'Phương án备选'}
                          </TactileSemanticBadge>
                        </div>
                        <h4 className="text-[15.5px] font-extrabold text-[#1D1C27]">{angle.name}</h4>
                        <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3 text-[12.5px] text-[#1D1C27]">
                          <span className="text-[11px] font-extrabold uppercase text-[#6E582C] block mb-0.5">
                            Hook 3 giây đầu:
                          </span>
                          “{angle.hook}”
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[#DED6C6] flex items-center justify-between gap-2 text-[12px]">
                        <span className="text-[#4E4A40]">
                          <strong>Persona:</strong> {angle.targetPersona}
                        </span>
                        <TactileButton
                          variant={isChosen ? 'primary-ink' : 'tactile-pill'}
                          size="xs"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedAngleId(angle.id);
                          }}
                        >
                          {isChosen ? 'Đang chọn' : 'Chọn góc này'}
                        </TactileButton>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAGE 04: SCRIPTS & STORYBOARDS */}
          {activeStage === 4 && (
            <div className="ds-tactile-card p-5 space-y-4" data-testid="stage-04-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C6] pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                    STAGE 04 / 09 · SCRIPT VARIANTS COMPARISON & CREATIVE DECISIONS
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#1D1C27]">
                    04. So Sánh 3 Phương Án Kịch Bản (`scriptVariants`) & Lưu Quyết Định Sáng Tạo.
                  </h3>
                </div>
                <TactileButton
                  variant="warm-bronze"
                  size="xs"
                  trailingIcon={<ArrowRight className="size-3.5" />}
                  onClick={() => handleSelectStage(5)}
                >
                  Sang 05. Production Planning
                </TactileButton>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {scriptVariants.map((scr) => {
                  const isApproved = approvedScriptId === scr.id;
                  return (
                    <div
                      key={scr.id}
                      className={`rounded-[18px] p-4 border-[1.5px] flex flex-col justify-between gap-3 ${
                        isApproved
                          ? 'bg-[#FAF5EC] border-[#185C37] shadow-[0_3px_0_#185C37]'
                          : 'bg-[#FEFDFA] border-[#CFC4B0]'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <TactileMetaChip label="Thời lượng" value={scr.duration} highlight={isApproved} />
                          <TactileSemanticBadge tone={isApproved ? 'success' : 'neutral'}>
                            {isApproved ? 'Kịch bản Đã Duyệt' : 'Bản so sánh'}
                          </TactileSemanticBadge>
                        </div>
                        <h4 className="text-[15px] font-extrabold text-[#1D1C27]">{scr.name}</h4>

                        <div className="space-y-2 text-[12.5px]">
                          <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                            <strong className="text-[#6E582C] block text-[11px] uppercase">Mở đầu (Hook):</strong>
                            <span className="text-[#1D1C27]">{scr.hookLine}</span>
                          </div>
                          <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                            <strong className="text-[#6E582C] block text-[11px] uppercase">Thân bài (Body):</strong>
                            <span className="text-[#4E4A40]">{scr.bodyOutline}</span>
                          </div>
                          <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                            <strong className="text-[#6E582C] block text-[11px] uppercase">Kêu gọi (CTA & Safety):</strong>
                            <span className="text-[#185C37] font-semibold">{scr.cta}</span>
                          </div>
                        </div>
                      </div>

                      <TactileButton
                        variant={isApproved ? 'primary-ink' : 'tactile-pill'}
                        size="sm"
                        onClick={() => {
                          setApprovedScriptId(scr.id);
                          setActionToast(`Đã chốt kịch bản sản xuất: ${scr.name}`);
                        }}
                      >
                        {isApproved ? 'Đang dùng cho Shot Mapping ✓' : 'Chọn kịch bản này'}
                      </TactileButton>
                    </div>
                  );
                })}
              </div>

              {/* Creative Decisions Log Box */}
              <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
                <h4 className="text-[14px] font-extrabold text-[#1D1C27]">
                  Nhật ký Quyết định Sáng tạo (Creative Decision Log — Đồng bộ với Project `proj-kans-377`)
                </h4>
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="flex-1">
                    <TactileInput
                      value={creativeDecisionNote}
                      onChange={(e) => setCreativeDecisionNote(e.target.value)}
                      placeholder="Ghi chú lý do chọn kịch bản và điều chỉnh phân cảnh..."
                    />
                  </div>
                  <TactileButton
                    variant="warm-bronze"
                    size="md"
                    onClick={() =>
                      setActionToast('Đã lưu Creative Decision vào hồ sơ dự án KANS 377 (rev-4).')
                    }
                  >
                    Lưu Quyết định Sáng tạo
                  </TactileButton>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 05: PRODUCTION PLANNING (4 Reference Groups & Shot Mapping Table) */}
          {activeStage === 5 && (
            <div className="ds-tactile-card p-5 space-y-5" data-testid="stage-05-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C6] pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                    STAGE 05 / 09 · REFERENCES LOCK & SHOT MAPPING TABLE
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#1D1C27]">
                    05. Quy Hoạch Sản Xuất: 4 Nhóm References & Bảng Ánh Xạ Shot (`sourceShotId`).
                  </h3>
                </div>
                <TactileButton
                  variant="warm-bronze"
                  size="xs"
                  trailingIcon={<ArrowRight className="size-3.5" />}
                  onClick={() => handleSelectStage(6)}
                >
                  Sang 06. Production Workspace
                </TactileButton>
              </div>

              {/* 4 Reference Groups (Character, Product, Outfit, Scene) — collapsible */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setRefsExpanded((v) => !v)}
                  aria-expanded={refsExpanded}
                  className="w-full flex items-center justify-between gap-2 cursor-pointer"
                >
                  <h4 className="text-[15px] font-extrabold text-[#1D1C27] text-left">
                    4 Nhóm Tham Chiếu Cố Định (Consistency References: Character · Product · Outfit · Scene)
                  </h4>
                  <span className="px-2 py-0.5 rounded-full bg-[#FEFDFA] text-[#4E4A40] border border-[#CFC4B0] text-[11px] font-bold flex items-center gap-1 shrink-0">
                    <ChevronDown className={`size-3.5 transition-transform ${refsExpanded ? 'rotate-180' : ''}`} />
                    {refsExpanded ? 'Thu gọn' : `Mở (${references.length})`}
                  </span>
                </button>
                {refsExpanded && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {references.map((ref) => (
                    <div
                      key={ref.id}
                      className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-3.5 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#1D1C27] text-[#FEFDFA] font-mono text-[10.5px] font-extrabold uppercase">
                          {ref.kind}
                        </span>
                        <TactileSemanticBadge tone={ref.locked ? 'success' : 'neutral'}>
                          {ref.locked ? 'Locked ✓' : 'Editable'}
                        </TactileSemanticBadge>
                      </div>
                      <h5 className="text-[14px] font-extrabold text-[#1D1C27]">{ref.title}</h5>
                      <p className="text-[12px] text-[#4E4A40] leading-snug">{ref.note}</p>
                    </div>
                  ))}
                </div>
                )}
              </div>

              {/* Shot Mapping Table linking Voiceover lines to sourceShotId */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-[15px] font-extrabold text-[#1D1C27]">
                    Bảng Ánh Xạ Phân Cảnh (`Shot Mapping`: Nối từng câu thoại với Shot gốc `sourceShotId`, Image/Video Prompts & Voiceover)
                  </h4>
                  <TactileMetaChip label="Tổng số cảnh" value="16 Shots (4 nhóm chính)" highlight />
                </div>

                <div className="overflow-x-auto rounded-[16px] border-[1.5px] border-[#CFC4B0]">
                  <table className="w-full text-left border-collapse text-[12.5px]">
                    <thead>
                      <tr className="bg-[#EAE1CE] text-[#1D1C27] font-extrabold border-b border-[#CFC4B0]">
                        <th className="py-2.5 px-3 text-center w-14">Shot</th>
                        <th className="py-2.5 px-3 w-28">Timecode</th>
                        <th className="py-2.5 px-3">Image / Video Visual Prompt</th>
                        <th className="py-2.5 px-3">Lời thoại Voice-over (TTS / Reviewer)</th>
                        <th className="py-2.5 px-3">Chữ đồ họa Overlay</th>
                        <th className="py-2.5 px-3 w-44">Shot Gốc (`sourceShotId`)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DED6C6] bg-[#FEFDFA]">
                      {shotMappings.map((sm) => (
                        <tr key={sm.shotNumber} className="hover:bg-[#FAF5EC]">
                          <td className="py-3 px-3 text-center font-mono font-extrabold text-[#6E582C]">
                            #{sm.shotNumber}
                          </td>
                          <td className="py-3 px-3 font-mono text-[12px] text-[#1D1C27]">
                            {sm.timecode}
                          </td>
                          <td className="py-3 px-3 text-[#4E4A40]">{sm.visualPrompt}</td>
                          <td className="py-3 px-3 font-medium text-[#1D1C27]">“{sm.voiceover}”</td>
                          <td className="py-3 px-3">
                            <span className="px-2 py-0.5 rounded bg-[#F7ECD5] border border-[#D4B26A] font-mono text-[11px] font-bold text-[#6B4D12]">
                              {sm.overlayText}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-mono text-[11.5px] font-bold text-[#185C37]">
                            {sm.sourceShotId}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 06: PRODUCTION WORKSPACE (Media Bins, TTS/Revoice, Subtitles, Stem Separation) */}
          {activeStage === 6 && (
            <div className="ds-tactile-card p-5 space-y-5" data-testid="stage-06-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C6] pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                    STAGE 06 / 09 · MEDIA BINS, TTS/REVOICE, SUBTITLES & AUDIO STEMS
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#1D1C27]">
                    06. Bàn Sản Xuất Media: Kho Footage, Giọng Đọc AI, Phụ Đề & Tách Nhạc Nền.
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<FolderKanban className="size-3.5" />}
                    onClick={() => setResourcePickerOpen(true)}
                  >
                    Lấy thêm từ Kho Tài nguyên
                  </TactileButton>
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    trailingIcon={<ArrowRight className="size-3.5" />}
                    onClick={() => handleSelectStage(7)}
                  >
                    Sang 07. Video Editor
                  </TactileButton>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* 1. Media Bins — collapsible */}
                <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-3">
                  <button
                    type="button"
                    onClick={() => setPreviewsExpanded((v) => !v)}
                    aria-expanded={previewsExpanded}
                    className="w-full flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <h4 className="text-[15px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                      <Video className="size-4 text-[#6E582C]" />
                      <span>1. Media Bins (Tài nguyên gắn với Dự án)</span>
                    </h4>
                    <span className="flex items-center gap-1.5 shrink-0">
                      <TactileMetaChip label="Assets" value={`${assets.length} files`} highlight />
                      <ChevronDown className={`size-3.5 text-[#6E582C] transition-transform ${previewsExpanded ? 'rotate-180' : ''}`} />
                    </span>
                  </button>
                  {previewsExpanded && (
                  <div className="space-y-2">
                    {assets.map((ast) => (
                      <div
                        key={ast.id}
                        className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-[13px] font-extrabold text-[#1D1C27] truncate">{ast.title}</p>
                          <p className="text-[11px] font-mono text-[#7C7465] truncate">
                            {ast.id} · {ast.sizeLabel} {ast.duration ? `· ${ast.duration}` : ''}
                          </p>
                        </div>
                        <TactileSemanticBadge
                          tone={
                            ast.status === 'verified'
                              ? 'success'
                              : ast.status === 'missing_file'
                              ? 'error'
                              : 'warning'
                          }
                        >
                          {ast.status === 'verified' ? 'Verified' : ast.status}
                        </TactileSemanticBadge>
                      </div>
                    ))}
                  </div>
                  )}
                </div>

                {/* 2. TTS & Revoice + Audio Stem Separation */}
                <div className="space-y-4">
                  <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[15px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                        <Mic className="size-4 text-[#6E582C]" />
                        <span>2. TTS / Revoice & Chuẩn hóa Âm lượng (-14 LUFS)</span>
                      </h4>
                      <TactileSemanticBadge tone="success">Voice Ready</TactileSemanticBadge>
                    </div>
                    <TactileFormField label="Giọng đọc & Phong cách">
                      <TactileInput value={ttsVoice} onChange={(e) => setTtsVoice(e.target.value)} />
                    </TactileFormField>
                    <TactileFormField label="Câu thoại kiểm thử nhanh">
                      <TactileInput
                        value={ttsSampleText}
                        onChange={(e) => setTtsSampleText(e.target.value)}
                      />
                    </TactileFormField>
                    <div className="flex flex-wrap gap-2">
                      <TactileButton
                        variant="primary-ink"
                        size="xs"
                        icon={<Volume2 className="size-3.5" />}
                        onClick={() =>
                          setActionToast('Đã tổng hợp bản thu Voiceover_KhoaHoc_DaLieu_v2 (-14 LUFS) cho 16 shots.')
                        }
                      >
                        Sinh Voiceover cho 16 Shots
                      </TactileButton>
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        icon={<Subtitles className="size-3.5" />}
                        onClick={() =>
                          setActionToast('Đã đồng bộ phụ đề song ngữ Việt - Thuật ngữ INCI theo mốc Timecode.')
                        }
                      >
                        Đồng bộ Phụ đề INCI (16 câu)
                      </TactileButton>
                    </div>
                  </div>

                  {/* Audio Stem Separation & Beat Detection */}
                  <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[15px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                        <Music className="size-4 text-[#6E582C]" />
                        <span>3. Tách Nhạc Nền (Demucs Stems) & Đo Nhịp (Beat Detection)</span>
                      </h4>
                      <TactileMetaChip label="BPM" value="118 BPM" highlight />
                    </div>
                    <p className="text-[12.5px] text-[#4E4A40]">{stemStatus}</p>
                    <div className="flex flex-wrap gap-2">
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        onClick={() =>
                          setStemStatus('Đã chạy lại Demucs Stem Separation: Vocal rõ 99.2%, BGM được ducking -12dB khi có lời thoại.')
                        }
                      >
                        Tách Vocal / BGM (Demucs)
                      </TactileButton>
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        onClick={() =>
                          setActionToast('Đã căn 16 điểm cắt Shot khớp với nhịp Beat 118 BPM.')
                        }
                      >
                        Khớp điểm cắt theo Beat
                      </TactileButton>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 07: VIDEO EDITOR BRIDGE */}
          {activeStage === 7 && (
            <div className="ds-tactile-card p-5 space-y-4" data-testid="stage-07-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C6] pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                    STAGE 07 / 09 · MULTI-TRACK TIMELINE & FOCUSED VIDEO EDITOR
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#1D1C27]">
                    07. Bàn Dựng Video Editor 5-Track (Đồng Bộ Trực Tiếp Với `/editor`).
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <TactileButton
                    variant="primary-ink"
                    size="sm"
                    icon={<Scissors className="size-4" />}
                    onClick={() => navigate(`/editor?project=${currentProject.id}`)}
                  >
                    Mở Toàn Màn Hình Video Editor (/editor)
                  </TactileButton>
                  <TactileButton
                    variant="warm-bronze"
                    size="sm"
                    trailingIcon={<ArrowRight className="size-4" />}
                    onClick={() => handleSelectStage(8)}
                  >
                    Sang 08. Review & Export
                  </TactileButton>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-2 rounded-[16px] bg-[#1D1C27] text-[#FEFDFA] p-4 space-y-3 border-2 border-[#6E582C]">
                  <div className="flex items-center justify-between text-[12px] font-mono">
                    <span className="text-[#E8DBBE] font-extrabold">
                      TIMELINE SNAPSHOT · {currentProject.id} ({currentProject.revision})
                    </span>
                    <span>00:00.0 → 00:{currentProject.targetDurationSec}.0 (9:16)</span>
                  </div>
                  <div className="space-y-2">
                    {timelineClips.map((clip) => (
                      <div
                        key={clip.id}
                        className="rounded-lg px-3 py-2 flex items-center justify-between text-[12px] text-[#1D1C27] font-bold"
                        style={{ backgroundColor: clip.color }}
                      >
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-[#1D1C27] text-[#FEFDFA] font-mono text-[10px] uppercase">
                            {clip.track}
                          </span>
                          <span>{clip.label}</span>
                        </div>
                        <span className="font-mono text-[11px]">
                          {clip.startSec}s – {clip.startSec + clip.durationSec}s ({clip.durationSec}s)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <h4 className="text-[15px] font-extrabold text-[#1D1C27]">
                      Bảo toàn 21 Nhóm Thao tác Studio & Reverse Flow
                    </h4>
                    <p className="text-[12.5px] text-[#4E4A40] leading-relaxed">
                      Màn hình <code className="font-mono font-bold">/editor</code> ở chế độ <strong>Focused</strong> cung cấp đầy đủ 5 vùng chuyên nghiệp: Top Toolbar, 8 Tabs Công cụ bên trái, Khung Canvas 9:16 có Safe Zone, Object Inspector bên phải và Timeline 5 Tracks bên dưới.
                    </p>
                    <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3 text-[12px] space-y-1">
                      <div>
                        <strong>Revision hiện tại:</strong> <code className="font-mono">{currentProject.revision}</code>
                      </div>
                      <div>
                        <strong>SHA-256:</strong> <code className="font-mono">{currentProject.fingerprint.slice(0, 24)}…</code>
                      </div>
                      <div>
                        <strong>Số lượng Clips:</strong> {timelineClips.length} clips trên 5 tracks
                      </div>
                    </div>
                  </div>

                  <TactileButton
                    variant="primary-ink"
                    size="md"
                    icon={<Scissors className="size-4" />}
                    onClick={() => navigate(`/editor?project=${currentProject.id}`)}
                  >
                    Chuyển vào Bàn dựng /editor ngay
                  </TactileButton>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 08: REVIEW & EXPORT (/studio/renders) */}
          {(activeStage === 8 || viewTab === 'renders') && (
            <div className="ds-tactile-card p-5 space-y-5" data-testid="stage-08-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C6] pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                    STAGE 08 / 09 · REFERENCE COMPARISON & SHA-256 RENDER QUEUE
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#1D1C27]">
                    08. Đối Chiếu Video Tham Chiếu Gốc & Hàng Đợi Render (`1080x1920`).
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<Plus className="size-3.5" />}
                    onClick={handleQueueNewRender}
                  >
                    + Thêm lệnh Render mới
                  </TactileButton>
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    icon={<Eye className="size-3.5" />}
                    onClick={() => setArtifactViewerOpen(true, 'ast-kans-render-v2')}
                  >
                    Mở Artifact Viewer (v2 · rev-4)
                  </TactileButton>
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    trailingIcon={<ArrowRight className="size-3.5" />}
                    onClick={() => handleSelectStage(9)}
                  >
                    Sang 09. Publishing Handoff
                  </TactileButton>
                </div>
              </div>

              {/* Side-by-Side Reference Comparison */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-extrabold uppercase text-[#7C7465]">
                      VIDEO THAM CHIẾU GỐC (MASTER REFERENCE)
                    </span>
                    <TactileMetaChip label="Asset" value="ast-kans-kol-01" />
                  </div>
                  <h4 className="text-[15px] font-extrabold text-[#1D1C27]">
                    Video KOL @kans.official.vn (106s · 19 Shots)
                  </h4>
                  <p className="text-[12.5px] text-[#4E4A40]">
                    Nhịp mở đầu 2.1s/shot, xuất hiện bảng hoạt chất 377 ở giây 08–14, giọng nữ 68.7%.
                  </p>
                  <div className="font-mono text-[11.5px] text-[#6E582C] bg-[#FEFDFA] p-2.5 rounded-xl border border-[#DED6C6]">
                    sha256:4a7b91e0c3d28f19a6b54e1290f8c3d1 · 1080x1920
                  </div>
                </div>

                <div className="rounded-[16px] bg-[#EEF7F1] border-[1.5px] border-[#8EC9A3] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-extrabold uppercase text-[#185C37]">
                      BẢN DỰNG MIRO STUDIO (OUTPUT ARTIFACT)
                    </span>
                    <TactileSemanticBadge tone="success">Khớp 100% Ràng buộc Brief</TactileSemanticBadge>
                  </div>
                  <h4 className="text-[15px] font-extrabold text-[#1D1C27]">
                    KANS_377_Scientific_Review_v2_rev4.mp4 (48s · 16 Shots)
                  </h4>
                  <p className="text-[12.5px] text-[#164228]">
                    Cô đọng 16 shots nhịp 3.0s/shot, bổ sung Shot #3 test thẩm thấu 15s và cảnh báo chống nắng ban ngày.
                  </p>
                  <div className="font-mono text-[11.5px] text-[#185C37] bg-[#FEFDFA] p-2.5 rounded-xl border border-[#8EC9A3]">
                    {currentProject.fingerprint} · 1080x1920 · 60fps
                  </div>
                </div>
              </div>

              {/* Render Queue Table */}
              <div className="space-y-2.5">
                <h4 className="text-[15px] font-extrabold text-[#1D1C27]">
                  Hàng Đợi Render & Lịch Sử Phiên Bản (`renderQueue`)
                </h4>
                <div className="overflow-x-auto rounded-[16px] border-[1.5px] border-[#CFC4B0]">
                  <table className="w-full text-left border-collapse text-[12.5px]">
                    <thead>
                      <tr className="bg-[#EAE1CE] text-[#1D1C27] font-extrabold border-b border-[#CFC4B0]">
                        <th className="py-2.5 px-3">Mã Render</th>
                        <th className="py-2.5 px-3">Phiên bản & Revision</th>
                        <th className="py-2.5 px-3">Độ phân giải</th>
                        <th className="py-2.5 px-3">Mã băm SHA-256</th>
                        <th className="py-2.5 px-3">Trạng thái</th>
                        <th className="py-2.5 px-3 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DED6C6] bg-[#FEFDFA]">
                      {renderQueue.map((rq) => (
                        <tr key={rq.id} className="hover:bg-[#FAF5EC]">
                          <td className="py-3 px-3 font-mono font-extrabold text-[#1D1C27]">{rq.id}</td>
                          <td className="py-3 px-3 font-bold text-[#1D1C27]">{rq.version}</td>
                          <td className="py-3 px-3 font-mono text-[#4E4A40]">{rq.resolution}</td>
                          <td className="py-3 px-3 font-mono text-[11.5px] text-[#6E582C]">{rq.sha256}</td>
                          <td className="py-3 px-3">
                            <TactileSemanticBadge
                              tone={
                                rq.status === 'completed'
                                  ? 'success'
                                  : rq.status === 'rendering'
                                  ? 'info'
                                  : rq.status === 'canceled'
                                  ? 'error'
                                  : 'neutral'
                              }
                            >
                              {rq.status === 'completed'
                                ? 'Hoàn tất (Verified)'
                                : rq.status === 'rendering'
                                ? 'Đang Render...'
                                : rq.status === 'canceled'
                                ? 'Đã hủy'
                                : 'Đang xếp hàng'}
                            </TactileSemanticBadge>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <TactileButton
                                variant="tactile-pill"
                                size="xs"
                                icon={<Eye className="size-3.5" />}
                                onClick={() =>
                                  setArtifactViewerOpen(true, rq.outputAssetId ?? 'ast-kans-render-v2')
                                }
                              >
                                Xem Artifact
                              </TactileButton>
                              {(rq.status === 'rendering' || rq.status === 'queued') && (
                                <TactileButton
                                  variant="warm-bronze"
                                  size="xs"
                                  icon={<Unlock className="size-3.5" />}
                                  title="POST /studio/pipeline/unblock (mở khoá pipeline khi contamination)"
                                  onClick={handlePipelineUnblock}
                                >
                                  Mở khoá pipeline
                                </TactileButton>
                              )}
                              {(rq.status === 'rendering' || rq.status === 'queued') && (
                                <TactileButton
                                  variant="destructive"
                                  size="xs"
                                  icon={<XCircle className="size-3.5" />}
                                  onClick={() => handleCancelRender(rq.id)}
                                >
                                  Cancel Render
                                </TactileButton>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STAGE 09: PUBLISHING HANDOFF */}
          {activeStage === 9 && (
            <div className="ds-tactile-card p-5 space-y-4" data-testid="stage-09-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DED6C6] pb-3">
                <div>
                  <span className="text-[11px] font-mono font-extrabold uppercase text-[#6E582C]">
                    STAGE 09 / 09 · BOUND ARTIFACT HANDOFF TO PUBLISHING CENTER
                  </span>
                  <h3 className="text-[20px] font-extrabold text-[#1D1C27]">
                    09. Bàn Giao Render Artifact (`ast-kans-render-v2`) Sang Trung Tâm Xuất Bản.
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                <TactileButton
                  variant="warm-bronze"
                  size="sm"
                  icon={<Send className="size-4" />}
                  onClick={handleStage09Handoff}
                >
                  Chuyển sang Soạn Bài Xuất Bản (/publishing/compose)
                </TactileButton>
                <TactileButton
                  variant="primary-ink"
                  size="sm"
                  disabled={!handoffTranscript.trim()}
                  title={!handoffTranscript.trim() ? 'Chưa có transcript/segments thật — nhập transcript thật bên dưới trước khi Handoff (không gọi BE với dữ liệu giả)' : 'POST /studio/handoff với transcript thật'}
                  onClick={handleHandoff}
                >
                  Handoff (BE)
                </TactileButton>
                </div>
              </div>

              <div className="rounded-[18px] bg-[#FAF5EC] border-[1.5px] border-[#8B713E] p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <TactileSemanticBadge tone="success">SHA-256 & Revision Bound</TactileSemanticBadge>
                      <span className="font-mono text-[12px] font-bold text-[#6E582C]">
                        Artifact ID: ast-kans-render-v2
                      </span>
                    </div>
                    <h4 className="text-[17px] font-extrabold text-[#1D1C27]">
                      Render Artifact: Video Review KANS 377 — Góc nhìn Khoa học (v2 · {currentProject.revision})
                    </h4>
                  </div>
                  <TactileButton
                    variant="tactile-pill"
                    size="sm"
                    icon={<Eye className="size-4" />}
                    onClick={() => setArtifactViewerOpen(true, 'ast-kans-render-v2')}
                  >
                    Kiểm tra Artifact trước khi bàn giao
                  </TactileButton>
                </div>

                <TactileFormField label="Transcript / segments thật cho Handoff (bắt buộc — trống thì nút Handoff disable, không gọi BE bằng dữ liệu giả)">
                  <TactileInput
                    value={handoffTranscript}
                    onChange={(e) => setHandoffTranscript(e.target.value)}
                    placeholder="Dán transcript/segments thật từ BE/media intel..."
                  />
                </TactileFormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-[12.5px]">
                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3">
                    <span className="text-[#7C7465] block">Studio Project Nguồn</span>
                    <strong className="font-mono text-[#1D1C27]">{currentProject.id}</strong>
                  </div>
                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3">
                    <span className="text-[#7C7465] block">Revision Khóa Cổng Duyệt</span>
                    <strong className="font-mono text-[#185C37]">{currentProject.revision}</strong>
                  </div>
                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3">
                    <span className="text-[#7C7465] block">Mã băm Fingerprint</span>
                    <strong className="font-mono text-[#1D1C27] break-all">{currentProject.fingerprint}</strong>
                  </div>
                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3">
                    <span className="text-[#7C7465] block">Kênh Đích Sẵn Sàng</span>
                    <strong className="text-[#1D1C27]">Threads @kemkhongta · TikTok @haodaojrk5</strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <p className="text-[12.5px] text-[#4E4A40]">
                    ⚡ Mọi thay đổi trên Timeline sau thời điểm này sẽ sinh <code className="font-mono font-bold">rev-5</code> và tự động vô hiệu hóa Approval cũ (Revision Conflict Guard).
                  </p>
                  <div className="flex items-center gap-2">
                    <TactileButton
                      variant="tactile-pill"
                      size="sm"
                      onClick={() => navigate('/publishing')}
                    >
                      Xem Hàng đợi Xuất bản (4)
                    </TactileButton>
                    <TactileButton
                      variant="warm-bronze"
                      size="sm"
                      icon={<Send className="size-4" />}
                      onClick={() => navigate('/publishing/compose')}
                    >
                      Mở Publishing Compose với Artifact này
                    </TactileButton>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          SECTION D: BACKEND BFF /api/studio/* SYNC BAR (Preserving /media API)
          ==================================================================== */}
      <div className="ds-tactile-card p-4 bg-[#FAF5EC] flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Cpu className="size-4 text-[#6E582C]" />
          <div className="text-[12.5px]">
            <strong className="font-extrabold text-[#1D1C27]">
              Cầu nối Backend Studio (`/api/studio/project` & `miro/media_intel`):
            </strong>{' '}
            <span className="text-[#4E4A40]">
              {beProbeStatus ?? 'Đồng bộ trực tiếp với kịch bản KANS 377 và cổng BFF local.'}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-48">
            <TactileInput
              value={beVideoId}
              onChange={(e) => setBeVideoId(e.target.value)}
              placeholder="Nhập video_id..."
            />
          </div>
          <TactileButton variant="tactile-pill" size="sm" onClick={() => void probeBackendStudioProject()}>
            Đồng bộ BE
          </TactileButton>
          <div className="w-64">
            <TactileInput
              value={beSourceUrl}
              onChange={(e) => setBeSourceUrl(e.target.value)}
              placeholder="Source URL (resolve/platform)..."
            />
          </div>
          <TactileButton variant="tactile-pill" size="sm" disabled={!beSourceUrl.trim()} title={!beSourceUrl.trim() ? 'Nhập Source URL trước' : 'GET /studio/resolve'} onClick={handleResolveSource}>
            Resolve
          </TactileButton>
          <TactileButton variant="tactile-pill" size="sm" disabled={!beSourceUrl.trim()} title={!beSourceUrl.trim() ? 'Nhập Source URL trước' : 'GET /studio/platform'} onClick={handlePlatformSource}>
            Platform
          </TactileButton>
        </div>
      </div>

      {/* Modal: Khởi tạo Studio Project mới */}
      <TactileModal
        open={newProjectModalOpen}
        onClose={() => setNewProjectModalOpen(false)}
        title="Khởi tạo Dự án Creative Studio 9 Giai đoạn."
        quotaBadge="7 Production Methods"
        size="md"
        footer={
          <>
            <span className="text-[12px] text-[#4E4A40]">
              Gắn tự động vào ngữ cảnh: <strong>{activeProject.code}</strong>
            </span>
            <div className="flex items-center gap-2">
              <TactileButton variant="ghost" size="sm" onClick={() => setNewProjectModalOpen(false)}>
                Hủy
              </TactileButton>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                disabled={creatingProject}
                onClick={() => {
                  if (creatingProject) return;
                  setCreatingProject(true);
                  void (async () => {
                    const title = newProjectTitle.trim() || 'Video KANS 377 Biến thể mới';
                    // STU-CREATE-01 (BE 181ebd2): StudioService.createProject → POST /studio/project
                    // tạo project thật (201, persist, idempotent theo request_id).
                    // BE down → báo lỗi + giữ draft local, không fake 201.
                    setActionToast('Đang tạo project thật qua BE POST /studio/project…');
                    try {
                      const data = await StudioService.createProject(title);
                      if (data?.video_id) {
                        setBeVideoId(data.video_id);
                        setNewProjectModalOpen(false);
                        setActionToast(
                          `Đã tạo project thật ${data.video_id} (BE 201, persist) — sẵn sàng nhận timeline/media.`
                        );
                        setNewProjectTitle('');
                      } else {
                        setActionToast('Tạo project thất bại: BE không trả video_id — không tạo bản giả. Thử lại khi BE sẵn sàng.');
                      }
                    } catch (e) {
                      setActionToast(`Tạo project thất bại: ${friendlyBeError(e)} — không tạo bản giả. Thử lại khi BE sẵn sàng.`);
                    } finally {
                      setCreatingProject(false);
                    }
                  })();
                }}
              >
                {creatingProject ? 'Đang tạo…' : 'Khởi tạo & Mở Giai đoạn 01'}
              </TactileButton>
            </div>
          </>
        }
      >
        <div className="space-y-4">
          <TactileFormField
            label="Tên dự án Studio mới"
            required
            hint="Ví dụ: Video Review KANS 377 — Biến thể Da nhạy cảm (45s)"
          >
            <TactileInput
              value={newProjectTitle}
              onChange={(e) => setNewProjectTitle(e.target.value)}
              placeholder="Nhập tiêu đề dự án sản xuất..."
            />
          </TactileFormField>
          <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 text-[12.5px] text-[#4E4A40] space-y-1">
            <div>
              <strong>Phương pháp mặc định:</strong> {currentMethodSpec.title}
            </div>
            <div>
              <strong>Khung hình:</strong> 9:16 (1080x1920 · TikTok / Threads / Reels)
            </div>
            <div>
              <strong>Nguồn dữ liệu kế thừa:</strong> Phiên nghiên cứu <code className="font-mono">res-kans-kol</code> & Phân tích <code className="font-mono">ana-kans-01</code>
            </div>
          </div>
        </div>
      </TactileModal>
    </div>
  );
}
