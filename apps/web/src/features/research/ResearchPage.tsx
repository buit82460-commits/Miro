"use client";

import React, { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  FileCheck2,
  Film,
  Filter,
  FolderKanban,
  GitCompare,
  Globe,
  Layers,
  Library,
  Link2,
  Loader2,
  Microscope,
  Play,
  Radio,
  Scale,
  Search,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Video,
} from 'lucide-react';
import { AppShell } from '@/components/miro-layout/AppShell';
import {
  useMiroScenario,
  type ResearchFindingItem,
  type ScenarioResearchSession,
} from '@/lib/scenario/kans377-scenario';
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
  TactileModuleCard,
  TactilePageHeader,
  TactileSemanticBadge,
  TactileToastCard,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';
import { MiroModuleIllustration } from '@/features/design-system/assets/MiroIllustrations';
import {
  useResearchChannel,
  useResearchCompare,
  useResearchRead,
  useResearchSearch,
  useResearchToProject,
  useResearchVideo,
} from '@/hooks/data/useMiro';

type SearchModeId =
  | 'web_search'
  | 'url_reader'
  | 'tiktok_discovery'
  | 'creator_research'
  | 'video_research'
  | 'source_comparison';

interface SearchModeSpec {
  id: SearchModeId;
  label: string;
  viLabel: string;
  providerStatus: 'REA-MẮT Live Tab' | 'Local Adapter Ready' | 'NullProvider (Local Fallback)';
  providerTone: SemanticBadgeTone;
  adapterName: string;
  description: string;
}

const SEARCH_MODES: SearchModeSpec[] = [
  {
    id: 'tiktok_discovery',
    label: 'TikTok/Douyin Content Discovery',
    viLabel: '1. Trinh sát TikTok / Douyin (REA-MẮT)',
    providerStatus: 'REA-MẮT Live Tab',
    providerTone: 'success',
    adapterName: 'read_via_eye (Profile 20 · Tab #13031)',
    description: 'Quét read-only các eye-records có post_id & tag 6 số trực tiếp trên tab tìm kiếm KANS 377.',
  },
  {
    id: 'video_research',
    label: 'Video Research',
    viLabel: '2. Nghiên cứu Cấu trúc Video',
    providerStatus: 'Local Adapter Ready',
    providerTone: 'info',
    adapterName: 'miro/media_intel (Level 1/2 Probe)',
    description: 'Đối chiếu nhịp cắt cảnh (shot pacing), tỉ lệ giọng nữ và chữ OCR trên vỏ hộp KANS 377.',
  },
  {
    id: 'creator_research',
    label: 'Creator/Channel Research',
    viLabel: '3. Phân tích Kênh & KOL Reviewer',
    providerStatus: 'REA-MẮT Live Tab',
    providerTone: 'success',
    adapterName: 'miro/eye/tiktok_collector.py',
    description: 'Phân loại nhóm KOL Da liễu, Beauty Reviewer và Brand Showcase theo tệp khán giả.',
  },
  {
    id: 'source_comparison',
    label: 'Source Comparison',
    viLabel: '4. Đối chiếu Đa nguồn (Cross-check)',
    providerStatus: 'Local Adapter Ready',
    providerTone: 'success',
    adapterName: 'miro/research/synthesizer.py',
    description: 'So sánh trực tiếp KOL Pattern vs Brand Pattern để rút trích bài học chuyển đổi sang kịch bản.',
  },
  {
    id: 'url_reader',
    label: 'URL Reader',
    viLabel: '5. Đọc Tài liệu & Bảng INCI (URL Reader)',
    providerStatus: 'Local Adapter Ready',
    providerTone: 'info',
    adapterName: 'miro/research/url_reader.py',
    description: 'Đọc bảng công bố hoạt chất Phenylethyl Resorcinol (377) + Tranexamic Acid + Niacinamide.',
  },
  {
    id: 'web_search',
    label: 'Web Search',
    viLabel: '6. Tìm kiếm Web Mở rộng',
    providerStatus: 'NullProvider (Local Fallback)',
    providerTone: 'warning',
    adapterName: 'POST /api/research/search (NullProvider)',
    description: 'Khi BE ở chế độ NullProvider mặc định, chỉ trả metadata cục bộ — ưu tiên dùng REA-MẮT Live Tab.',
  },
];

export interface ResearchPageProps {
  initialResearchId?: string;
}

export function ResearchPage({ initialResearchId }: ResearchPageProps) {
  const navigate = useNavigate();
  const {
    activeProject,
    researchSessions,
    selectedResearch,
    selectedResearchId,
    setSelectedResearchId,
    assets,
    setSelectedAssetId,
    setSelectedAnalysisId,
    setEvidenceInspectorOpen,
    fourDimPreset,
  } = useMiroScenario();

  const [viewLevel, setViewLevel] = useState<'expressive' | 'balanced'>(
    initialResearchId ? 'balanced' : 'expressive'
  );
  const [activeSearchMode, setActiveSearchMode] = useState<SearchModeId>('tiktok_discovery');
  const [searchQuery, setSearchQuery] = useState<string>('KANS 377 serum Niacinamide Tranexamic Acid');
  const [epistemicFilter, setEpistemicFilter] = useState<'ALL' | 'Observation' | 'Inference' | 'Hypothesis'>('ALL');
  const [savedSourceIds, setSavedSourceIds] = useState<string[]>(['src-01', 'src-02']);
  const [toastNotice, setToastNotice] = useState<{
    variant: 'success' | 'info' | 'warning';
    title: string;
    message: string;
  } | null>(null);
  const [newQuestionModalOpen, setNewQuestionModalOpen] = useState<boolean>(false);
  const [draftQuestion, setDraftQuestion] = useState<string>('');
  const [isScanningLive, setIsScanningLive] = useState<boolean>(false);
  // FE-INT-D: BE thật — 6 operations POST /research/* qua BFF passthrough.
  // NullProvider (mặc định) → metadata cục bộ; MediaIntelProvider (nếu BE nạp
  // được) → frames thật. Fail-closed: BE down → báo rõ, không bịa kết quả.
  const researchSearch = useResearchSearch();
  const researchRead = useResearchRead();
  const researchChannel = useResearchChannel();
  const researchVideo = useResearchVideo();
  const researchCompare = useResearchCompare();
  const researchToProject = useResearchToProject();
  const [bePendingOp, setBePendingOp] = useState<string | null>(null);
  const [beResult, setBeResult] = useState<{
    op: string;
    evidence: string;
    summary: string;
    sources: string[];
    fetchedAt: string;
  } | null>(null);
  const [beError, setBeError] = useState<string | null>(null);

  const runBeOp = async (
    op: string,
    fn: () => Promise<{ summary: string; sources: string[]; fetched_at: string; evidence: string }>,
  ): Promise<boolean> => {
    setBePendingOp(op);
    setBeError(null);
    try {
      const res = await fn();
      setBeResult({
        op,
        evidence: res.evidence,
        summary: res.summary,
        sources: res.sources ?? [],
        fetchedAt: res.fetched_at,
      });
      return true;
    } catch (e) {
      setBeError((e as Error)?.message ?? `Lỗi ${op} (BE không reachable?)`);
      return false;
    } finally {
      setBePendingOp(null);
    }
  };
  // UX-D progressive disclosure: cau hoi + findings + sources la chinh; filters nang cao vao panel rieng
  const [showResearchAdvanced, setShowResearchAdvanced] = useState<boolean>(false);

  useEffect(() => {
    if (initialResearchId) {
      const exists = researchSessions.some((r) => r.id === initialResearchId);
      if (exists && selectedResearchId !== initialResearchId) {
        setSelectedResearchId(initialResearchId);
      }
      setViewLevel('balanced');
    }
  }, [initialResearchId, researchSessions, selectedResearchId, setSelectedResearchId]);

  const currentModeSpec =
    SEARCH_MODES.find((m) => m.id === activeSearchMode) ?? SEARCH_MODES[0];

  const filteredFindings: ResearchFindingItem[] = selectedResearch.findings.filter(
    (f) => epistemicFilter === 'ALL' || f.epistemicType === epistemicFilter
  );

  const handleSaveSourceToLibrary = (sourceId: string, author: string) => {
    if (!savedSourceIds.includes(sourceId)) {
      setSavedSourceIds((prev) => [...prev, sourceId]);
    }
    setToastNotice({
      variant: 'success',
      title: `Đã lưu nguồn ${author} vào Kho Tài nguyên (SHA-256).`,
      message: 'Liên kết trực tiếp với Asset ast-kans-kol-01 trong bộ sưu tập Chiến dịch KANS 377.',
    });
  };

  const handleAnalyzeInMediaIntel = (sourceId: string) => {
    const targetAssetId = sourceId === 'src-02' ? 'ast-kans-kol-02' : 'ast-kans-kol-01';
    const targetAnalysisId = sourceId === 'src-03' ? 'ana-kans-02' : 'ana-kans-01';
    setSelectedAssetId(targetAssetId);
    setSelectedAnalysisId(targetAnalysisId);
    navigate(`/media-intelligence/analyses/${targetAnalysisId}`);
  };

  // FE-INT-D: dispatch operation BE thật theo search mode đang chọn.
  // - web_search → POST /research/search (NullProvider: metadata cục bộ)
  // - url_reader → POST /research/read (đọc URL/INCI)
  // - creator_research/tiktok_discovery → POST /research/channel
  // - video_research → POST /research/video (include_frames=true nếu có URL video)
  // - source_comparison → POST /research/compare (2 URL nguồn đầu phiên)
  const handleSimulateLiveScan = () => {
    setIsScanningLive(true);
    const q = searchQuery.trim();
    const op = ((): { label: string; fn: () => Promise<{ summary: string; sources: string[]; fetched_at: string; evidence: string }> } => {
      switch (activeSearchMode) {
        case 'web_search':
          return { label: 'search', fn: () => researchSearch.mutateAsync({ query: q || 'KANS 377', limit: 10 }) };
        case 'url_reader':
          return {
            label: 'read',
            fn: () => researchRead.mutateAsync(/^https?:\/\//i.test(q) ? q : selectedResearch.sources[0]?.url ?? ''),
          };
        case 'video_research':
          return {
            label: 'video',
            fn: () => researchVideo.mutateAsync({
              url: /^https?:\/\//i.test(q) ? q : selectedResearch.sources[0]?.url ?? '',
              includeFrames: true,
            }),
          };
        case 'source_comparison': {
          const urls = selectedResearch.sources.map((s) => s.url);
          return {
            label: 'compare',
            fn: () => researchCompare.mutateAsync({
              urlA: /^https?:\/\//i.test(q) ? q : urls[0] ?? '',
              urlB: urls[1] ?? urls[0] ?? '',
              includeFrames: false,
            }),
          };
        }
        case 'creator_research':
        case 'tiktok_discovery':
        default:
          return {
            label: 'channel',
            fn: () => researchChannel.mutateAsync({
              channelUrl: /^https?:\/\//i.test(q) ? q : 'https://www.tiktok.com/@kans.official.vn',
              maxVideos: 10,
            }),
          };
      }
    })();
    runBeOp(op.label, op.fn).then((ok) => {
      setIsScanningLive(false);
      setToastNotice({
        variant: ok ? 'info' : 'warning',
        title: ok
          ? 'Đã nhận kết quả BE thật (xem panel Kết quả BE bên dưới).'
          : 'BE không reachable — giữ dữ liệu scenario.',
        message: `Operation ${op.label} · ${searchQuery.trim() || '(truy vấn mặc định phiên)'}.`,
      });
    });
  };

  const getEpistemicBadge = (type: ResearchFindingItem['epistemicType']) => {
    if (type === 'Observation') {
      return {
        tone: 'success' as SemanticBadgeTone,
        label: 'Observation (Quan sát thực tế)',
        code: 'E02-OBS',
      };
    }
    if (type === 'Inference') {
      return {
        tone: 'info' as SemanticBadgeTone,
        label: 'Inference (Suy luận có căn cứ)',
        code: 'E02-INF',
      };
    }
    return {
      tone: 'warning' as SemanticBadgeTone,
      label: 'Hypothesis (Giả thuyết cần kiểm chứng)',
      code: 'E02-HYP',
    };
  };

  return (
    <AppShell>
      <div className="p-4 sm:p-6 max-w-[1440px] mx-auto space-y-5">
        {/* 1. Four-Dimensional State Bar */}
        <FourDimStateBar
          screenTitle="Screen Group K · Research Workspace"
          maturity="Verified"
          track="Track A"
          customDomainLabel={`Session: ${selectedResearch.id} (${selectedResearch.status.toUpperCase()})`}
          customEvidenceLabel="REA-MẮT Eye Records + Media Intel E02"
        />

        {/* 2. Project Context & 11-Step Journey Stepper */}
        <ProjectContextBar showJourneyStepper />

        {/* Optional Toast Notification */}
        {toastNotice && (
          <div className="flex justify-end">
            <TactileToastCard
              variant={toastNotice.variant}
              title={toastNotice.title}
              message={toastNotice.message}
              onClose={() => setToastNotice(null)}
            />
          </div>
        )}

        {/* 3. Tactile Page Header */}
        <TactilePageHeader
          topic="research"
          moduleColor="sand"
          title="Bàn làm việc Nghiên cứu & Đối chiếu Tín hiệu."
          subtitle={`Dự án: ${activeProject.title} · Tách bạch rõ Quan sát thật (Observation), Suy luận (Inference) và Giả thuyết cơ hội (Hypothesis) — Cấm đánh đồng Trend Score với Doanh thu.`}
          pills={[
            {
              id: 'mode-expressive',
              label: 'Chế độ Expressive (Tổng quan Khám phá)',
              icon: <Compass className="size-3.5" />,
              active: viewLevel === 'expressive',
              onClick: () => setViewLevel('expressive'),
            },
            {
              id: 'mode-balanced',
              label: 'Chế độ Balanced (10 Thành phần Cốt lõi)',
              icon: <Microscope className="size-3.5" />,
              active: viewLevel === 'balanced',
              onClick: () => setViewLevel('balanced'),
            },
            ...researchSessions.map((sess) => ({
              id: sess.id,
              label: `Phiên: ${sess.id === 'res-kans-kol' ? '15 KOL KANS 377' : 'Đối chiếu INCI 377'}`,
              active: selectedResearchId === sess.id,
              onClick: () => {
                setSelectedResearchId(sess.id);
                navigate(`/research/${sess.id}`);
              },
            })),
          ]}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <TactileButton
                variant="tactile-pill"
                size="sm"
                icon={<Eye className="size-4" />}
                onClick={() => setEvidenceInspectorOpen(true, 'ana-kans-01')}
              >
                Thanh tra Bằng chứng
              </TactileButton>
              <TactileButton
                variant={showResearchAdvanced ? 'primary-ink' : 'tactile-pill'}
                size="sm"
                icon={<Filter className="size-4" />}
                onClick={() => setShowResearchAdvanced((v) => !v)}
              >
                {showResearchAdvanced ? 'An loc nang cao' : 'Loc nang cao'}
              </TactileButton>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                icon={<Sparkles className="size-4" />}
                onClick={() => setNewQuestionModalOpen(true)}
              >
                + Đặt Câu hỏi Nghiên cứu
              </TactileButton>
            </div>
          }
        />

        {/* Edge-State Simulation Handling (Loading / Empty) */}
        {fourDimPreset === 'loading' && (
          <div className="ds-tactile-card p-8 flex flex-col items-center justify-center text-center space-y-3 bg-[#FEFDFA]">
            <Loader2 className="size-8 animate-spin text-[#6E582C]" />
            <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
              Đang thu thập Eye Records từ Browser Gateway (Profile 20)...
            </h3>
            <p className="text-[13px] text-[#4E4A40] max-w-lg">
              Mắt REA-MẮT đang đọc danh sách video theo locator <code className="font-mono">post_id-first</code> và đối chiếu mã băm SHA-256 trong kho.
            </p>
          </div>
        )}

        {fourDimPreset === 'empty' && (
          <div className="ds-tactile-card p-8 flex flex-col items-center justify-center text-center space-y-3 bg-[#FEFDFA]">
            <MiroModuleIllustration topic="research" className="w-32 h-24" />
            <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
              Chưa có phiên nghiên cứu nào trong bộ lọc này.
            </h3>
            <p className="text-[13.5px] text-[#4E4A40] max-w-md">
              Khởi tạo ngay phiên trinh sát 15 video KOL KANS 377 từ mẫu chuẩn hoặc bấm Reset trên thanh 4-Dim State.
            </p>
          </div>
        )}

        {/* EXPRESSIVE OVERVIEW CARDS (Shown when in Expressive mode) */}
        {viewLevel === 'expressive' && (
          <div className="ds-section-tray p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  className="text-[20px] font-extrabold text-[#1D1C27]"
                  style={{ fontFamily: 'var(--ds-font-display)' }}
                >
                  Không gian Khám phá & Hồ sơ Nghiên cứu Chiến dịch.
                </h2>
                <p className="text-[13px] text-[#4E4A40]">
                  Chọn một hồ sơ nghiên cứu hoặc năng lực trinh sát để mở bàn làm việc 10 bước chuẩn nhận thức luận.
                </p>
              </div>
              <TactileMetaChip
                label="Chuẩn nhận thức luận"
                value="E02 · Observation ≠ Hypothesis"
                highlight
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <TactileModuleCard
                topic="research"
                moduleColor="sand"
                countBadge="PHIÊN CHÍNH · 15 VIDEOS"
                title="Nghiên cứu 15 KOL KANS 377."
                description="Phân tích cấu trúc Hook 3s, sơ đồ 3 hoạt chất 377 và nhịp dựng 2.7s/shot trên TikTok & Douyin."
                active={selectedResearchId === 'res-kans-kol'}
                onClick={() => {
                  setSelectedResearchId('res-kans-kol');
                  setViewLevel('balanced');
                }}
              />
              <TactileModuleCard
                topic="browser"
                moduleColor="blue"
                countBadge="REA-MẮT · PROFILE 20"
                title="Trinh sát Tín hiệu Live Tab."
                description="Đọc trực tiếp eye-records từ Chrome Profile 20 qua Browser Gateway 127.0.0.1:18767 (Read-only)."
                active={activeSearchMode === 'tiktok_discovery'}
                onClick={() => {
                  setActiveSearchMode('tiktok_discovery');
                  setViewLevel('balanced');
                }}
              />
              <TactileModuleCard
                topic="media-studio"
                moduleColor="pink"
                countBadge="MIRO/MEDIA_INTEL · LEVEL 2"
                title="Liên thông Phân tích Media."
                description="Chuyển thẳng video nguồn từ bàn nghiên cứu sang cắt cảnh 19 shots, OCR và tách Stems."
                onClick={() => handleAnalyzeInMediaIntel('src-01')}
              />
            </div>
          </div>
        )}

        {/* ====================================================================
            10 CORE RESEARCH COMPONENTS (res-kans-kol Full Workbench)
            ==================================================================== */}

        {/* ROW 1: 01 Research Question (chinh) + 02 Search Strategy (panel nang cao an/mo) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 01. Research Question */}
          <div className={(showResearchAdvanced ? "lg:col-span-5 " : "lg:col-span-12 ") + "ds-tactile-card p-5 space-y-3.5 bg-[#FEFDFA] flex flex-col justify-between"}>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E8DBBE] border border-[#C2AA78] text-[#473614] text-[12px] font-extrabold">
                  <Target className="size-3.5" />
                  <span>01 · RESEARCH QUESTION</span>
                </span>
                <TactileSemanticBadge
                  tone={selectedResearch.status === 'completed' ? 'success' : 'warning'}
                >
                  {selectedResearch.status === 'completed'
                    ? 'ĐẠT · Đã xác minh chéo'
                    : 'Đang thu thập'}
                </TactileSemanticBadge>
              </div>

              <h2
                className="text-[18px] font-extrabold text-[#1D1C27] leading-snug"
                style={{ fontFamily: 'var(--ds-font-display)' }}
              >
                {selectedResearch.title}.
              </h2>

              <div className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#C2AA78] p-3.5 space-y-1.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E582C]">
                  Câu hỏi nghiên cứu trọng tâm (Chiến dịch KANS 377):
                </span>
                <p className="text-[14px] font-bold text-[#1D1C27] leading-relaxed">
                  “{selectedResearch.question}”
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-[#DED6C6] flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#4E4A40]">
              <div className="flex items-center gap-2">
                <TactileMetaChip label="Mã phiên" value={selectedResearch.id} highlight />
                <TactileMetaChip label="Cập nhật" value={selectedResearch.updatedAt} />
              </div>
              <div className="flex items-center gap-1.5">
                {researchSessions.map((r) => (
                  <TactileButton
                    key={r.id}
                    variant={r.id === selectedResearchId ? 'primary-ink' : 'tactile-pill'}
                    size="xs"
                    onClick={() => setSelectedResearchId(r.id)}
                  >
                    {r.id === 'res-kans-kol' ? 'Phiên 15 KOL' : 'Phiên INCI 377'}
                  </TactileButton>
                ))}
              </div>
            </div>
          </div>

          {/* 02. Search Strategy & Provider Readiness (panel nang cao) */}
          <div className={showResearchAdvanced ? "lg:col-span-7 ds-tactile-card p-5 space-y-3.5 bg-[#FEFDFA]" : "hidden"}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#CCDFED] border border-[#82B1D8] text-[#1B3F60] text-[12px] font-extrabold">
                <Search className="size-3.5" />
                <span>02 · SEARCH STRATEGY & PROVIDER READINESS</span>
              </span>
              <div className="flex items-center gap-2">
                <TactileSemanticBadge tone={currentModeSpec.providerTone}>
                  Provider: {currentModeSpec.providerStatus}
                </TactileSemanticBadge>
                <TactileMetaChip label="Adapter" value={currentModeSpec.adapterName} />
              </div>
            </div>

            {/* 6 Search Modes Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {SEARCH_MODES.map((mode) => {
                const isSelected = mode.id === activeSearchMode;
                return (
                  <TactileButton
                    key={mode.id}
                    variant={isSelected ? 'primary-ink' : 'tactile-pill'}
                    size="xs"
                    onClick={() => setActiveSearchMode(mode.id)}
                  >
                    {mode.label}
                  </TactileButton>
                );
              })}
            </div>

            {/* Active Mode Details & Provider Readiness Honest Notice */}
            <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-extrabold text-[#1D1C27]">
                  {currentModeSpec.viLabel}
                </span>
                <span className="text-[11.5px] font-mono text-[#6E582C]">
                  {currentModeSpec.adapterName}
                </span>
              </div>
              <p className="text-[12.5px] text-[#4E4A40]">{currentModeSpec.description}</p>
              <p className="text-[12px] text-[#7C7465] border-t border-[#DED6C6] pt-1.5">
                <strong className="text-[#1D1C27]">Chiến lược phiên:</strong> {selectedResearch.strategy}
              </p>
            </div>

            {/* Interactive Query Input */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex-1">
                <TactileInput
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  clearable
                  onClear={() => setSearchQuery('')}
                  icon={<Search className="size-4" />}
                  placeholder="Nhập truy vấn nghiên cứu hoặc URL TikTok/Douyin cần đối chiếu qua REA-MẮT..."
                />
              </div>
              <TactileButton
                variant="warm-bronze"
                size="md"
                loading={isScanningLive || bePendingOp !== null}
                icon={<Radio className="size-4" />}
                onClick={handleSimulateLiveScan}
              >
                {activeSearchMode === 'web_search' ? 'Tìm kiếm (BE)' :
                 activeSearchMode === 'url_reader' ? 'Đọc URL (BE)' :
                 activeSearchMode === 'video_research' ? 'Phân tích video (BE)' :
                 activeSearchMode === 'source_comparison' ? 'Đối chiếu 2 nguồn (BE)' :
                 'Quét kênh (BE)'}
              </TactileButton>
            </div>

            {/* FE-INT-D: Kết quả BE thật (fail-closed, không bịa) */}
            {(beResult || beError) && (
              <div className={`rounded-[14px] border p-3 space-y-1.5 ${
                beError
                  ? 'bg-[#FCF0D8] border-[#E2B86B]'
                  : 'bg-[#EEF7F1] border-[#8EC9A3]'
              }`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-extrabold text-[#1D1C27]">
                    Kết quả BE thật — {beResult ? `POST /research/${beResult.op}` : 'lỗi gọi BE'}
                  </span>
                  {beResult && (
                    <TactileSemanticBadge tone={beResult.evidence === 'frames_analyzed' ? 'success' : 'warning'}>
                      evidence: {beResult.evidence}
                    </TactileSemanticBadge>
                  )}
                </div>
                {beError ? (
                  <p className="text-[12.5px] text-[#5A3606]">{beError} — dữ liệu scenario bên dưới giữ nguyên.</p>
                ) : beResult && (
                  <>
                    <p className="text-[12.5px] font-bold text-[#1D1C27]">{beResult.summary}</p>
                    <p className="text-[11.5px] font-mono text-[#4E4A40] break-all">
                      {beResult.sources.slice(0, 5).join(' · ') || '(không có source URL)'}
                    </p>
                    <p className="text-[11px] text-[#7C7465]">fetched_at: {beResult.fetchedAt}</p>
                  </>
                )}
              </div>
            )}

            {/* FE-INT-D: Chuyển sang project (BE POST /research/to-project) */}
            <div className="flex flex-wrap items-center gap-2">
              <TactileButton
                variant="tactile-pill"
                size="xs"
                loading={researchToProject.isPending}
                icon={<FolderKanban className="size-3.5" />}
                onClick={() => {
                  const reqId = `res-${selectedResearch.id}-${Date.now().toString(36)}`.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 80);
                  researchToProject.mutate(
                    {
                      request_id: reqId,
                      title: selectedResearch.title,
                      source_url: selectedResearch.sources[0]?.url ?? '',
                      transcript: '',
                    },
                    {
                      onSuccess: () => setToastNotice({
                        variant: 'success',
                        title: 'BE đã nhận yêu cầu dựng từ nguồn.',
                        message: `request_id ${reqId} · kiểm tra task queue.`,
                      }),
                      onError: (e) => setToastNotice({
                        variant: 'warning',
                        title: 'BE từ chối / không reachable.',
                        message: (e as Error)?.message ?? 'Giữ dữ liệu scenario.',
                      }),
                    },
                  );
                }}
              >
                Dựng từ nguồn (BE to-project)
              </TactileButton>
            </div>
          </div>
        </div>

        {/* ROW 2: 03 Source Collection (chinh) + 04 Sampling (panel nang cao an/mo) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 03. Source Collection */}
          <div className={(showResearchAdvanced ? "lg:col-span-8 " : "lg:col-span-12 ") + "ds-tactile-card p-5 space-y-3.5 bg-[#FEFDFA]"}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E8DBBE] border border-[#C2AA78] text-[#473614] text-[12px] font-extrabold">
                  <Video className="size-3.5" />
                  <span>03 · SOURCE COLLECTION (NGUỒN THU THẬP ĐÃ XÁC MINH)</span>
                </span>
                <TactileMetaChip
                  label="Nguồn mẫu"
                  value={`${selectedResearch.sources.length} nguồn đại diện / 15 mẫu`}
                  highlight
                />
              </div>
              <span className="text-[12px] font-bold text-[#185C37] flex items-center gap-1">
                <ShieldCheck className="size-4" />
                <span>Không cần nhập lại URL khi chuyển sang Media Intelligence</span>
              </span>
            </div>

            <div className="space-y-2.5">
              {selectedResearch.sources.map((src) => {
                const isSaved = savedSourceIds.includes(src.id);
                const linkedAsset =
                  src.id === 'src-02'
                    ? assets.find((a) => a.id === 'ast-kans-kol-02')
                    : assets.find((a) => a.id === 'ast-kans-kol-01');

                return (
                  <div
                    key={src.id}
                    className="rounded-[16px] p-3.5 bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] hover:border-[#8B713E] transition-all flex flex-col md:flex-row md:items-center justify-between gap-3"
                  >
                    {/* Row 1 + Row 2 (2-Row Tactile List Pattern) */}
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#1D1C27] text-[#FEFDFA] text-[11px] font-extrabold">
                          {src.platform}
                        </span>
                        <span className="text-[14.5px] font-extrabold text-[#1D1C27]">
                          {src.author}
                        </span>
                        <TactileSemanticBadge tone={src.verified ? 'success' : 'warning'}>
                          {src.verified
                            ? 'REA-MẮT Verified (Level 2)'
                            : 'Audio-only Probe (Level 1 Partial)'}
                        </TactileSemanticBadge>
                        <TactileMetaChip value={src.views} />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#7C7465]">
                        <span className="font-mono truncate max-w-[460px]">{src.url}</span>
                        {linkedAsset && (
                          <span className="font-mono text-[#6E582C] font-bold">
                            → Kho: {linkedAsset.id} ({linkedAsset.sha256.slice(0, 16)}…)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons: Save to Library & Direct Handoff to Media Intelligence */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <TactileButton
                        variant={isSaved ? 'tactile-pill' : 'module-tint'}
                        moduleColor="sand"
                        size="xs"
                        icon={
                          isSaved ? (
                            <CheckCircle2 className="size-3.5 text-[#185C37]" />
                          ) : (
                            <Library className="size-3.5" />
                          )
                        }
                        onClick={() => handleSaveSourceToLibrary(src.id, src.author)}
                      >
                        {isSaved ? 'Đã lưu trong Library' : 'Lưu vào Library'}
                      </TactileButton>

                      <TactileButton
                        variant="warm-bronze"
                        size="xs"
                        icon={<Film className="size-3.5" />}
                        trailingIcon={<ArrowRight className="size-3.5" />}
                        onClick={() => handleAnalyzeInMediaIntel(src.id)}
                      >
                        Phân tích trong Media Intelligence
                      </TactileButton>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 04. Sampling Criteria & Breakdown (panel nang cao) */}
          <div className={showResearchAdvanced ? "lg:col-span-4 ds-tactile-card p-5 space-y-3.5 bg-[#FEFDFA] flex flex-col justify-between" : "hidden"}>
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E8DBBE] border border-[#C2AA78] text-[#473614] text-[12px] font-extrabold">
                  <Filter className="size-3.5" />
                  <span>04 · SAMPLING (QUY MÔ MẪU)</span>
                </span>
                <TactileMetaChip label="N" value="15 Videos" highlight />
              </div>

              <p className="text-[13.5px] font-bold text-[#1D1C27] leading-relaxed">
                {selectedResearch.sampling}
              </p>

              <div className="space-y-2 pt-1">
                {[
                  {
                    group: 'Nhóm 1: Beauty Reviewer độc lập',
                    count: '7 videos (47%)',
                    note: 'Tập trung test chất kem 15s & phản hồi da thật',
                  },
                  {
                    group: 'Nhóm 2: Brand Showcase (@kans.official.vn)',
                    count: '5 videos (33%)',
                    note: 'Tập trung thông điệp khuyến mãi & bộ 3 sản phẩm',
                  },
                  {
                    group: 'Nhóm 3: Bác sĩ / Dược sĩ da liễu',
                    count: '3 videos (20%)',
                    note: 'Phân tích cơ chế ức chế melanin của hoạt chất 377',
                  },
                ].map((item) => (
                  <div
                    key={item.group}
                    className="rounded-[12px] bg-[#FAF5EC] border border-[#DED6C6] p-2.5 space-y-0.5"
                  >
                    <div className="flex items-center justify-between text-[12.5px] font-extrabold text-[#1D1C27]">
                      <span>{item.group}</span>
                      <span className="font-mono text-[#6E582C]">{item.count}</span>
                    </div>
                    <p className="text-[11.5px] text-[#4E4A40]">{item.note}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[12px] bg-[#EEF7F1] border border-[#8EC9A3] p-2.5 text-[12px] text-[#164228]">
              <strong className="font-extrabold">Tiêu chí loại trừ:</strong> Đã loại bỏ các video re-up không rõ nguồn hoặc thiếu post_id gốc.
            </div>
          </div>
        </div>

        {/* ROW 3: 05 Source Comparison (KOL Pattern vs Brand Pattern vs Takeaway) */}
        <div className="ds-tactile-card p-5 space-y-3.5 bg-[#FEFDFA]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E8DBBE] border border-[#C2AA78] text-[#473614] text-[12px] font-extrabold">
                <GitCompare className="size-3.5" />
                <span>05 · SOURCE COMPARISON (ĐỐI CHIẾU CẤU TRÚC KOL VS BRAND)</span>
              </span>
              <TactileMetaChip
                label="Chiều đối chiếu"
                value={`${selectedResearch.comparison.length || 3} chiều cốt lõi`}
              />
            </div>
            <span className="text-[12px] text-[#4E4A40]">
              Đầu vào trực tiếp cho Giai đoạn 03 & 04 của Creative Studio (<code className="font-mono">stu-kans-review-01</code>)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {(selectedResearch.comparison.length > 0
              ? selectedResearch.comparison
              : [
                  {
                    dimension: 'Cơ chế Tác động Hoạt chất',
                    kolPattern: 'Nhấn mạnh trải nghiệm dịu nhẹ, không châm chích.',
                    brandPattern: 'Công bố nồng độ chuẩn Phenylethyl Resorcinol 377.',
                    takeaway: 'Kết hợp cả đồ họa cơ chế lẫn cảnh thoa thực tế.',
                  },
                ]
            ).map((comp, idx) => (
              <div
                key={comp.dimension}
                className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E582C]">
                      Chiều #{idx + 1}
                    </span>
                    <TactileMetaChip value="Cross-checked" />
                  </div>
                  <h3 className="text-[15.5px] font-extrabold text-[#1D1C27]">
                    {comp.dimension}
                  </h3>

                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5 space-y-1">
                    <span className="text-[11px] font-extrabold text-[#1E4E79] block">
                      KOL / Reviewer Pattern:
                    </span>
                    <p className="text-[12.5px] text-[#1D1C27]">{comp.kolPattern}</p>
                  </div>

                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5 space-y-1">
                    <span className="text-[11px] font-extrabold text-[#571A30] block">
                      Brand Showcase Pattern:
                    </span>
                    <p className="text-[12.5px] text-[#1D1C27]">{comp.brandPattern}</p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#EFE5D0] border border-[#8B713E] p-2.5 space-y-1">
                  <span className="text-[11px] font-extrabold text-[#6E582C] block">
                    ✦ Takeaway cho Kịch bản KANS 377:
                  </span>
                  <p className="text-[12.5px] font-bold text-[#1D1C27]">{comp.takeaway}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ROW 4: 06 Findings (3-Tier Epistemic Classification) & Trend Opportunity Radar */}
        <div className="ds-section-tray p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1D1C27] text-[#FEFDFA] text-[12px] font-extrabold">
                  <Scale className="size-3.5" />
                  <span>06 · FINDINGS & TREND OPPORTUNITY RADAR (PHÂN LOẠI NHẬN THỨC LUẬN 3 CẤP)</span>
                </span>
                <TactileSemanticBadge tone="warning">
                  LUẬT CỨNG: Cấm đánh đồng Trend Score với Doanh thu thật
                </TactileSemanticBadge>
              </div>
              <p className="text-[13px] text-[#4E4A40]">
                Mỗi phát hiện bắt buộc gắn nhãn <strong className="text-[#185C37]">Observation</strong>,{' '}
                <strong className="text-[#1E4E79]">Inference</strong> hoặc{' '}
                <strong className="text-[#7A4B0A]">Hypothesis</strong> kèm 4 chỉ số độc lập.
              </p>
            </div>

            {/* Epistemic Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: `Tất cả (${selectedResearch.findings.length})` },
                  { id: 'Observation', label: 'Observation (Quan sát)' },
                  { id: 'Inference', label: 'Inference (Suy luận)' },
                  { id: 'Hypothesis', label: 'Hypothesis (Giả thuyết)' },
                ] as const
              ).map((tab) => (
                <TactileButton
                  key={tab.id}
                  variant={epistemicFilter === tab.id ? 'primary-ink' : 'tactile-pill'}
                  size="xs"
                  onClick={() => setEpistemicFilter(tab.id)}
                >
                  {tab.label}
                </TactileButton>
              ))}
            </div>
          </div>

          {/* Finding Cards with 4 Separated Radar Metrics */}
          <div className="space-y-3.5">
            {filteredFindings.map((finding) => {
              const badge = getEpistemicBadge(finding.epistemicType);
              return (
                <div
                  key={finding.id}
                  className="rounded-[18px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] shadow-[0_3px_0_#C2B295] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <TactileSemanticBadge tone={badge.tone}>
                        {badge.label}
                      </TactileSemanticBadge>
                      <TactileMetaChip label="Mã" value={`${finding.id} · ${badge.code}`} />
                      <span className="text-[12px] font-mono text-[#7C7465]">
                        Nguồn: {finding.sourceCitation}
                      </span>
                    </div>
                    <TactileMetaChip
                      label="Confidence Score"
                      value={`${finding.confidenceScore}%`}
                      highlight={finding.confidenceScore >= 85}
                    />
                  </div>

                  <p className="text-[14.5px] font-extrabold text-[#1D1C27] leading-snug">
                    {finding.statement}
                  </p>

                  {/* 4 Independent Metrics Grid (Trend Opportunity Radar) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
                    <div className="rounded-[12px] bg-[#FAF5EC] border border-[#DED6C6] p-3 space-y-1">
                      <span className="text-[11px] font-extrabold uppercase text-[#6E582C] flex items-center gap-1">
                        <TrendingUp className="size-3.5" />
                        <span>1. Observed Heat (Độ nóng)</span>
                      </span>
                      <p className="text-[12.5px] font-bold text-[#1D1C27]">
                        {finding.observedHeat ?? 'Đã ghi nhận tương tác'}
                      </p>
                    </div>

                    <div className="rounded-[12px] bg-[#EEF7F1] border border-[#8EC9A3] p-3 space-y-1">
                      <span className="text-[11px] font-extrabold uppercase text-[#185C37] flex items-center gap-1">
                        <ShieldCheck className="size-3.5" />
                        <span>2. Evidence Confidence</span>
                      </span>
                      <p className="text-[12.5px] font-bold text-[#164228]">
                        {finding.evidenceConfidence ?? `${finding.confidenceScore}% Verified`}
                      </p>
                    </div>

                    <div className="rounded-[12px] bg-[#EDF4FA] border border-[#90B8DF] p-3 space-y-1">
                      <span className="text-[11px] font-extrabold uppercase text-[#1E4E79] flex items-center gap-1">
                        <Sparkles className="size-3.5" />
                        <span>3. Opportunity Hypothesis</span>
                      </span>
                      <p className="text-[12.5px] font-bold text-[#1B3F60]">
                        {finding.opportunityHypothesis ?? 'Giả thuyết tối ưu kịch bản'}
                      </p>
                    </div>

                    <div className="rounded-[12px] bg-[#FCF0D8] border border-[#E2B86B] p-3 space-y-1">
                      <span className="text-[11px] font-extrabold uppercase text-[#7A4B0A] flex items-center gap-1">
                        <AlertTriangle className="size-3.5" />
                        <span>4. Actual Business Outcome</span>
                      </span>
                      <p className="text-[12.5px] font-bold text-[#5A3606]">
                        {finding.actualOutcome} · <span className="underline">Chưa xác minh doanh thu</span>
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ROW 5: 07 Counterevidence + 08 Evidence Confidence + 09 Limitations */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* 07. Counterevidence */}
          <div className="lg:col-span-5 ds-tactile-card p-5 space-y-3 bg-[#FEFDFA]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FCE6E6] border border-[#E09494] text-[#8A1C1C] text-[12px] font-extrabold">
                <ShieldAlert className="size-3.5" />
                <span>07 · COUNTEREVIDENCE (PHẢN CHỨNG)</span>
              </span>
              <TactileSemanticBadge tone="warning">Bắt buộc đối chiếu</TactileSemanticBadge>
            </div>

            <p className="text-[12.5px] text-[#4E4A40]">
              Những góc nhìn phản biện, sai lệch do quảng cáo trả phí hoặc phản ứng phụ trên da nhạy cảm cần đưa vào lưu ý kịch bản:
            </p>

            <div className="space-y-2">
              {selectedResearch.counterevidence.map((ce, i) => (
                <div
                  key={i}
                  className="rounded-[12px] bg-[#FFF8F8] border border-[#E09494] p-3 flex items-start gap-2.5 text-[13px] text-[#1D1C27]"
                >
                  <AlertTriangle className="size-4 text-[#8A1C1C] shrink-0 mt-0.5" />
                  <span className="font-medium leading-snug">{ce}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 08. Evidence Confidence & 09. Limitations */}
          <div className="lg:col-span-7 ds-tactile-card p-5 space-y-4 bg-[#FEFDFA]">
            {/* 08 */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF7F1] border border-[#8EC9A3] text-[#185C37] text-[12px] font-extrabold">
                  <FileCheck2 className="size-3.5" />
                  <span>08 · EVIDENCE CONFIDENCE (ĐỘ TIN CẬY TỔNG THỂ)</span>
                </span>
                <TactileMetaChip label="Mức xác thực" value="Level 2 + Level 1 Mix" highlight />
              </div>
              <div className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 text-[13.5px] font-bold text-[#1D1C27]">
                {selectedResearch.confidence}
              </div>
            </div>

            {/* 09 */}
            <div className="space-y-2 pt-1 border-t border-[#DED6C6]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FCF0D8] border border-[#E2B86B] text-[#7A4B0A] text-[12px] font-extrabold">
                  <AlertTriangle className="size-3.5" />
                  <span>09 · LIMITATIONS & RESIDUAL UNKNOWNS (GIỚI HẠN DỮ LIỆU)</span>
                </span>
                <TactileSemanticBadge tone="warning">Epistemic Honesty E02</TactileSemanticBadge>
              </div>
              <div className="space-y-2">
                {selectedResearch.limitations.map((lim, i) => (
                  <div
                    key={i}
                    className="rounded-[12px] bg-[#FAF5EC] border border-[#E2B86B] p-3 text-[13px] text-[#4E4A40] font-medium flex items-start gap-2"
                  >
                    <span className="font-mono font-extrabold text-[#7A4B0A]">0{i + 1}.</span>
                    <span>{lim}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* ROW 6: 10 Research Report & 5 Natural Handoff Destinations */}
        <div className="ds-tactile-card-featured p-5 space-y-4 bg-[#FEFDFA]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#6E582C] text-[#FEFDFA] text-[12px] font-extrabold">
                <Share2 className="size-3.5" />
                <span>10 · RESEARCH REPORT & CROSS-SCREEN HANDOFF</span>
              </span>
              <TactileMetaChip label="Provenance" value="rea-eye + miro/media_intel" highlight />
            </div>
            <TactileSemanticBadge tone="success">
              Sẵn sàng chuyển giao ngữ cảnh (Không mất dấu vết nguồn)
            </TactileSemanticBadge>
          </div>

          <div className="rounded-[14px] bg-[#FAF5EC] border-[1.5px] border-[#8B713E] p-4 space-y-1.5">
            <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#6E582C]">
              Tóm tắt Báo cáo & Khuyến nghị Sản xuất (Executive Synthesis):
            </span>
            <p className="text-[14.5px] font-bold text-[#1D1C27] leading-relaxed">
              {selectedResearch.reportSummary}
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-[12px] font-extrabold uppercase tracking-wider text-[#4E4A40] block">
              5 Điểm Bàn giao Tự nhiên (Bấm để chuyển thẳng kèm ngữ cảnh KANS 377):
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <TactileButton
                variant="tactile-pill"
                size="md"
                icon={<FolderKanban className="size-4 text-[#6E582C]" />}
                onClick={() => navigate('/projects/proj-kans-377')}
                className="justify-between"
              >
                1. Project KANS 377
              </TactileButton>

              <TactileButton
                variant="tactile-pill"
                size="md"
                icon={<Library className="size-4 text-[#6E582C]" />}
                onClick={() => {
                  setSelectedAssetId('ast-kans-kol-01');
                  navigate('/library');
                }}
                className="justify-between"
              >
                2. Resource Library
              </TactileButton>

              <TactileButton
                variant="module-tint"
                moduleColor="pink"
                size="md"
                icon={<Film className="size-4" />}
                onClick={() => handleAnalyzeInMediaIntel('src-01')}
                className="justify-between"
              >
                3. Media Intelligence
              </TactileButton>

              <TactileButton
                variant="warm-bronze"
                size="md"
                icon={<Sparkles className="size-4" />}
                onClick={() => navigate('/studio/projects/stu-kans-review-01')}
                className="justify-between"
              >
                4. Creative Studio
              </TactileButton>

              <TactileButton
                variant="module-tint"
                moduleColor="lavender"
                size="md"
                icon={<BookOpen className="size-4" />}
                onClick={() => navigate('/knowledge')}
                className="justify-between"
              >
                5. Knowledge & Skills
              </TactileButton>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Đặt Câu hỏi Nghiên cứu Mới */}
      <TactileModal
        open={newQuestionModalOpen}
        onClose={() => setNewQuestionModalOpen(false)}
        title="Khởi tạo Câu hỏi Nghiên cứu mới trong Chiến dịch KANS 377."
        quotaBadge="REA-MẮT Read-Only"
        size="md"
        footer={
          <>
            <span className="text-[12px] text-[#4E4A40]">
              Mặc định tuân thủ phân tách 3 cấp: Observation · Inference · Hypothesis.
            </span>
            <div className="flex items-center gap-2">
              <TactileButton variant="ghost" size="sm" onClick={() => setNewQuestionModalOpen(false)}>
                Hủy
              </TactileButton>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                onClick={() => {
                  setNewQuestionModalOpen(false);
                  setToastNotice({
                    variant: 'info',
                    title: 'Đã cập nhật mục tiêu trinh sát vào phiên res-kans-kol.',
                    message: draftQuestion || 'Đã đồng bộ câu hỏi nghiên cứu với Profile 20.',
                  });
                }}
              >
                Lưu & Gắn vào Phiên
              </TactileButton>
            </div>
          </>
        }
      >
        <div className="space-y-4">
          <TactileFormField
            label="Câu hỏi nghiên cứu (Research Question)"
            required
            hint="Nêu rõ giả thuyết cần kiểm chứng để Eye Collector thu thập đúng post_id và biến số."
          >
            <TactileInput
              value={draftQuestion}
              onChange={(e) => setDraftQuestion(e.target.value)}
              placeholder="VD: So sánh tỷ lệ giữ chân của Hook hỏi trực diện vs Hook swat chất kem..."
            />
          </TactileFormField>
        </div>
      </TactileModal>
    </AppShell>
  );
}
