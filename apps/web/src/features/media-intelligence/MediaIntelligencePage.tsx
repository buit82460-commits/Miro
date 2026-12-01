"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  AudioLines,
  Bot,
  CheckCircle2,
  Clapperboard,
  Clock,
  Cpu,
  Eye,
  FileText,
  Film,
  FolderKanban,
  GitBranch,
  GitCompare,
  Layers,
  Library,
  Loader2,
  Lock,
  Music,
  Play,
  ScanText,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Volume2,
  Wrench,
} from 'lucide-react';
import { AppShell } from '@/components/miro-layout/AppShell';
import {
  useMiroScenario,
  type MediaShotItem,
} from '@/lib/scenario/kans377-scenario';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
  TactileModal,
  TactilePageHeader,
  TactileSemanticBadge,
  TactileToastCard,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';
import { MiroModuleIllustration } from '@/features/design-system/assets/MiroIllustrations';
import { useMediaIntelAnalysis, useStudioMediaProbe } from '@/hooks/data/useMiro';

type AnalysisLevelId = 'level_1' | 'level_2' | 'level_3_4' | 'level_5_vlm';

interface AnalysisLevelSpec {
  id: AnalysisLevelId;
  code: string;
  title: string;
  description: string;
  statusLabel: string;
  tone: SemanticBadgeTone;
  requiresApprovalGate?: boolean;
}

const ANALYSIS_LEVELS: AnalysisLevelSpec[] = [
  {
    id: 'level_1',
    code: 'Level 1',
    title: 'Level 1: Probe & Audio Stream',
    description: 'Đo thời lượng, tỷ lệ giọng nữ (femaleVoiceRatio), nhịp BPM và dò luồng âm thanh cơ bản.',
    statusLabel: 'Sẵn sàng (Local CPU)',
    tone: 'info',
  },
  {
    id: 'level_2',
    code: 'Level 2',
    title: 'Level 2: Full Visual Shots + Keyframes + OCR + Stems',
    description: 'Cắt cảnh tự động (19 shots), trích xuất Keyframe, đọc chữ OCR trên bao bì KANS 377 và tách Stems (Demucs).',
    statusLabel: 'Đã xác minh (Verified)',
    tone: 'success',
  },
  {
    id: 'level_3_4',
    code: 'Level 3-4',
    title: 'Level 3-4: Partial / Local STT Transcript',
    description: 'Gỡ băng lời thoại theo timecode bằng Sherpa ONNX STT cục bộ. Ghi nhận PARTIAL nếu thiếu gói STT.',
    statusLabel: 'Partial (Sherpa STT Check)',
    tone: 'warning',
  },
  {
    id: 'level_5_vlm',
    code: 'Level 5',
    title: 'Level 5: Paid VLM — Cần Approval Gate (require_generation_approval)',
    description: 'Phân tích ngữ nghĩa khung hình sâu bằng VLM trả phí. CẤM auto-run theo luật cứng REA-MEDIA.',
    statusLabel: 'Khóa Cổng Duyệt (Conditional)',
    tone: 'approval',
    requiresApprovalGate: true,
  },
];

const SIX_ENTRY_POINTS = [
  { id: 'ep-ai', label: '1. AI Workspace', route: '/workspace', icon: <Bot className="size-3.5" /> },
  { id: 'ep-res', label: '2. Research', route: '/research/res-kans-kol', icon: <Search className="size-3.5" /> },
  { id: 'ep-lib', label: '3. Resource Library', route: '/library', icon: <Library className="size-3.5" /> },
  { id: 'ep-stu', label: '4. Creative Studio', route: '/studio/projects/stu-kans-review-01', icon: <Clapperboard className="size-3.5" /> },
  { id: 'ep-wf', label: '5. Workflows (DAG)', route: '/workflows', icon: <GitBranch className="size-3.5" /> },
  { id: 'ep-man', label: '6. Manual Tools', route: '/media-intelligence', icon: <Wrench className="size-3.5" /> },
];

export interface MediaIntelligencePageProps {
  initialAnalysisId?: string;
}

export function MediaIntelligencePage({ initialAnalysisId }: MediaIntelligencePageProps) {
  const navigate = useNavigate();
  const {
    activeProject,
    assets,
    selectedAsset,
    selectedAssetId,
    setSelectedAssetId,
    mediaAnalyses,
    selectedAnalysis,
    selectedAnalysisId,
    setSelectedAnalysisId,
    setResourcePickerOpen,
    setEvidenceInspectorOpen,
    fourDimPreset,
  } = useMiroScenario();

  const [selectedLevel, setSelectedLevel] = useState<AnalysisLevelId>('level_2');
  const [selectedShotId, setSelectedShotId] = useState<string>('sh-01');
  const [transcriptQuery, setTranscriptQuery] = useState<string>('');
  const [vlmApprovalModalOpen, setVlmApprovalModalOpen] = useState<boolean>(false);
  // UX-D progressive disclosure: preview + timeline + phan tich la chinh; metadata ky thuat an/mo khi can
  const [showMediaTech, setShowMediaTech] = useState<boolean>(false);
  const [toastNotice, setToastNotice] = useState<{
    variant: 'success' | 'info' | 'warning';
    title: string;
    message: string;
  } | null>(null);

  // FE-INT-D: phân tích video THẬT qua BE (POST /research/video + include_frames).
  // MediaIntelProvider dùng miro/media_intel: tải → phân tích → xóa sạch temp,
  // chỉ giữ text/provenance. evidence metadata_only = chưa có frames thật;
  // frames_analyzed = có shots/frames thật. Timeline/shots scenario bên dưới
  // giữ nguyên + nhãn rõ, KHÔNG fake shot/transcript ở real mode.
  // Level 5 VLM vẫn cần approval gate (modal có sẵn), cấm auto-run.
  const mediaAnalysis = useMediaIntelAnalysis();
  const studioMediaProbe = useStudioMediaProbe(selectedAsset?.linkedStudioProjectId ?? '');
  const [beVideoUrl, setBeVideoUrl] = useState('');
  const [beAnalysis, setBeAnalysis] = useState<{
    evidence: string;
    summary: string;
    shotCount: number;
    fileSha256: string;
    verdict: string;
    fetchedAt: string;
  } | null>(null);
  const [beAnalysisError, setBeAnalysisError] = useState<string | null>(null);

  const runBeAnalysis = (url: string) => {
    if (!url.trim()) {
      setBeAnalysisError('Nhập URL video để phân tích thật qua BE.');
      return;
    }
    setBeAnalysisError(null);
    mediaAnalysis.mutate(
      { url: url.trim(), includeFrames: true },
      {
        onSuccess: (res) => {
          const detail = (res.items?.[0] ?? {}) as Record<string, unknown>;
          const analysis = (detail.analysis ?? {}) as Record<string, unknown>;
          setBeAnalysis({
            evidence: res.evidence,
            summary: res.summary,
            shotCount: typeof analysis.shot_count === 'number' ? analysis.shot_count : 0,
            fileSha256: typeof analysis.file_sha256 === 'string' ? analysis.file_sha256 : '',
            verdict: typeof (analysis.breakdown_summary as Record<string, unknown> | undefined)?.verdict === 'string'
              ? String((analysis.breakdown_summary as Record<string, unknown>).verdict)
              : '',
            fetchedAt: res.fetched_at,
          });
          setToastNotice({
            variant: res.evidence === 'frames_analyzed' ? 'success' : 'warning',
            title: res.evidence === 'frames_analyzed'
              ? 'BE đã phân tích frames thật (xem panel Kết quả BE).'
              : 'BE chỉ trả metadata (chưa phân tích frames) — timeline scenario giữ nguyên.',
            message: res.summary,
          });
        },
        onError: (e) => setBeAnalysisError((e as Error)?.message ?? 'BE không reachable — giữ dữ liệu scenario.'),
      },
    );
  };

  // Sync URL param analysisId into scenario context
  useEffect(() => {
    if (initialAnalysisId) {
      const target = mediaAnalyses.find((m) => m.id === initialAnalysisId);
      if (target) {
        if (selectedAnalysisId !== target.id) {
          setSelectedAnalysisId(target.id);
        }
        if (selectedAssetId !== target.assetId) {
          setSelectedAssetId(target.assetId);
        }
        setSelectedLevel(target.status === 'partial' ? 'level_1' : 'level_2');
      }
    }
  }, [
    initialAnalysisId,
    mediaAnalyses,
    selectedAnalysisId,
    selectedAssetId,
    setSelectedAnalysisId,
    setSelectedAssetId,
  ]);

  // Keep selectedShotId valid when switching analyses
  useEffect(() => {
    if (selectedAnalysis.shots.length > 0) {
      const exists = selectedAnalysis.shots.some((s) => s.id === selectedShotId);
      if (!exists) {
        setSelectedShotId(selectedAnalysis.shots[0].id);
      }
    }
  }, [selectedAnalysis, selectedShotId]);

  const isPartialAudioOnly =
    selectedAnalysis.id === 'ana-kans-02' || selectedAnalysis.status === 'partial';

  const activeShot: MediaShotItem | undefined = useMemo(
    () =>
      selectedAnalysis.shots.find((s) => s.id === selectedShotId) ??
      selectedAnalysis.shots[0],
    [selectedAnalysis.shots, selectedShotId]
  );

  const filteredTranscriptShots = useMemo(() => {
    if (!transcriptQuery.trim()) return selectedAnalysis.shots;
    const q = transcriptQuery.toLowerCase();
    return selectedAnalysis.shots.filter(
      (s) =>
        s.transcriptSnippet.toLowerCase().includes(q) ||
        s.ocrText.toLowerCase().includes(q) ||
        s.shotType.toLowerCase().includes(q)
    );
  }, [selectedAnalysis.shots, transcriptQuery]);

  const handleSelectAnalysis = (analysisId: string) => {
    const found = mediaAnalyses.find((a) => a.id === analysisId);
    if (!found) return;
    setSelectedAnalysisId(found.id);
    setSelectedAssetId(found.assetId);
    setSelectedLevel(found.status === 'partial' ? 'level_1' : 'level_2');
    navigate(`/media-intelligence/analyses/${found.id}`);
  };

  const handleHandoffToStudio = (destination: '/studio/projects/stu-kans-review-01' | '/editor') => {
    setSelectedAnalysisId(selectedAnalysis.id);
    setSelectedAssetId(selectedAnalysis.assetId);
    navigate(destination);
  };

  // Batch 00.1 — Data Honesty: BE/scenario trống → empty state trung thực, early return.
  if (!selectedAnalysis?.id) {
    return (
      <AppShell>
        <div className="p-8 max-w-[720px] mx-auto text-center space-y-3">
          <h2 className="text-[18px] font-extrabold text-[#1D1C27]">Chưa có phân tích media</h2>
          <p className="text-[13px] text-[#4E4A40]">Chưa có media analysis nào. Bật Demo Mode (?demo=1) để xem dữ liệu mẫu KANS 377, hoặc phân tích video thật qua panel BE khi có asset.</p>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="p-4 sm:p-6 max-w-[1440px] mx-auto space-y-5">
        {/* 1. Four-Dimensional State Bar */}
        <FourDimStateBar
          screenTitle="Screen Group L · Media Intelligence"
          maturity="Verified"
          track="Track A"
          customDomainLabel={`${selectedAnalysis.id} · ${selectedAnalysis.verificationLevel}`}
          customEvidenceLabel={`Adapter: ${selectedAnalysis.adapterUsed} (No Direct Bypass)`}
        />

        {/* 2. Project Context & 11-Step Journey Stepper */}
        <ProjectContextBar showJourneyStepper />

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
          topic="media-studio"
          moduleColor="pink"
          title="Trung tâm Phân tích Đa tầng Media Intelligence."
          subtitle={`LUẬT CỨNG REA-MEDIA: Mọi tác vụ cắt cảnh, OCR, Stems, ASR bắt buộc đi qua adapter duy nhất miro/media_intel · Cấm gọi cv2/sherpa_onnx trực tiếp · Kết quả phân tích không thay thế verify_actor để Post.`}
          pills={mediaAnalyses.map((ana) => ({
            id: ana.id,
            label:
              ana.id === 'ana-kans-01'
                ? 'ana-kans-01: Full Level 2 (19 Shots · @kans.official.vn)'
                : 'ana-kans-02: Partial Level 1 (Audio-only · @skincare.lab.vn)',
            icon:
              ana.status === 'verified' ? (
                <CheckCircle2 className="size-3.5 text-[#185C37]" />
              ) : (
                <AlertTriangle className="size-3.5 text-[#7A4B0A]" />
              ),
            active: selectedAnalysis.id === ana.id,
            onClick: () => handleSelectAnalysis(ana.id),
          }))}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <TactileButton
                variant={showMediaTech ? 'primary-ink' : 'tactile-pill'}
                size="sm"
                icon={<Cpu className="size-4" />}
                onClick={() => setShowMediaTech((v) => !v)}
              >
                {showMediaTech ? 'An metadata ky thuat' : 'Metadata ky thuat'}
              </TactileButton>
              <TactileButton
                variant="tactile-pill"
                size="sm"
                icon={<Eye className="size-4" />}
                onClick={() => setEvidenceInspectorOpen(true, selectedAnalysis.id)}
              >
                Soi Biên bản REA-MEDIA
              </TactileButton>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                icon={<Clapperboard className="size-4" />}
                onClick={() => handleHandoffToStudio('/studio/projects/stu-kans-review-01')}
              >
                Chuyển sang Creative Studio
              </TactileButton>
            </div>
          }
        />

        {/* 4. SINGLE CAPABILITY BANNER + ZONE 1 INPUT SELECTOR (metadata ky thuat, an/mo khi can) */}
        <div className={showMediaTech ? "space-y-4" : "hidden"}>
        {/* 4. SINGLE CAPABILITY — 6 ACCESS POINTS BANNER (REA-MEDIA CONTRACT) */}
        <div className="ds-tactile-card p-4 bg-[#FEFDFA] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 rounded-lg bg-[#1D1C27] text-[#FEFDFA] font-mono text-[12px] font-extrabold">
                Adapter Duy Nhất: miro/media_intel
              </span>
              <TactileSemanticBadge tone="success">
                1 Năng lực — 6 Điểm Truy Cập (One Capability · Six Entry Points)
              </TactileSemanticBadge>
              <TactileMetaChip
                label="Guard"
                value="deny_direct_media · test_no_direct_media.py PASS"
                highlight
              />
            </div>
            <span className="text-[12px] font-bold text-[#571A30]">
              Kết quả <code className="font-mono">media-analysis</code> chỉ để hiểu nội dung, KHÔNG phải Evidence ghi (<code className="font-mono">rea-eye</code>).
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {SIX_ENTRY_POINTS.map((ep) => (
              <button
                key={ep.id}
                type="button"
                onClick={() => navigate(ep.route)}
                className={`px-3 py-2 rounded-xl border text-left text-[12px] font-bold flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
                  ep.id === 'ep-man'
                    ? 'bg-[#F1D1DB] border-[#B8436B] text-[#571A30] shadow-[0_2px_0_#BF6B88]'
                    : 'bg-[#FAF5EC] border-[#CFC4B0] text-[#1D1C27] hover:bg-[#EFE6D1]'
                }`}
              >
                <span className="flex items-center gap-1.5 truncate">
                  {ep.icon}
                  <span className="truncate">{ep.label}</span>
                </span>
                <ArrowRight className="size-3 shrink-0 opacity-65" />
              </button>
            ))}
          </div>
        </div>

        {/* ====================================================================
            ZONE 1: INPUT & ANALYSIS MODE SELECTOR
            ==================================================================== */}
        <div className="ds-tactile-card p-5 space-y-4 bg-[#FEFDFA]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F1D1DB] border border-[#D686A1] text-[#571A30] text-[12px] font-extrabold">
                <Cpu className="size-3.5" />
                <span>KHU VỰC 01 · INPUT & ANALYSIS MODE SELECTOR</span>
              </span>
              <TactileMetaChip
                label="Asset đang gắn"
                value={`${selectedAsset.id} (${selectedAsset.filename})`}
                highlight
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <TactileButton
                variant="tactile-pill"
                size="xs"
                icon={<FolderKanban className="size-3.5" />}
                onClick={() => setResourcePickerOpen(true)}
              >
                Chọn Asset khác từ Library ({assets.length})
              </TactileButton>
              {mediaAnalyses.map((ana) => (
                <TactileButton
                  key={ana.id}
                  variant={selectedAnalysis.id === ana.id ? 'primary-ink' : 'tactile-pill'}
                  size="xs"
                  onClick={() => handleSelectAnalysis(ana.id)}
                >
                  {ana.id === 'ana-kans-01' ? 'Xem ana-kans-01 (Full)' : 'Xem ana-kans-02 (Partial)'}
                </TactileButton>
              ))}
            </div>
          </div>

          {/* 4 Analysis Levels Selector Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {ANALYSIS_LEVELS.map((lvl) => {
              const isSelected = selectedLevel === lvl.id;
              return (
                <div
                  key={lvl.id}
                  onClick={() => {
                    if (lvl.requiresApprovalGate) {
                      setVlmApprovalModalOpen(true);
                    } else {
                      setSelectedLevel(lvl.id);
                    }
                  }}
                  className={`rounded-[16px] p-3.5 border-[1.5px] transition-all cursor-pointer flex flex-col justify-between gap-2.5 ${
                    isSelected
                      ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_3px_0_#6E582C]'
                      : 'bg-[#FAF5EC] border-[#CFC4B0] hover:bg-[#F3EDE0]'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="font-mono text-[11.5px] font-extrabold uppercase text-[#6E582C]">
                        {lvl.code}
                      </span>
                      <TactileSemanticBadge tone={lvl.tone}>
                        {lvl.statusLabel}
                      </TactileSemanticBadge>
                    </div>
                    <h3 className="text-[14px] font-extrabold text-[#1D1C27] leading-snug">
                      {lvl.title}
                    </h3>
                    <p className="text-[12px] text-[#4E4A40] leading-snug">
                      {lvl.description}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-[#DED6C6] flex items-center justify-between text-[11.5px] font-bold">
                    {lvl.requiresApprovalGate ? (
                      <span className="text-[#6B4D12] flex items-center gap-1">
                        <Lock className="size-3.5" />
                        <span>Yêu cầu Approval Gate</span>
                      </span>
                    ) : (
                      <span className="text-[#185C37]">Chạy qua miro/media_intel</span>
                    )}
                    <span className="underline text-[#1D1C27]">
                      {lvl.requiresApprovalGate ? 'Xin quyền →' : isSelected ? 'Đang chọn ✓' : 'Chọn'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        </div>

        {/* ====================================================================
            ZONE 2 (CHINH): ANALYSIS OVERVIEW & 3-COLUMN EPISTEMIC SEPARATION
            ==================================================================== */}
        <div className="ds-section-tray p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#1D1C27] text-[#FEFDFA] text-[12px] font-extrabold">
                  <Layers className="size-3.5" />
                  <span>KHU VỰC 02 · ANALYSIS OVERVIEW & EPISTEMIC SEPARATION (3 CỘT BẮT BUỘC)</span>
                </span>
                <TactileSemanticBadge
                  tone={selectedAnalysis.status === 'verified' ? 'success' : 'warning'}
                >
                  {selectedAnalysis.verificationLevel}
                </TactileSemanticBadge>
              </div>
              <p className="text-[13px] text-[#4E4A40]">
                Đang hiển thị biên bản: <strong className="text-[#1D1C27]">{selectedAnalysis.title}</strong> · Thời lượng:{' '}
                <strong className="font-mono">{selectedAnalysis.durationSec}s</strong> · Số cảnh:{' '}
                <strong className="font-mono">{selectedAnalysis.shotCount} shots</strong>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <TactileMetaChip label="Female Speech" value={selectedAnalysis.femaleVoiceRatio} highlight />
              <TactileMetaChip label="BPM Estimate" value={`${selectedAnalysis.bpmEstimate} BPM`} />
              <TactileMetaChip label="Adapter" value={selectedAnalysis.adapterUsed} />
            </div>
          </div>

          {/* Honest Partial Banner when viewing ana-kans-02 */}
          {/* FE-INT-D: Phân tích BE thật — chạy qua miro/media_intel, không fake shots */}
          <div className="rounded-[16px] bg-[#FEFDFA] border border-[#CFC4B0] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-extrabold text-[#1D1C27]">
                Phân tích video thật qua BE (miro/media_intel)
              </span>
              <TactileSemanticBadge tone={beAnalysis?.evidence === 'frames_analyzed' ? 'success' : 'warning'}>
                {beAnalysis ? `evidence: ${beAnalysis.evidence}` : studioMediaProbe.isSuccess ? 'studio media BE: có' : 'scenario + BE probe'}
              </TactileSemanticBadge>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1">
                <TactileInput
                  value={beVideoUrl}
                  onChange={(e) => setBeVideoUrl(e.target.value)}
                  clearable
                  onClear={() => setBeVideoUrl('')}
                  icon={<Search className="size-4" />}
                  placeholder="Dán URL video (TikTok/mp4) để BE tải → phân tích frames thật…"
                />
              </div>
              <TactileButton
                variant="warm-bronze"
                size="md"
                loading={mediaAnalysis.isPending}
                icon={<Cpu className="size-4" />}
                onClick={() => runBeAnalysis(beVideoUrl)}
              >
                Phân tích thật (BE)
              </TactileButton>
            </div>
            {beAnalysisError && (
              <p className="text-[12px] font-bold text-[#7A4B0A]">{beAnalysisError} — timeline scenario bên dưới giữ nguyên.</p>
            )}
            {beAnalysis && (
              <div className="rounded-[12px] bg-[#FAF5EC] border border-[#DED6C6] p-2.5 space-y-1 text-[12px] text-[#1D1C27]">
                <p className="font-bold">{beAnalysis.summary}</p>
                <p className="font-mono text-[11px] text-[#4E4A40] break-all">
                  shots thật: {beAnalysis.shotCount} · sha256: {beAnalysis.fileSha256 || '(n/a)'}
                  {beAnalysis.verdict ? ` · verdict: ${beAnalysis.verdict}` : ''} · {beAnalysis.fetchedAt}
                </p>
                <p className="text-[11.5px] text-[#4E4A40]">
                  Timeline/shots scenario bên dưới là mẫu local — không thay bằng kết quả BE khi chưa đối chiếu sha256.
                </p>
              </div>
            )}
          </div>
          {isPartialAudioOnly && (
            <div className="rounded-[16px] bg-[#FCF0D8] border-2 border-[#C86728] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="size-6 text-[#C86728] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[14.5px] font-extrabold text-[#5A2B0E]">
                      CẢNH BÁO TRUNG THỰC: Level 1 Partial (Audio-only) — Tuyệt đối không giả làm Visual Analysis!
                    </span>
                    <TactileSemanticBadge tone="warning">PARTIAL · NO VISUAL SHOTS</TactileSemanticBadge>
                  </div>
                  <p className="text-[13px] text-[#5A3606]">
                    Biên bản <code className="font-mono font-bold">ana-kans-02</code> chỉ thu được luồng âm thanh 74 giây (54.2% giọng nữ, 110 BPM). Chưa trích xuất được khung hình Visual và chưa gỡ băng STT chi tiết do thiếu gói <code className="font-mono">Sherpa ONNX STT</code> trên máy trạm.
                  </p>
                </div>
              </div>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                onClick={() => handleSelectAnalysis('ana-kans-01')}
              >
                Chuyển về ana-kans-01 (Level 2 Full)
              </TactileButton>
            </div>
          )}

          {/* 3 Mandatory Epistemic Columns: Observed Facts vs Derived Insights vs Residual Unknowns */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Column 1: Observed Facts */}
            <div className="rounded-[18px] bg-[#EEF7F1] border-[1.5px] border-[#8EC9A3] p-4 space-y-2.5 shadow-[0_3px_0_#7AB893]">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-extrabold text-[#185C37] flex items-center gap-1.5">
                  <CheckCircle2 className="size-4" />
                  <span>1. OBSERVED FACTS (Quan sát trực tiếp)</span>
                </span>
                <TactileSemanticBadge tone="success">Frame / Audio</TactileSemanticBadge>
              </div>
              <ul className="space-y-2 text-[13px] text-[#164228]">
                {selectedAnalysis.observedFacts.map((fact, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl bg-[#FEFDFA]/90 border border-[#8EC9A3] p-2.5 font-medium leading-snug"
                  >
                    <strong className="font-mono text-[#185C37] mr-1">#{idx + 1}</strong>
                    {fact}
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 2: Derived Insights */}
            <div className="rounded-[18px] bg-[#EDF4FA] border-[1.5px] border-[#90B8DF] p-4 space-y-2.5 shadow-[0_3px_0_#82B1D8]">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-extrabold text-[#1E4E79] flex items-center gap-1.5">
                  <Activity className="size-4" />
                  <span>2. DERIVED INSIGHTS (Suy dẫn có căn cứ)</span>
                </span>
                <TactileSemanticBadge tone="info">Pacing / BPM</TactileSemanticBadge>
              </div>
              <ul className="space-y-2 text-[13px] text-[#1B3F60]">
                {selectedAnalysis.derivedInsights.map((ins, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl bg-[#FEFDFA]/90 border border-[#90B8DF] p-2.5 font-medium leading-snug"
                  >
                    <strong className="font-mono text-[#1E4E79] mr-1">#{idx + 1}</strong>
                    {ins}
                  </li>
                ))}
              </ul>
            </div>

            {/* Column 3: Residual Unknowns */}
            <div className="rounded-[18px] bg-[#FCF0D8] border-[1.5px] border-[#E2B86B] p-4 space-y-2.5 shadow-[0_3px_0_#C2AA78]">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-extrabold text-[#7A4B0A] flex items-center gap-1.5">
                  <Lock className="size-4" />
                  <span>3. RESIDUAL UNKNOWNS (Chưa xác định)</span>
                </span>
                <TactileSemanticBadge tone="warning">Cấm suy đoán</TactileSemanticBadge>
              </div>
              <ul className="space-y-2 text-[13px] text-[#5A3606]">
                {selectedAnalysis.residualUnknowns.map((unk, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl bg-[#FEFDFA]/90 border border-[#E2B86B] p-2.5 font-medium leading-snug"
                  >
                    <strong className="font-mono text-[#7A4B0A] mr-1">!</strong>
                    {unk}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* ====================================================================
            ZONE 3: VISUAL ANALYSIS & INTERACTIVE SHOT TIMELINE
            ==================================================================== */}
        <div className="ds-tactile-card p-5 space-y-4 bg-[#FEFDFA]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F1D1DB] border border-[#D686A1] text-[#571A30] text-[12px] font-extrabold">
                <Film className="size-3.5" />
                <span>KHU VỰC 03 · VISUAL ANALYSIS & INTERACTIVE SHOT TIMELINE</span>
              </span>
              <TactileMetaChip
                label="Tổng số Shots"
                value={isPartialAudioOnly ? '0 Visual Shots (Audio-only)' : `${selectedAnalysis.shotCount} Shots (6 cụm đại diện)`}
                highlight={!isPartialAudioOnly}
              />
            </div>
            <span className="text-[12px] text-[#4E4A40]">
              Bấm vào từng Shot trên thanh Timeline để kiểm tra Keyframe, OCR Text và Epistemic Tag
            </span>
          </div>

          {isPartialAudioOnly ? (
            <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-dashed border-[#C86728] p-6 text-center space-y-2">
              <p className="text-[15px] font-extrabold text-[#5A2B0E]">
                Không hiển thị Visual Shot Timeline cho biên bản Level 1 Audio-only (ana-kans-02).
              </p>
              <p className="text-[12.5px] text-[#4E4A40] max-w-xl mx-auto">
                Theo kỷ luật chống làm đẹp giả tạo (No Beauty-Masking), khi phân tích chỉ chạy ở chế độ Audio Probe, hệ thống giữ trống vùng Keyframe hình ảnh thay vì chèn ảnh giả lập.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Interactive Horizontal Shot Timeline Strip */}
              <div className="rounded-[16px] bg-[#1D1C27] p-3.5 border-2 border-[#6E582C] space-y-2.5">
                <div className="flex items-center justify-between text-[11.5px] font-mono text-[#E8DBBE]">
                  <span>TIMECODE BAR · 00:00 — 01:46 (106.0s · 19 Shots)</span>
                  <span>NHỊP TRUNG BÌNH: 2.7s / SHOT (15s ĐẦU: 2.1s / SHOT)</span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                  {selectedAnalysis.shots.map((shot) => {
                    const isSelected = activeShot?.id === shot.id;
                    return (
                      <button
                        key={shot.id}
                        type="button"
                        onClick={() => setSelectedShotId(shot.id)}
                        className={`rounded-xl p-2.5 text-left transition-all cursor-pointer border-[1.5px] ${
                          isSelected
                            ? 'bg-[#F1D1DB] text-[#1D1C27] border-[#FEFDFA] shadow-[0_3px_0_#BF6B88] -translate-y-0.5'
                            : 'bg-[#2C2A3A] text-[#FEFDFA] border-[#4E4A40] hover:bg-[#3A374C]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono font-extrabold">
                          <span>Shot #{shot.shotIndex}</span>
                          <span>
                            {shot.startTime}–{shot.endTime}
                          </span>
                        </div>
                        <p className="mt-1 text-[12px] font-extrabold truncate">
                          {shot.shotType}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between text-[10.5px]">
                          <span className="font-mono px-1.5 py-0.5 rounded bg-black/20">
                            {shot.durationSec}s
                          </span>
                          <span className="font-mono uppercase">{shot.epistemicTag}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Selected Shot Inspector Card */}
              {activeShot && (
                <div className="rounded-[18px] bg-[#FAF5EC] border-[1.5px] border-[#8B713E] p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
                  {/* Left: Keyframe Visual Representation */}
                  <div className="lg:col-span-4 rounded-[14px] bg-[#1D1C27] text-[#FEFDFA] p-4 flex flex-col justify-between border border-[#6E582C] min-h-[190px]">
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#E8DBBE]">
                      <span>KEYFRAME · SHOT #{activeShot.shotIndex}</span>
                      <span>
                        {activeShot.startTime} → {activeShot.endTime} ({activeShot.durationSec}s)
                      </span>
                    </div>

                    <div className="my-3 rounded-xl bg-[#2C2A3A] border border-[#6E582C] p-3 text-center space-y-1.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#B8436B] text-[#FEFDFA] text-[11px] font-extrabold">
                        <ScanText className="size-3" />
                        <span>OCR DETECTED ON FRAME</span>
                      </span>
                      <p className="font-mono text-[13.5px] font-extrabold text-[#F6D365]">
                        “{activeShot.ocrText}”
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="text-[#E8DBBE]">Audio Energy: {activeShot.audioEnergy}</span>
                      <TactileSemanticBadge
                        tone={
                          activeShot.epistemicTag === 'observed'
                            ? 'success'
                            : activeShot.epistemicTag === 'derived'
                            ? 'info'
                            : 'warning'
                        }
                      >
                        Tag: {activeShot.epistemicTag}
                      </TactileSemanticBadge>
                    </div>
                  </div>

                  {/* Right: Shot Attributes & Studio Mapping */}
                  <div className="lg:col-span-8 space-y-3 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                          Shot #{activeShot.shotIndex}: {activeShot.shotType}.
                        </h3>
                        <TactileMetaChip
                          label="Timecode"
                          value={`${activeShot.startTime} - ${activeShot.endTime} (${activeShot.durationSec}.0s)`}
                          highlight
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-3 space-y-1">
                          <span className="text-[11px] font-extrabold uppercase text-[#6E582C]">
                            Mô tả Khung hình (Visual Description):
                          </span>
                          <p className="text-[13px] font-medium text-[#1D1C27]">
                            {activeShot.visualDescription}
                          </p>
                        </div>

                        <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-3 space-y-1">
                          <span className="text-[11px] font-extrabold uppercase text-[#571A30]">
                            Văn bản OCR trên hình (OCR Text):
                          </span>
                          <p className="font-mono text-[13px] font-extrabold text-[#1D1C27]">
                            {activeShot.ocrText}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-3 space-y-1">
                        <span className="text-[11px] font-extrabold uppercase text-[#1E4E79]">
                          Lời thoại tương ứng (Timestamped Speech Snippet):
                        </span>
                        <p className="text-[13.5px] font-bold text-[#1D1C27]">
                          “{activeShot.transcriptSnippet}”
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#DED6C6]">
                      <span className="text-[12px] text-[#4E4A40]">
                        Ánh xạ trực tiếp vào <strong className="text-[#1D1C27]">Stage 05 Shot Mapping</strong> của dự án <code className="font-mono">stu-kans-review-01</code>
                      </span>
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        icon={<Clapperboard className="size-3.5" />}
                        onClick={() => handleHandoffToStudio('/studio/projects/stu-kans-review-01')}
                      >
                        Đưa Shot #{activeShot.shotIndex} vào Storyboard →
                      </TactileButton>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ====================================================================
            ZONE 4 & ZONE 5: AUDIO ANALYSIS & STEMS + TIMESTAMPED TRANSCRIPT
            ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* ZONE 4: Audio Analysis & Stems */}
          <div className="lg:col-span-5 ds-tactile-card p-5 space-y-4 bg-[#FEFDFA]">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#CCDFED] border border-[#82B1D8] text-[#1B3F60] text-[12px] font-extrabold">
                <AudioLines className="size-3.5" />
                <span>KHU VỰC 04 · AUDIO ANALYSIS & STEMS</span>
              </span>
              <TactileMetaChip label="Demucs" value="2 Stems Verified" highlight />
            </div>

            {/* Key Audio Metrics */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3">
                <span className="text-[11px] font-bold text-[#7C7465] block">
                  Tỷ lệ giọng nữ (femaleVoiceRatio)
                </span>
                <span className="text-[24px] font-extrabold text-[#1D1C27] font-mono">
                  {selectedAnalysis.femaleVoiceRatio}
                </span>
              </div>
              <div className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3">
                <span className="text-[11px] font-bold text-[#7C7465] block">
                  Nhịp nhạc nền (bpmEstimate)
                </span>
                <span className="text-[24px] font-extrabold text-[#1D1C27] font-mono">
                  {selectedAnalysis.bpmEstimate} BPM
                </span>
              </div>
            </div>

            {/* Separated Audio Stems */}
            <div className="space-y-2">
              <span className="text-[12px] font-extrabold text-[#1D1C27] block">
                Trạng thái tách luồng Stems (Vocal Track & BGM Track):
              </span>
              {selectedAnalysis.audioStems.map((stem) => (
                <div
                  key={stem.id}
                  className="rounded-[14px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 flex items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Volume2 className="size-4 text-[#6E582C]" />
                      <span className="text-[13.5px] font-extrabold text-[#1D1C27]">
                        {stem.name}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#4E4A40]">{stem.notes}</p>
                  </div>
                  <TactileSemanticBadge
                    tone={stem.status.includes('Partial') ? 'warning' : 'success'}
                  >
                    {stem.status}
                  </TactileSemanticBadge>
                </div>
              ))}
            </div>

            {/* Audio Energy Distribution Bar */}
            <div className="rounded-[14px] bg-[#FAF5EC] border border-[#DED6C6] p-3 space-y-2">
              <span className="text-[12px] font-extrabold text-[#1D1C27] block">
                Biểu đồ Năng lượng Âm thanh (Audio Energy Curve):
              </span>
              <div className="grid grid-cols-3 gap-2 text-center text-[11.5px] font-bold">
                <div className="rounded-lg bg-[#FCE6E6] border border-[#E09494] py-2 text-[#8A1C1C]">
                  High Energy (Hook 0–6s)
                </div>
                <div className="rounded-lg bg-[#EDF4FA] border border-[#90B8DF] py-2 text-[#1E4E79]">
                  Medium (Giải thích 377)
                </div>
                <div className="rounded-lg bg-[#EEF7F1] border border-[#8EC9A3] py-2 text-[#185C37]">
                  Calm (Routine & CTA)
                </div>
              </div>
            </div>
          </div>

          {/* ZONE 5: Timestamped Transcript & Honest Sherpa STT Warning */}
          <div className="lg:col-span-7 ds-tactile-card p-5 space-y-4 bg-[#FEFDFA]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#DDD2ED] border border-[#9E85D1] text-[#2E1D52] text-[12px] font-extrabold">
                <FileText className="size-3.5" />
                <span>KHU VỰC 05 · TIMESTAMPED TRANSCRIPT (GỠ BĂNG THEO TIMECODE)</span>
              </span>
              <TactileSemanticBadge tone={isPartialAudioOnly ? 'warning' : 'success'}>
                {isPartialAudioOnly
                  ? 'Sherpa ONNX STT Missing (Chưa gỡ băng)'
                  : 'Timecode Aligned (6/6 cụm thoại)'}
              </TactileSemanticBadge>
            </div>

            {/* Search keyword inside transcript */}
            <TactileInput
              value={transcriptQuery}
              onChange={(e) => setTranscriptQuery(e.target.value)}
              clearable
              onClear={() => setTranscriptQuery('')}
              icon={<Search className="size-4" />}
              placeholder="Tìm từ khóa trong lời thoại hoặc chữ OCR (VD: 377, Niacinamide, thấm nhanh, chống nắng)..."
            />

            {isPartialAudioOnly ? (
              <div className="rounded-[14px] bg-[#FCF0D8] border border-[#E2B86B] p-4 space-y-2 text-[13px] text-[#5A3606]">
                <div className="flex items-center gap-2 font-extrabold text-[#7A4B0A]">
                  <AlertTriangle className="size-4" />
                  <span>Cảnh báo trung thực: Model Sherpa ONNX STT chưa chạy trên mẫu ana-kans-02.</span>
                </div>
                <p>
                  Hệ thống chỉ ghi nhận hoạt động giọng nói (VAD: tiếng nói từ giây 02 đến giây 68) và không tự bịa văn bản lời thoại. Hãy cài đặt <code className="font-mono">sherpa-onnx-zipformer-vi</code> hoặc chọn <code className="font-mono">ana-kans-01</code>.
                </p>
              </div>
            ) : (
              <div className="space-y-2 max-h-[290px] overflow-y-auto pr-1">
                {filteredTranscriptShots.map((shot) => (
                  <div
                    key={shot.id}
                    onClick={() => setSelectedShotId(shot.id)}
                    className={`rounded-[12px] p-3 border transition-all cursor-pointer flex items-start justify-between gap-3 ${
                      activeShot?.id === shot.id
                        ? 'bg-[#EFE5D0] border-[#6E582C]'
                        : 'bg-[#FAF5EC] border-[#DED6C6] hover:bg-[#F3EDE0]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11.5px] font-extrabold px-2 py-0.5 rounded bg-[#1D1C27] text-[#FEFDFA]">
                          {shot.startTime} – {shot.endTime}
                        </span>
                        <span className="text-[12px] font-extrabold text-[#6E582C]">
                          Shot #{shot.shotIndex} ({shot.shotType})
                        </span>
                        <span className="font-mono text-[11px] text-[#571A30] bg-[#F1D1DB] px-2 py-0.5 rounded">
                          OCR: {shot.ocrText}
                        </span>
                      </div>
                      <p className="text-[13px] font-bold text-[#1D1C27]">
                        “{shot.transcriptSnippet}”
                      </p>
                    </div>
                    <TactileMetaChip value={shot.audioEnergy} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ====================================================================
            ZONE 6: SIDE-BY-SIDE MEDIA COMPARISON (KOL Reference vs Project Cut)
            ==================================================================== */}
        <div className="ds-tactile-card p-5 space-y-4 bg-[#FEFDFA]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#E8DBBE] border border-[#C2AA78] text-[#473614] text-[12px] font-extrabold">
                <GitCompare className="size-3.5" />
                <span>KHU VỰC 06 · SIDE-BY-SIDE MEDIA COMPARISON (ĐỐI CHIẾU NHỊP DỰNG)</span>
              </span>
              <TactileMetaChip label="Tỷ lệ rút gọn" value="106s → 48s (Giữ 100% luận điểm khoa học)" highlight />
            </div>
            <span className="text-[12px] text-[#4E4A40]">
              So sánh giữa <code className="font-mono font-bold">ast-kans-kol-01</code> (Video KOL gốc) và <code className="font-mono font-bold">ast-kans-render-v2</code> (Bản dựng dự án)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left: Original KOL Footage */}
            <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-mono font-extrabold text-[#6E582C]">
                  NGUỒN THAM CHIẾU: ast-kans-kol-01
                </span>
                <TactileSemanticBadge tone="info">106s · 19 Shots</TactileSemanticBadge>
              </div>
              <h3 className="text-[15.5px] font-extrabold text-[#1D1C27]">
                Video KOL Gốc (@kans.official.vn)
              </h3>
              <ul className="space-y-1.5 text-[12.5px] text-[#4E4A40]">
                <li>• <strong>Nhịp cắt cảnh:</strong> 2.1s/shot ở 15s đầu, nhưng giãn chậm 5.8s/shot ở đoạn giữa.</li>
                <li>• <strong>Điểm mạnh:</strong> Cận cảnh giọt serum và sơ đồ hoạt chất 377 rất thuyết phục.</li>
                <li>• <strong>Điểm cần tối ưu:</strong> Phần giới thiệu chương trình khuyến mãi dài làm giảm completion rate.</li>
              </ul>
            </div>

            {/* Right: Project Render Artifact v2 */}
            <div className="rounded-[16px] bg-[#EFE5D0] border-[1.5px] border-[#6E582C] p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-mono font-extrabold text-[#1D1C27]">
                  BẢN DỰNG DỰ ÁN: ast-kans-render-v2 (rev-4)
                </span>
                <TactileSemanticBadge tone="success">48s · 16 Shots · SHA-Bound</TactileSemanticBadge>
              </div>
              <h3 className="text-[15.5px] font-extrabold text-[#1D1C27]">
                Video Review KANS 377 — Góc Khoa học Da liễu
              </h3>
              <ul className="space-y-1.5 text-[12.5px] text-[#1D1C27]">
                <li>• <strong>Nhịp cắt cảnh:</strong> Duy trì đều 3.0s/shot xuyên suốt 48 giây (4 cụm nội dung rõ ràng).</li>
                <li>• <strong>Kế thừa bằng chứng:</strong> Giữ nguyên Shot #1 Macro Hook, Shot #3 Sơ đồ 377 và Shot #4 Test thấm 15s.</li>
                <li>• <strong>Bổ sung từ Phản chứng:</strong> Thêm lớp phủ lưu ý chống nắng ban ngày ở giây 34–48.</li>
              </ul>
            </div>
          </div>
        </div>

        {/* ====================================================================
            ZONE 7: HANDOFF TO CREATIVE STUDIO & TIMELINE EDITOR
            ==================================================================== */}
        <div className="ds-tactile-card-featured p-5 bg-[#FEFDFA] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#B8436B] text-[#FEFDFA] text-[12px] font-extrabold">
                <Sparkles className="size-3.5" />
                <span>KHU VỰC 07 · HANDOFF SANG CREATIVE STUDIO & VIDEO EDITOR</span>
              </span>
              <TactileMetaChip
                label="Giữ nguyên ngữ cảnh"
                value={`${selectedAnalysis.id} + ${selectedAsset.id}`}
                highlight
              />
            </div>
            <p className="text-[13.5px] font-bold text-[#1D1C27]">
              Chuyển toàn bộ danh sách Shots, mốc Timecode, OCR Text và Audio Stems sang bàn dựng 9 giai đoạn mà không cần nhập lại tệp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <TactileButton
              variant="tactile-pill"
              size="md"
              icon={<Film className="size-4" />}
              onClick={() => handleHandoffToStudio('/editor')}
            >
              Mở thẳng trên Timeline Video Editor (/editor)
            </TactileButton>
            <TactileButton
              variant="warm-bronze"
              size="md"
              icon={<Clapperboard className="size-4" />}
              trailingIcon={<ArrowRight className="size-4" />}
              onClick={() => handleHandoffToStudio('/studio/projects/stu-kans-review-01')}
            >
              Chuyển Shots & Findings sang Creative Studio
            </TactileButton>
          </div>
        </div>
      </div>

      {/* Modal: Level 5 Paid VLM Approval Gate (require_generation_approval) */}
      <TactileModal
        open={vlmApprovalModalOpen}
        onClose={() => setVlmApprovalModalOpen(false)}
        title="Cổng duyệt Phân tích VLM Trả phí (require_generation_approval)."
        quotaBadge="LUẬT CỨNG REA-MEDIA"
        size="md"
        footer={
          <>
            <span className="text-[12px] text-[#4E4A40]">
              Đã có phê duyệt mẫu <strong className="font-mono">appr-kans-vlm-02</strong> ($0.24).
            </span>
            <div className="flex items-center gap-2">
              <TactileButton variant="ghost" size="sm" onClick={() => setVlmApprovalModalOpen(false)}>
                Đóng
              </TactileButton>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                onClick={() => {
                  setSelectedLevel('level_5_vlm');
                  setVlmApprovalModalOpen(false);
                  setToastNotice({
                    variant: 'info',
                    title: 'Đã kích hoạt Level 5 VLM dưới quyền appr-kans-vlm-02.',
                    message: 'Tuân thủ require_generation_approval — Không tự động chạy ngầm ngoài scope.',
                  });
                }}
              >
                Xác nhận dùng Quyền đã duyệt (appr-kans-vlm-02)
              </TactileButton>
            </div>
          </>
        }
      >
        <div className="space-y-3 text-[13.5px] text-[#1D1C27]">
          <div className="rounded-[14px] bg-[#FCF0D8] border border-[#E2B86B] p-3.5 space-y-1">
            <p className="font-extrabold text-[#6B4D12]">
              Vì sao Level 5 Paid VLM không tự động chạy (No Auto-Run)?
            </p>
            <p className="text-[12.5px] text-[#5A3606]">
              Theo Luật cứng REA-MEDIA trong <code className="font-mono">AGENTS.md</code>, mọi tác vụ gọi VLM, Remake hoặc sinh video trả phí bắt buộc phải đi qua cổng <code className="font-mono font-bold">require_generation_approval</code> gắn với đúng task và dự án.
            </p>
          </div>
          <div className="rounded-[14px] bg-[#FEFDFA] border border-[#CFC4B0] p-3.5 space-y-1 text-[12.5px]">
            <p><strong>Asset áp dụng:</strong> <code className="font-mono">{selectedAsset.filename}</code></p>
            <p><strong>Hạn mức ngân sách:</strong> Tối đa 2 clips × 4 giây (Ước tính $0.24 · Đã duyệt tại <code className="font-mono">appr-kans-vlm-02</code>)</p>
          </div>
        </div>
      </TactileModal>
    </AppShell>
  );
}
