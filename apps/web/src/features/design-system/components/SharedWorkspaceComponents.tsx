"use client";

import React, { useState } from 'react';
import { useLocation, useNavigate } from '@/lib/router-compat';
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cpu,
  Eye,
  FileCheck2,
  FileCode2,
  FileText,
  Film,
  FolderKanban,
  GitBranch,
  Hand,
  Layers,
  Lock,
  Play,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UploadCloud,
  Volume2,
  Wifi,
  XCircle,
} from 'lucide-react';
import {
  TactileButton,
  TactileInput,
  TactileMetaChip,
  TactileModal,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from './TactileCommonComponents';
import {
  FOUR_DIM_PRESETS,
  useMiroScenario,
  type ExecutionStrategyId,
  type ExecutionStrategySpec,
  type FourDimScenarioPresetId,
  type MaturityLevelId,
  type ScenarioAsset,
  type TrackId,
} from '@/lib/scenario/kans377-scenario';

/* ============================================================================
   1. FOUR-DIMENSIONAL STATE BAR (UI · Domain · Readiness · Evidence)
   ============================================================================ */

export interface FourDimStateBarProps {
  screenTitle?: string;
  maturity?: MaturityLevelId;
  track?: TrackId;
  compact?: boolean;
  customDomainLabel?: string;
  customEvidenceLabel?: string;
}

const PRESET_OPTIONS: { id: FourDimScenarioPresetId; label: string }[] = [
  { id: 'normal', label: '1. Loaded / Normal' },
  { id: 'loading', label: '2. Loading / Streaming' },
  { id: 'empty', label: '3. Empty State' },
  { id: 'error', label: '4. Error / Failed' },
  { id: 'partial', label: '5. PARTIAL (2/5 Full)' },
  { id: 'blocked', label: '6. BLOCKED (Policy Gate)' },
  { id: 'unknown_effect', label: '7. UNKNOWN (Needs Reconcile)' },
  { id: 'stale_evidence', label: '8. Stale Evidence (>15m)' },
  { id: 'offline_reconnecting', label: '9. Offline / Reconnecting' },
  { id: 'revision_conflict', label: '10. Revision Conflict' },
  { id: 'cancel_requested', label: '11. Cancel Requested (2-Phase)' },
];

export function FourDimStateBar({
  screenTitle,
  maturity = 'Prototype Interactive',
  track = 'Track A',
  compact = false,
  customDomainLabel,
  customEvidenceLabel,
}: FourDimStateBarProps) {
  const {
    fourDimPreset,
    setFourDimPreset,
    fourDimState,
    setEvidenceInspectorOpen,
  } = useMiroScenario();

  return (
    <div className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] px-3.5 py-2.5 shadow-[0_2px_0_#C9BBA0] space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: 4 Independent State Dimensions */}
        <div className="flex flex-wrap items-center gap-2 text-[12px]">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E582C] px-2 py-0.5 rounded-md bg-[#EFE6D1] border border-[#C9BBA0]">
            4-Dim State
          </span>

          <div className="inline-flex items-center gap-1.5 bg-[#FEFDFA] px-2.5 py-1 rounded-full border border-[#DED6C6]">
            <span className="text-[11px] font-bold text-[#7C7465]">UI:</span>
            <TactileSemanticBadge tone={fourDimState.uiTone}>
              {fourDimState.uiState}
            </TactileSemanticBadge>
          </div>

          <div className="inline-flex items-center gap-1.5 bg-[#FEFDFA] px-2.5 py-1 rounded-full border border-[#DED6C6]">
            <span className="text-[11px] font-bold text-[#7C7465]">Domain:</span>
            <TactileSemanticBadge tone={fourDimState.domainTone}>
              {customDomainLabel ?? fourDimState.domainState}
            </TactileSemanticBadge>
          </div>

          {!compact && (
            <div className="inline-flex items-center gap-1.5 bg-[#FEFDFA] px-2.5 py-1 rounded-full border border-[#DED6C6]">
              <span className="text-[11px] font-bold text-[#7C7465]">Readiness:</span>
              <TactileSemanticBadge tone={fourDimState.readinessTone}>
                {fourDimState.readinessState}
              </TactileSemanticBadge>
            </div>
          )}

          <button
            type="button"
            onClick={() => setEvidenceInspectorOpen(true)}
            className="inline-flex items-center gap-1.5 bg-[#FEFDFA] hover:bg-[#F5EFE3] px-2.5 py-1 rounded-full border border-[#DED6C6] cursor-pointer transition-colors"
            title="Mở Thanh tra Bằng chứng REA-MẮT / REA-MEDIA"
          >
            <Eye className="size-3.5 text-[#3C7FB8]" />
            <span className="text-[11px] font-bold text-[#7C7465]">Evidence:</span>
            <TactileSemanticBadge tone={fourDimState.evidenceTone}>
              {customEvidenceLabel ?? fourDimState.evidenceState}
            </TactileSemanticBadge>
          </button>
        </div>

        {/* Right: Maturity Badge + Interactive Edge-State Simulator Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <MaturityBadge level={maturity} track={track} screenTitle={screenTitle} />

          <div className="flex items-center gap-1.5 bg-[#E8DFCE] px-2.5 py-1 rounded-full border border-[#C9BBA0]">
            <span className="text-[11px] font-extrabold text-[#4E4A40] whitespace-nowrap">
              Mô phỏng biên:
            </span>
            <div className="flex flex-wrap items-center gap-1">
              {PRESET_OPTIONS.slice(0, compact ? 5 : 7).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFourDimPreset(opt.id)}
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold transition-all cursor-pointer ${
                    fourDimPreset === opt.id
                      ? 'bg-[#1D1C27] text-[#FEFDFA] shadow-2xs'
                      : 'bg-[#FEFDFA]/80 text-[#4E4A40] hover:bg-[#FEFDFA]'
                  }`}
                >
                  {opt.label.split('. ')[1]}
                </button>
              ))}
              {fourDimPreset !== 'normal' && (
                <button
                  type="button"
                  onClick={() => setFourDimPreset('normal')}
                  className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-[#6E582C] text-[#FEFDFA] cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Contextual Banner when testing non-normal edge states */}
      {fourDimState.bannerNote && (
        <div className="rounded-[12px] bg-[#FEFDFA] border border-[#D4B26A] px-3 py-2 flex items-center justify-between gap-3 text-[12.5px]">
          <div className="flex items-center gap-2 text-[#1D1C27] font-medium">
            <AlertTriangle className="size-4 text-[#C86728] shrink-0" />
            <span>
              <strong className="font-extrabold">[{fourDimPreset.toUpperCase()}]</strong>{' '}
              {fourDimState.bannerNote}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {PRESET_OPTIONS.slice(7).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFourDimPreset(opt.id)}
                className={`px-2 py-0.5 rounded-md text-[11px] font-bold border cursor-pointer ${
                  fourDimPreset === opt.id
                    ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27]'
                    : 'bg-[#FAF5EC] text-[#4E4A40] border-[#CFC4B0]'
                }`}
              >
                {opt.label.split('. ')[1]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   2. MATURITY BADGE (6 Levels + Track A/B/C)
   ============================================================================ */

export function MaturityBadge({
  level = 'Prototype Interactive',
  track = 'Track A',
  screenTitle,
}: {
  level?: MaturityLevelId;
  track?: TrackId;
  screenTitle?: string;
}) {
  const toneMap: Record<MaturityLevelId, SemanticBadgeTone> = {
    Designed: 'neutral',
    'Prototype Interactive': 'info',
    'Contract Mapped': 'approval',
    Integrated: 'warning',
    Verified: 'success',
    Accepted: 'success',
  };

  return (
    <div
      className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#FEFDFA] border border-[#CFC4B0] text-[11.5px]"
      title={screenTitle ? `${screenTitle} · ${level} (${track})` : `${level} (${track})`}
    >
      <span className="font-extrabold text-[#6E582C]">{track}</span>
      <span className="text-[#CFC4B0]">|</span>
      <TactileSemanticBadge tone={toneMap[level]} dot={false}>
        {level}
      </TactileSemanticBadge>
    </div>
  );
}

/* ============================================================================
   3. PROJECT CONTEXT BAR & 11-STEP END-TO-END JOURNEY STEPPER
   ============================================================================ */

export const JOURNEY_11_STEPS = [
  { step: 1, label: '1. Project', to: '/projects/proj-kans-377' },
  { step: 2, label: '2. Research', to: '/research/res-kans-kol' },
  { step: 3, label: '3. Library', to: '/library' },
  { step: 4, label: '4. Media Intel', to: '/media-intelligence/analyses/ana-kans-01' },
  { step: 5, label: '5. Studio (9-Stg)', to: '/studio/projects/stu-kans-review-01' },
  { step: 6, label: '6. Video Editor', to: '/editor' },
  { step: 7, label: '7. Render Artifact', to: '/studio/renders' },
  { step: 8, label: '8. Publishing', to: '/publishing' },
  { step: 9, label: '9. Approvals', to: '/approvals' },
  { step: 10, label: '10. Live & Reconcile', to: '/live' },
  { step: 11, label: '11. Knowledge & Eval', to: '/capabilities/evaluation' },
];

export function ProjectContextBar({
  showJourneyStepper = true,
}: {
  showJourneyStepper?: boolean;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    projects,
    activeProjectId,
    setActiveProjectId,
    activeProject,
    setResourcePickerOpen,
    setArtifactViewerOpen,
    setEvidenceInspectorOpen,
  } = useMiroScenario();

  return (
    <div className="ds-tactile-card p-3 space-y-2.5 bg-[#FEFDFA]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Left: Active Project Switcher & Metrics */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#F1D1DB] border border-[#D686A1] text-[#571A30] text-[12px] font-extrabold">
            <FolderKanban className="size-3.5" />
            <span>Ngữ cảnh Dự án:</span>
          </span>

          <div className="flex flex-wrap items-center gap-1.5">
            {projects.map((proj) => {
              const isSelected = proj.id === activeProjectId;
              return (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setActiveProjectId(proj.id)}
                  className={`px-3 py-1 rounded-full text-[12.5px] font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27] shadow-[0_2px_0_#0B0A10]'
                      : 'bg-[#FAF5EC] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#EFE6D1]'
                  }`}
                >
                  {proj.code}: {proj.title.split(' — ')[0]}
                </button>
              );
            })}
          </div>

          <div className="hidden xl:flex items-center gap-1.5">
            <TactileMetaChip label="Research" value={String(activeProject.stats.researchSessions)} />
            <TactileMetaChip label="Assets" value={String(activeProject.stats.mediaAssets)} />
            <TactileMetaChip label="Studio" value={String(activeProject.stats.studioProjects)} />
            <TactileMetaChip label="Approvals" value={String(activeProject.stats.pendingApprovals)} highlight={activeProject.stats.pendingApprovals > 0} />
          </div>
        </div>

        {/* Right: Quick Global Inspect & Picker Actions */}
        <div className="flex flex-wrap items-center gap-1.5">
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<FolderKanban className="size-3.5" />}
            onClick={() => setResourcePickerOpen(true)}
          >
            Chọn Tài nguyên
          </TactileButton>
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<Eye className="size-3.5" />}
            onClick={() => setEvidenceInspectorOpen(true)}
          >
            Bằng chứng REA
          </TactileButton>
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<Film className="size-3.5" />}
            onClick={() => setArtifactViewerOpen(true, 'ast-kans-render-v2')}
          >
            Xem Artifact v2
          </TactileButton>
        </div>
      </div>

      {/* 11-Step Cross-Screen Journey Bar */}
      {showJourneyStepper && (
        <div className="pt-2 border-t border-[#DED6C6] flex items-center gap-1.5 overflow-x-auto pb-0.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#7C7465] shrink-0 mr-1">
            Hành trình KANS 377:
          </span>
          {JOURNEY_11_STEPS.map((item, idx) => {
            const isCurrent =
              location.pathname === item.to ||
              (item.to !== '/' && location.pathname.startsWith(item.to.split('/').slice(0, 2).join('/')));
            return (
              <React.Fragment key={item.step}>
                <button
                  type="button"
                  onClick={() => navigate(item.to)}
                  className={`px-2.5 py-1 rounded-lg text-[11.5px] font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-[#6E582C] text-[#FEFDFA] shadow-[0_2px_0_#584621]'
                      : 'bg-[#FAF5EC] text-[#4E4A40] border border-[#DED6C6] hover:bg-[#EFE6D1] hover:text-[#1D1C27]'
                  }`}
                >
                  {item.label}
                </button>
                {idx < JOURNEY_11_STEPS.length - 1 && (
                  <ChevronRight className="size-3.5 text-[#9E9585] shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   4. OWNERSHIP & TWO-PHASE SAFETY BANNER (Always Visible Even in Focus Mode)
   ============================================================================ */

export function OwnershipAndSafetyBanner() {
  const navigate = useNavigate();
  const [metaOpen, setMetaOpen] = React.useState(false);
  const {
    ownershipStatus,
    requestHumanTakeover,
    acknowledgeAndReturnToAgent,
    stopPhase,
    requestTwoPhaseStop,
    resetStopPhase,
    approvals,
    publications,
  } = useMiroScenario();

  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const unknownPublications = publications.filter((p) => p.status === 'UNKNOWN');

  const ownershipLabels: Record<typeof ownershipStatus, { text: string; tone: SemanticBadgeTone; lease: string }> = {
    agent_owns_execution: { text: 'Agent điều khiển', tone: 'info', lease: 'Profile 20 · Lease #13029' },
    takeover_requested: { text: 'Đang bàn giao người dùng', tone: 'approval', lease: 'Profile 20 · Lease #13029' },
    human_owns_resource: { text: 'Người dùng giữ quyền', tone: 'warning', lease: 'Profile 20 · Lease #13029' },
    return_requested: { text: 'Đang kiểm tra lệch trạng thái', tone: 'info', lease: 'Profile 20 · Lease #13029' },
    ownership_acknowledged: { text: 'Đã đồng bộ quyền', tone: 'success', lease: 'Profile 20 · Lease #13029' },
  };

  const currentOwnership = ownershipLabels[ownershipStatus];

  return (
    <div className="bg-[#EAE1CE] border-b-[1.5px] border-[#CFC4B0] px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[12px] shrink-0">
      {/* Left: Resource Lease Ownership + REA-MẮT Gateway Status */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-1.5">
          <span
            className={`w-2 h-2 rounded-full ${
              ownershipStatus === 'human_owns_resource'
                ? 'bg-[#C86728]'
                : stopPhase !== 'running'
                ? 'bg-[#8A1C1C]'
                : 'bg-[#2E7D4F] animate-pulse'
            }`}
          />
          <span className="font-extrabold text-[#1D1C27]">Quyền điều khiển:</span>
          <TactileSemanticBadge tone={currentOwnership.tone}>
            {currentOwnership.text}
          </TactileSemanticBadge>
        </div>

        <button
          type="button"
          onClick={() => setMetaOpen((v) => !v)}
          aria-expanded={metaOpen}
          title="Chi tiết lease & gateway (IP, tab, eye-scan)"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEFDFA] border border-[#CFC4B0] text-[11px] font-extrabold text-[#4E4A40] hover:border-[#8B713E] hover:text-[#1D1C27] cursor-pointer"
        >
          <Wifi className="size-3 text-[#2E7D4F]" />
          <span>REA-MẮT · Chi tiết</span>
        </button>

        {unknownPublications.length > 0 && (
          <button
            type="button"
            onClick={() => navigate('/publishing/pub-kans-threads-01')}
            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EFECE6] border border-[#8A1C1C] text-[#8A1C1C] font-extrabold text-[11.5px] cursor-pointer hover:bg-[#FCE6E6]"
          >
            <AlertTriangle className="size-3.5" />
            <span>{unknownPublications.length} bài UNKNOWN chờ Reconcile (Cấm Replay)</span>
          </button>
        )}
      </div>

      {/* Right: Human Takeover Toggle + Pending Approval Gate + 2-Phase Stop Button */}
      <div className="flex flex-wrap items-center gap-2">
        {pendingApprovals.length > 0 && (
          <TactileButton
            variant="warm-bronze"
            size="xs"
            icon={<ShieldAlert className="size-3.5" />}
            onClick={() => navigate('/approvals')}
          >
            Duyệt Write Gate ({pendingApprovals.length})
          </TactileButton>
        )}

        {ownershipStatus === 'human_owns_resource' ? (
          <TactileButton
            variant="primary-ink"
            size="xs"
            icon={<Hand className="size-3.5" />}
            onClick={acknowledgeAndReturnToAgent}
          >
            Trả quyền cho Agent (Ack)
          </TactileButton>
        ) : (
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<Hand className="size-3.5" />}
            onClick={requestHumanTakeover}
          >
            Tiếp quản tay (Takeover)
          </TactileButton>
        )}

        {stopPhase === 'running' ? (
          <TactileButton
            variant="destructive"
            size="xs"
            icon={<AlertOctagon className="size-3.5" />}
            onClick={() => requestTwoPhaseStop('task-kans-crawl-01')}
          >
            Request Stop (2-Pha)
          </TactileButton>
        ) : stopPhase === 'cancel_requested' ? (
          <TactileButton
            variant="destructive"
            size="xs"
            icon={<AlertOctagon className="size-3.5" />}
            onClick={() => requestTwoPhaseStop('task-kans-crawl-01')}
          >
            Pha 1: Cancel Requested → Bấm để Chốt Worker Stopped
          </TactileButton>
        ) : (
          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<RefreshCw className="size-3.5" />}
            onClick={resetStopPhase}
          >
            Worker Stopped · Khởi động lại Lease
          </TactileButton>
        )}
      </div>

      {metaOpen && (
        <div className="basis-full flex flex-wrap items-center gap-1.5 pt-1 border-t border-[#CFC4B0]">
          <TactileMetaChip label="Lease" value={currentOwnership.lease} />
          <TactileMetaChip label="REA-MẮT Gateway" value="127.0.0.1:18767 · Verified" highlight />
          <TactileMetaChip label="Eye-scan" value="tab #13029 · Fresh" />
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   5. EXECUTION STRATEGY CARD (5 Methods for AI Workspace)
   ============================================================================ */

export function ExecutionStrategyCard({
  strategy,
  selected = false,
  onSelect,
}: {
  strategy: ExecutionStrategySpec;
  selected?: boolean;
  onSelect?: (id: ExecutionStrategyId) => void;
}) {
  return (
    <div
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onClick={() => onSelect?.(strategy.id)}
      onKeyDown={(e) => {
        if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onSelect(strategy.id);
        }
      }}
      className={`rounded-[16px] p-3.5 border-[1.5px] transition-all cursor-pointer select-none space-y-2 ${
        selected
          ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_3px_0_#6E582C]'
          : 'bg-[#FEFDFA] border-[#CFC4B0] hover:bg-[#FAF5EC]'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="text-[11px] font-mono font-bold uppercase text-[#6E582C]">
            {strategy.name}
          </span>
          <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">{strategy.viName}</h4>
        </div>
        <TactileSemanticBadge tone={strategy.recommended ? 'success' : selected ? 'approval' : 'neutral'}>
          {strategy.badge}
        </TactileSemanticBadge>
      </div>

      <p className="text-[12.5px] text-[#4E4A40] leading-snug">{strategy.rationale}</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11.5px]">
        <div className="rounded-lg bg-[#FEFDFA]/90 border border-[#DED6C6] px-2.5 py-1.5">
          <span className="text-[#7C7465] block">Preflight Readiness</span>
          <strong className="text-[#185C37]">{strategy.preflightReadiness}</strong>
        </div>
        <div className="rounded-lg bg-[#FEFDFA]/90 border border-[#DED6C6] px-2.5 py-1.5">
          <span className="text-[#7C7465] block">Chi phí & Thời gian</span>
          <strong className="font-mono text-[#1D1C27]">{strategy.estimatedCost}</strong>
        </div>
        <div className="rounded-lg bg-[#FEFDFA]/90 border border-[#DED6C6] px-2.5 py-1.5">
          <span className="text-[#7C7465] block">Cơ chế Kiểm chứng</span>
          <strong className="text-[#1E4E79]">{strategy.verificationMethod}</strong>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   6. SHARED RESOURCE PICKER MODAL (Single Scroll max-h-[85vh])
   ============================================================================ */

export function SharedResourcePickerModal() {
  const {
    resourcePickerOpen,
    setResourcePickerOpen,
    assets,
    selectedAssetId,
    setSelectedAssetId,
    relinkMissingAsset,
  } = useMiroScenario();

  const [searchQuery, setSearchQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | ScenarioAsset['kind']>('all');

  const filteredAssets = assets.filter((a) => {
    const matchesKind = kindFilter === 'all' || a.kind === kindFilter;
    const matchesQuery =
      !searchQuery.trim() ||
      a.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.filename.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.tags.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesKind && matchesQuery;
  });

  return (
    <TactileModal
      open={resourcePickerOpen}
      onClose={() => setResourcePickerOpen(false)}
      title="Chọn Tài nguyên & Artifact từ Kho KANS 377."
      quotaBadge="SHA-256 Deduplicated"
      size="lg"
      footer={
        <>
          <div className="text-[12px] text-[#4E4A40]">
            Đang chọn:{' '}
            <strong className="font-mono text-[#1D1C27]">{selectedAssetId}</strong>
          </div>
          <div className="flex items-center gap-2">
            <TactileButton variant="ghost" size="sm" onClick={() => setResourcePickerOpen(false)}>
              Đóng
            </TactileButton>
            <TactileButton
              variant="warm-bronze"
              size="sm"
              onClick={() => setResourcePickerOpen(false)}
            >
              Gắn tài nguyên đã chọn
            </TactileButton>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex-1">
            <TactileInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              clearable
              onClear={() => setSearchQuery('')}
              icon={<Search className="size-4" />}
              placeholder="Tìm theo tên tệp, mã băm SHA-256 hoặc thẻ (KANS 377, rev-4)..."
            />
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'video', label: 'Video KOL' },
                { id: 'render_artifact', label: 'Render Artifact' },
                { id: 'document', label: 'Brief & Kịch bản' },
                { id: 'audio', label: 'Audio Stem' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-bold border cursor-pointer ${
                  kindFilter === tab.id
                    ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27]'
                    : 'bg-[#FEFDFA] text-[#4E4A40] border-[#CFC4B0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredAssets.map((asset) => {
            const isSelected = asset.id === selectedAssetId;
            return (
              <div
                key={asset.id}
                onClick={() => setSelectedAssetId(asset.id)}
                className={`rounded-[16px] p-3.5 border-[1.5px] transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_2.5px_0_#6E582C]'
                    : 'bg-[#FEFDFA] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-[14px] text-[#1D1C27]">{asset.title}</span>
                    <TactileSemanticBadge
                      tone={
                        asset.status === 'verified'
                          ? 'success'
                          : asset.status === 'missing_file'
                          ? 'error'
                          : 'warning'
                      }
                    >
                      {asset.status === 'verified'
                        ? 'SHA-256 Verified'
                        : asset.status === 'missing_file'
                        ? 'Missing File (Cần Relink)'
                        : 'Partial'}
                    </TactileSemanticBadge>
                  </div>
                  <p className="text-[12px] font-mono text-[#7C7465] truncate">
                    {asset.filename} · {asset.sizeLabel} {asset.duration ? `· ${asset.duration}` : ''} · {(asset.sha256 ?? '').slice(0, 22)}…
                  </p>
                  <p className="text-[12.5px] text-[#4E4A40]">{asset.previewSummary}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {asset.status === 'missing_file' ? (
                    <TactileButton
                      variant="warm-bronze"
                      size="xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        relinkMissingAsset(asset.id);
                      }}
                    >
                      Relink tệp ngay
                    </TactileButton>
                  ) : (
                    <TactileButton
                      variant={isSelected ? 'primary-ink' : 'tactile-pill'}
                      size="xs"
                      onClick={() => setSelectedAssetId(asset.id)}
                    >
                      {isSelected ? 'Đã chọn ✓' : 'Chọn'}
                    </TactileButton>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </TactileModal>
  );
}

/* ============================================================================
   7. SHARED ARTIFACT VIEWER MODAL (Inspect Render / Report & Handoff)
   ============================================================================ */

export function SharedArtifactViewerModal() {
  const navigate = useNavigate();
  const {
    artifactViewerOpen,
    setArtifactViewerOpen,
    selectedAsset,
  } = useMiroScenario();

  return (
    <TactileModal
      open={artifactViewerOpen}
      onClose={() => setArtifactViewerOpen(false)}
      title={`Chi tiết Artifact: ${selectedAsset.title}.`}
      quotaBadge={(selectedAsset.sha256 ?? '').slice(0, 18)}
      size="lg"
      footer={
        <>
          <div className="flex items-center gap-2 text-[12px] text-[#4E4A40]">
            <ShieldCheck className="size-4 text-[#185C37]" />
            <span>Đã đăng ký trong Kho Tài nguyên & khóa Fingerprint chống sửa đổi.</span>
          </div>
          <div className="flex items-center gap-2">
            <TactileButton
              variant="tactile-pill"
              size="sm"
              onClick={() => {
                setArtifactViewerOpen(false);
                navigate(`/library/assets/${selectedAsset.id}`);
              }}
            >
              Mở trong Thư viện
            </TactileButton>
            <TactileButton
              variant="warm-bronze"
              size="sm"
              icon={<Send className="size-3.5" />}
              onClick={() => {
                setArtifactViewerOpen(false);
                navigate('/publishing/compose');
              }}
            >
              Chuyển sang Xuất bản (Write Gate)
            </TactileButton>
          </div>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-[18px] bg-[#1D1C27] text-[#FEFDFA] p-5 border-2 border-[#6E582C] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-[#6E582C] text-[11px] font-extrabold uppercase">
              {selectedAsset.kind.toUpperCase()} PREVIEW
            </span>
            <span className="font-mono text-[12px] text-[#E8DBBE]">
              {selectedAsset.resolution ?? 'Document'} · {selectedAsset.duration ?? selectedAsset.sizeLabel}
            </span>
          </div>
          <div className="py-6 text-center space-y-2 border border-dashed border-[#7C7465] rounded-xl bg-[#2C2A3A]/50">
            <Film className="size-10 mx-auto text-[#F1D1DB]" />
            <p className="text-[15px] font-extrabold">{selectedAsset.filename}</p>
            <p className="text-[12.5px] text-[#CFC4B0] max-w-xl mx-auto">
              {selectedAsset.previewSummary}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] font-mono text-[#CFC4B0]">
            <span>Fingerprint: {selectedAsset.sha256}</span>
            <span>Created: {selectedAsset.createdAt}</span>
          </div>
        </div>

        {selectedAsset.deleteGuardReason && (
          <div className="rounded-[14px] bg-[#FCF0D8] border border-[#E2B86B] p-3.5 text-[12.5px] text-[#7A4B0A] flex items-start gap-2.5">
            <Lock className="size-4 shrink-0 mt-0.5" />
            <div>
              <strong className="font-extrabold block">Khóa bảo vệ liên kết (Delete Guard Active):</strong>
              <span>{selectedAsset.deleteGuardReason}</span>
            </div>
          </div>
        )}
      </div>
    </TactileModal>
  );
}

/* ============================================================================
   8. SHARED EVIDENCE INSPECTOR MODAL (REA-MẮT & REA-MEDIA Epistemic Split)
   ============================================================================ */

export function SharedEvidenceInspectorDrawer() {
  const {
    evidenceInspectorOpen,
    setEvidenceInspectorOpen,
    selectedAnalysis,
    browserProfiles,
  } = useMiroScenario();

  const profile20 = browserProfiles[0] ?? ({ id: '', name: 'Chưa có profile', bridgePort: 0, eyeRecords: [] } as unknown as (typeof browserProfiles)[number]);

  return (
    <TactileModal
      open={evidenceInspectorOpen}
      onClose={() => setEvidenceInspectorOpen(false)}
      title="Thanh tra Bằng chứng REA-MẮT & Phân tách Nhận thức (E02/E03)."
      quotaBadge="rea-eye · miro/media_intel"
      size="lg"
      footer={
        <>
          <span className="text-[12px] text-[#4E4A40]">
            Luật cứng: Kết quả <code className="font-mono font-bold">media-analysis</code> chỉ để hiểu nội dung, không thay thế <code className="font-mono font-bold">verify_actor</code> khi đăng bài.
          </span>
          <TactileButton variant="primary-ink" size="sm" onClick={() => setEvidenceInspectorOpen(false)}>
            Đã hiểu & Đóng
          </TactileButton>
        </>
      }
    >
      <div className="space-y-4">
        {/* Epistemic 3-column split */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-[12.5px]">
          <div className="rounded-[14px] bg-[#EEF7F1] border-[1.5px] border-[#8EC9A3] p-3.5 space-y-2">
            <div className="font-extrabold text-[#185C37] flex items-center justify-between">
              <span>1. OBSERVED (Quan sát thật)</span>
              <CheckCircle2 className="size-4" />
            </div>
            <ul className="space-y-1.5 text-[#164228] list-disc pl-4">
              {(selectedAnalysis.observedFacts ?? []).map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-[14px] bg-[#EDF4FA] border-[1.5px] border-[#90B8DF] p-3.5 space-y-2">
            <div className="font-extrabold text-[#1E4E79] flex items-center justify-between">
              <span>2. DERIVED (Suy dẫn có căn cứ)</span>
              <Layers className="size-4" />
            </div>
            <ul className="space-y-1.5 text-[#1B3F60] list-disc pl-4">
              {(selectedAnalysis.derivedInsights ?? []).map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-[14px] bg-[#FCF0D8] border-[1.5px] border-[#E2B86B] p-3.5 space-y-2">
            <div className="font-extrabold text-[#7A4B0A] flex items-center justify-between">
              <span>3. RESIDUAL UNKNOWN</span>
              <Lock className="size-4" />
            </div>
            <ul className="space-y-1.5 text-[#5A3606] list-disc pl-4">
              {(selectedAnalysis.residualUnknowns ?? []).map((f, i) => (
                <li key={i}>{f}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Live Eye Records from Profile 20 */}
        <div className="ds-section-tray p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h4 className="text-[14px] font-extrabold text-[#1D1C27]">
              Biên bản Mắt đọc (Eye Records · {profile20.name})
            </h4>
            <TactileMetaChip label="Bridge" value={`127.0.0.1:${profile20.bridgePort}`} highlight />
          </div>
          <div className="space-y-2">
            {(profile20.eyeRecords ?? []).map((rec) => (
              <div
                key={rec.id}
                className="rounded-[12px] bg-[#FEFDFA] border border-[#CFC4B0] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px]"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-[#1B3F60]">{rec.author}</span>
                    <span className="font-mono px-1.5 py-0.5 rounded bg-[#EDE3CE] text-[#6E582C] font-bold">
                      Tag #{rec.tag}
                    </span>
                    <span className="font-mono text-[#7C7465]">post_id: {rec.post_id}</span>
                  </div>
                  <p className="text-[#1D1C27] font-medium">{rec.text}</p>
                </div>
                <TactileSemanticBadge tone={rec.fresh ? 'success' : 'warning'}>
                  {rec.fresh ? `Tươi (${rec.capturedAt})` : 'Stale'}
                </TactileSemanticBadge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </TactileModal>
  );
}

/* ============================================================================
   9. REMOTE COMPANION MODAL (9 Mobile Delegation & Control Experiences)
   ============================================================================ */

export function RemoteCompanionModal() {
  const {
    remoteCompanionOpen,
    setRemoteCompanionOpen,
    tasks,
    approvals,
    approveRequest,
    rejectRequest,
    stopPhase,
    requestTwoPhaseStop,
    resetStopPhase,
    triggerQuickPromptTask,
    reconcilePublicationViaEye,
    publications,
  } = useMiroScenario();

  const [mobileTab, setMobileTab] = useState<'delegate' | 'monitor' | 'approvals' | 'artifacts'>('delegate');
  const [quickPrompt, setQuickPrompt] = useState('Kiểm tra đối soát bài Threads @kemkhongta và báo cáo tiến độ lô KANS 377');

  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const unknownPub = publications.find((p) => p.id === 'pub-kans-threads-01');

  return (
    <TactileModal
      open={remoteCompanionOpen}
      onClose={() => setRemoteCompanionOpen(false)}
      title="Miro Remote Companion (Thiết bị Di động Kết nối Máy trạm)."
      quotaBadge="E2EE Paired · Desktop Online"
      size="md"
      footer={
        <>
          <span className="text-[12px] text-[#4E4A40]">
            Đồng bộ thời gian thực với Máy trạm Local <code className="font-mono font-bold">WORKSTATION-MIRO-01</code>
          </span>
          <TactileButton variant="ghost" size="sm" onClick={() => setRemoteCompanionOpen(false)}>
            Đóng trình mô phỏng
          </TactileButton>
        </>
      }
    >
      {/* Mobile Phone Frame */}
      <div className="mx-auto w-full max-w-[390px] rounded-[32px] bg-[#F1ECE0] border-[3px] border-[#1D1C27] shadow-[0_8px_0_#1D1C27,0_20px_40px_rgba(29,28,39,0.22)] overflow-hidden flex flex-col">
        {/* Phone Top Status Bar */}
        <div className="bg-[#1D1C27] text-[#FEFDFA] px-5 py-2.5 flex items-center justify-between text-[11.5px] font-bold">
          <div className="flex items-center gap-1.5">
            <Smartphone className="size-3.5 text-[#8EC9A3]" />
            <span>Miro Companion · KANS 377</span>
          </div>
          <div className="flex items-center gap-1.5 text-[#8EC9A3]">
            <Wifi className="size-3.5" />
            <span>PC Lease Active</span>
          </div>
        </div>

        {/* Emergency 2-Phase Stop Strip on Mobile */}
        <div className="bg-[#EAE1CE] px-4 py-2 border-b border-[#CFC4B0] flex items-center justify-between gap-2">
          <span className="text-[11px] font-extrabold text-[#1D1C27]">
            {stopPhase === 'running'
              ? '2 tác vụ đang chạy trên PC'
              : stopPhase === 'cancel_requested'
              ? 'Đang gửi lệnh dừng Pha 1...'
              : 'Đã dừng toàn bộ Worker'}
          </span>
          {stopPhase === 'running' ? (
            <TactileButton
              variant="destructive"
              size="xs"
              onClick={() => requestTwoPhaseStop('task-kans-crawl-01')}
            >
              Request Stop
            </TactileButton>
          ) : (
            <TactileButton variant="tactile-pill" size="xs" onClick={resetStopPhase}>
              Khôi phục
            </TactileButton>
          )}
        </div>

        {/* Mobile Body Content */}
        <div className="p-4 space-y-3.5 min-h-[380px] max-h-[440px] overflow-y-auto">
          {mobileTab === 'delegate' && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-[#FEFDFA] border border-[#CFC4B0] p-3.5 space-y-2.5">
                <span className="text-[11px] font-extrabold uppercase text-[#6E582C]">
                  Giao việc từ xa cho Máy trạm
                </span>
                <textarea
                  rows={3}
                  value={quickPrompt}
                  onChange={(e) => setQuickPrompt(e.target.value)}
                  className="w-full rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-2.5 text-[13px] text-[#1D1C27] focus:outline-none"
                />
                <TactileButton
                  variant="warm-bronze"
                  size="sm"
                  className="w-full"
                  icon={<Send className="size-3.5" />}
                  onClick={() => {
                    if (quickPrompt.trim()) {
                      triggerQuickPromptTask(quickPrompt.trim(), 'hybrid');
                      setMobileTab('monitor');
                    }
                  }}
                >
                  Gửi lệnh thực thi (Hybrid Strategy)
                </TactileButton>
              </div>

              {unknownPub && unknownPub.status === 'UNKNOWN' && (
                <div className="rounded-2xl bg-[#FCF0D8] border-[1.5px] border-[#E2B86B] p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-extrabold text-[#7A4B0A]">
                      Cảnh báo UNKNOWN trên Threads
                    </span>
                    <TactileSemanticBadge tone="unknown">UNKNOWN</TactileSemanticBadge>
                  </div>
                  <p className="text-[12px] text-[#5A3606]">
                    Bài đăng @kemkhongta mất kết nối sau submit. Chạy đối soát REA-MẮT từ xa?
                  </p>
                  <TactileButton
                    variant="primary-ink"
                    size="xs"
                    className="w-full"
                    onClick={() => reconcilePublicationViaEye('pub-kans-threads-01')}
                  >
                    Chạy Đối soát REA-MẮT (Không Replay)
                  </TactileButton>
                </div>
              )}
            </div>
          )}

          {mobileTab === 'monitor' && (
            <div className="space-y-2.5">
              {tasks.slice(0, 4).map((t) => (
                <div key={t.id} className="rounded-2xl bg-[#FEFDFA] border border-[#CFC4B0] p-3 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12.5px] font-extrabold text-[#1D1C27] truncate">{t.title}</span>
                    <TactileSemanticBadge
                      tone={
                        t.status === 'completed'
                          ? 'success'
                          : t.status === 'awaiting_approval'
                          ? 'approval'
                          : t.status === 'unknown_reconcile'
                          ? 'unknown'
                          : t.status === 'partial'
                          ? 'warning'
                          : 'info'
                      }
                    >
                      {t.status}
                    </TactileSemanticBadge>
                  </div>
                  <p className="text-[11.5px] text-[#4E4A40]">{t.currentStepLabel}</p>
                </div>
              ))}
            </div>
          )}

          {mobileTab === 'approvals' && (
            <div className="space-y-2.5">
              {pendingApprovals.length === 0 ? (
                <div className="rounded-2xl bg-[#EEF7F1] border border-[#8EC9A3] p-4 text-center text-[12.5px] text-[#185C37] font-bold">
                  Đã xử lý hết các yêu cầu phê duyệt Write Gate!
                </div>
              ) : (
                pendingApprovals.map((appr) => (
                  <div key={appr.id} className="rounded-2xl bg-[#FEFDFA] border-[1.5px] border-[#D4B26A] p-3.5 space-y-2.5">
                    <h5 className="text-[13.5px] font-extrabold text-[#1D1C27]">{appr.title}</h5>
                    <div className="text-[11.5px] font-mono text-[#4E4A40] space-y-0.5">
                      <div>Actor: {appr.account}</div>
                      <div>Rev: {appr.revision} · {appr.fingerprint.slice(0, 18)}…</div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <TactileButton
                        variant="ghost"
                        size="xs"
                        className="flex-1"
                        onClick={() => rejectRequest(appr.id)}
                      >
                        Từ chối
                      </TactileButton>
                      <TactileButton
                        variant="warm-bronze"
                        size="xs"
                        className="flex-1"
                        onClick={() => approveRequest(appr.id)}
                      >
                        Phê duyệt
                      </TactileButton>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {mobileTab === 'artifacts' && (
            <div className="space-y-2.5">
              <div className="rounded-2xl bg-[#FEFDFA] border border-[#CFC4B0] p-3.5 space-y-2">
                <span className="text-[11px] font-extrabold uppercase text-[#B8436B]">
                  Render Artifact Mới Nhất
                </span>
                <p className="text-[13.5px] font-extrabold text-[#1D1C27]">
                  KANS_377_Scientific_Review_v2_rev4.mp4
                </p>
                <p className="text-[12px] text-[#4E4A40]">
                  1080x1920 · 48 giây · 16 shots · Đã chuẩn hóa âm thanh -14 LUFS.
                </p>
                <TactileMetaChip label="SHA256" value="8f9a4c21c7e3b109" highlight />
              </div>
            </div>
          )}
        </div>

        {/* Mobile Bottom Tab Bar */}
        <div className="bg-[#FEFDFA] border-t border-[#CFC4B0] px-2 py-2 grid grid-cols-4 gap-1">
          {(
            [
              { id: 'delegate', label: 'Giao việc' },
              { id: 'monitor', label: 'Tiến độ' },
              { id: 'approvals', label: `Duyệt (${pendingApprovals.length})` },
              { id: 'artifacts', label: 'Kết quả' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMobileTab(t.id)}
              className={`py-1.5 rounded-xl text-[11.5px] font-extrabold cursor-pointer ${
                mobileTab === t.id
                  ? 'bg-[#1D1C27] text-[#FEFDFA]'
                  : 'text-[#4E4A40] hover:bg-[#FAF5EC]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
    </TactileModal>
  );
}
