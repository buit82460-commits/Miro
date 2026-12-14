"use client";

import React, { createContext, useContext, useState, useCallback, useEffect, useMemo } from 'react';
import type { ModuleColorId } from '@/features/design-system/tokens/design-tokens';
import type { SemanticBadgeTone } from '@/features/design-system/components/TactileCommonComponents';
import { reconcileThreads } from '@/lib/threads/flow';

/* ============================================================================
   1. FOUR-DIMENSIONAL STATE MODEL & MATURITY MODEL TYPES
   ============================================================================ */

export type FourDimScenarioPresetId =
  | 'normal'
  | 'loading'
  | 'empty'
  | 'error'
  | 'partial'
  | 'blocked'
  | 'unknown_effect'
  | 'stale_evidence'
  | 'offline_reconnecting'
  | 'revision_conflict'
  | 'cancel_requested';

export interface FourDimStateSnapshot {
  preset: FourDimScenarioPresetId;
  uiState: string;
  uiTone: SemanticBadgeTone;
  domainState: string;
  domainTone: SemanticBadgeTone;
  readinessState: string;
  readinessTone: SemanticBadgeTone;
  evidenceState: string;
  evidenceTone: SemanticBadgeTone;
  bannerNote?: string;
}

export const FOUR_DIM_PRESETS: Record<FourDimScenarioPresetId, FourDimStateSnapshot> = {
  normal: {
    preset: 'normal',
    uiState: 'Loaded / Interactive',
    uiTone: 'success',
    domainState: 'Active · Lease Valid',
    domainTone: 'info',
    readinessState: 'Ready (14/15 Capabilities)',
    readinessTone: 'success',
    evidenceState: 'REA-MẮT Verified (Fresh)',
    evidenceTone: 'success',
  },
  loading: {
    preset: 'loading',
    uiState: 'Loading / Streaming...',
    uiTone: 'info',
    domainState: 'Planning / Collecting',
    domainTone: 'info',
    readinessState: 'Checking Preflight...',
    readinessTone: 'neutral',
    evidenceState: 'Pending Eye Snapshot',
    evidenceTone: 'neutral',
    bannerNote: 'Đang đồng bộ dữ liệu thực thi và kiểm tra lease trên Browser Gateway...',
  },
  empty: {
    preset: 'empty',
    uiState: 'Empty Workspace',
    uiTone: 'neutral',
    domainState: 'Idle · No Active Run',
    domainTone: 'neutral',
    readinessState: 'Ready',
    readinessTone: 'success',
    evidenceState: 'No Evidence Captured',
    evidenceTone: 'neutral',
    bannerNote: 'Chưa có dữ liệu trong bộ lọc hoặc dự án hiện tại. Hãy khởi tạo từ mẫu KANS 377.',
  },
  error: {
    preset: 'error',
    uiState: 'Error / Exception',
    uiTone: 'error',
    domainState: 'FAILED_BEFORE_POST',
    domainTone: 'error',
    readinessState: 'Degraded (Tab #13029 Crash)',
    readinessTone: 'error',
    evidenceState: 'Error Receipt Logged',
    evidenceTone: 'error',
    bannerNote: 'Lỗi xác thực Actor hoặc mất tab trước khi chạm Write Gate. Không có side-effect bên ngoài.',
  },
  partial: {
    preset: 'partial',
    uiState: 'Loaded with Warnings',
    uiTone: 'warning',
    domainState: 'PARTIAL (2/5 Full · 3 Audio-only)',
    domainTone: 'warning',
    readinessState: 'Partial (Sherpa STT Missing)',
    readinessTone: 'warning',
    evidenceState: 'Partial Evidence (Level 1/2 Mix)',
    evidenceTone: 'warning',
    bannerNote: 'Kết quả ĐẠT MỘT PHẦN: 2 video phân tích đủ hình+tiếng, 3 video chỉ có luồng audio. Không tự nâng lên Hoàn tất.',
  },
  blocked: {
    preset: 'blocked',
    uiState: 'Action Blocked',
    uiTone: 'blocked',
    domainState: 'BLOCKED · BYPASS_DENIED',
    domainTone: 'blocked',
    readinessState: 'Policy / Dependency Blocked',
    readinessTone: 'blocked',
    evidenceState: 'Rejected Unverified Snapshot',
    evidenceTone: 'blocked',
    bannerNote: 'Bị chặn bởi cổng an toàn: Thiếu phê duyệt Write Gate hoặc cố gọi thao tác trình duyệt ngoài Gateway.',
  },
  unknown_effect: {
    preset: 'unknown_effect',
    uiState: 'Reconcile Required',
    uiTone: 'unknown',
    domainState: 'UNKNOWN AFTER SUBMIT',
    domainTone: 'unknown',
    readinessState: 'Replay Locked (Fail-closed)',
    readinessTone: 'approval',
    evidenceState: 'Receipt Missing · Needs Eye Read',
    evidenceTone: 'unknown',
    bannerNote: 'Mất kết nối ngay sau khi bấm Post trên Threads @kemkhongta. Giữ nguyên UNKNOWN chờ đối soát REA-MẮT, CẤM tự động đăng lại!',
  },
  stale_evidence: {
    preset: 'stale_evidence',
    uiState: 'Stale Data Warning',
    uiTone: 'warning',
    domainState: 'Awaiting Re-verification',
    domainTone: 'approval',
    readinessState: 'Ready',
    readinessTone: 'success',
    evidenceState: 'Stale Evidence (> 15m · Epoch Mismatch)',
    evidenceTone: 'warning',
    bannerNote: 'Bằng chứng REA-MẮT đã cũ (khác Execution Epoch). Bắt buộc đọc lại tab trước khi phê duyệt ghi.',
  },
  offline_reconnecting: {
    preset: 'offline_reconnecting',
    uiState: 'Offline / Reconnecting',
    uiTone: 'warning',
    domainState: 'Worker Lease Paused',
    domainTone: 'neutral',
    readinessState: 'Bridge 127.0.0.1:18767 Reconnecting',
    readinessTone: 'warning',
    evidenceState: 'Cached Local Journal',
    evidenceTone: 'neutral',
    bannerNote: 'Mất kết nối tạm thời tới Local Runtime Bridge. Các lệnh ghi mới bị khóa cho tới khi nối lại.',
  },
  revision_conflict: {
    preset: 'revision_conflict',
    uiState: 'Conflict Detected',
    uiTone: 'error',
    domainState: 'REVISION_MISMATCH (rev-3 vs rev-4)',
    domainTone: 'error',
    readinessState: 'Write Gate Locked',
    readinessTone: 'approval',
    evidenceState: 'SHA-256 Fingerprint Drift',
    evidenceTone: 'error',
    bannerNote: 'Phát hiện xung đột phiên bản: Caption hoặc Video Artifact đã thay đổi sau khi cấp Approval. Cần cấp lại.',
  },
  cancel_requested: {
    preset: 'cancel_requested',
    uiState: 'Stopping (Phase 1/2)',
    uiTone: 'approval',
    domainState: 'CANCEL_REQUESTED → Waiting Worker Ack',
    domainTone: 'warning',
    readinessState: 'Draining Current Step',
    readinessTone: 'info',
    evidenceState: 'Checkpointing Journal',
    evidenceTone: 'info',
    bannerNote: 'Đã gửi tín hiệu dừng 2 pha (Request Stop). Đang chờ Worker hoàn tất bước an toàn và giải phóng Lease.',
  },
};

export type MaturityLevelId =
  | 'Designed'
  | 'Prototype Interactive'
  | 'Contract Mapped'
  | 'Integrated'
  | 'Verified'
  | 'Accepted';

export type TrackId = 'Track A' | 'Track B' | 'Track C';

export type SidebarMode = 'expanded' | 'compact' | 'hidden';

export type OwnershipStatus =
  | 'agent_owns_execution'
  | 'takeover_requested'
  | 'human_owns_resource'
  | 'return_requested'
  | 'ownership_acknowledged';

export type StopPhaseStatus = 'running' | 'cancel_requested' | 'worker_stopped';

/* ============================================================================
   2. DOMAIN ENTITY INTERFACES (FULL KANS 377 SCENARIO)
   ============================================================================ */

export interface ScenarioProject {
  id: string;
  title: string;
  code: string;
  status: 'active' | 'draft' | 'archived';
  summary: string;
  updatedAt: string;
  moduleColor: ModuleColorId;
  stats: {
    researchSessions: number;
    mediaAssets: number;
    studioProjects: number;
    publications: number;
    activeTasks: number;
    pendingApprovals: number;
  };
  contextInstructions: string[];
  constraints: string[];
  goals: string[];
  openDecisions: { id: string; question: string; status: 'open' | 'resolved'; answer?: string }[];
  linkedIds: {
    researchIds: string[];
    assetIds: string[];
    analysisIds: string[];
    studioProjectIds: string[];
    publicationIds: string[];
    workflowIds: string[];
    taskIds: string[];
  };
}

export type ExecutionStrategyId =
  | 'reuse_result'
  | 'reuse_skill'
  | 'execute_workflow'
  | 'hybrid'
  | 'exploratory';

export interface ExecutionStrategySpec {
  id: ExecutionStrategyId;
  name: string;
  viName: string;
  badge: string;
  rationale: string;
  preflightReadiness: string;
  estimatedCost: string;
  verificationMethod: string;
  recommended?: boolean;
}

export interface ConversationTimelineItem {
  id: string;
  kind:
    | 'user'
    | 'assistant'
    | 'plan'
    | 'strategy'
    | 'tool_call'
    | 'tool_result'
    | 'evidence'
    | 'approval'
    | 'artifact'
    | 'partial';
  timestamp: string;
  title?: string;
  content: string;
  meta?: string;
  statusTone?: SemanticBadgeTone;
  linkedEntityId?: string;
  linkedRoute?: string;
  strategyId?: ExecutionStrategyId;
}

export interface ScenarioConversation {
  id: string;
  projectId: string;
  title: string;
  updatedAt: string;
  activeStrategyId: ExecutionStrategyId;
  modelName: string;
  attachedAssetIds: string[];
  timeline: ConversationTimelineItem[];
}

export interface TaskStepItem {
  id: string;
  index: number;
  title: string;
  adapter: string;
  status: 'completed' | 'running' | 'partial' | 'awaiting_approval' | 'unknown' | 'failed' | 'queued';
  duration: string;
  evidenceId?: string;
  detail: string;
}

export interface TaskAttemptItem {
  id: string;
  attemptNumber: number;
  epoch: string;
  startedAt: string;
  endedAt?: string;
  status: 'completed' | 'running' | 'partial' | 'awaiting_approval' | 'unknown' | 'failed' | 'cancel_requested';
  workerLease: string;
  steps: TaskStepItem[];
}

export interface TaskExecutionRun {
  id: string;
  runLabel: string;
  strategy: ExecutionStrategyId;
  triggeredBy: string;
  attempts: TaskAttemptItem[];
}

export interface ScenarioTask {
  id: string;
  projectId: string;
  title: string;
  goal: string;
  status:
    | 'running'
    | 'awaiting_approval'
    | 'completed'
    | 'cancel_requested'
    | 'unknown_reconcile'
    | 'partial'
    | 'failed';
  priority: 'high' | 'normal' | 'urgent';
  moduleColor: ModuleColorId;
  progress: number;
  progressLabel: string;
  currentStepLabel: string;
  targetResource: string;
  actorAccount: string;
  createdAt: string;
  updatedAt: string;
  runs: TaskExecutionRun[];
}

export interface ResearchFindingItem {
  id: string;
  epistemicType: 'Observation' | 'Inference' | 'Hypothesis';
  statement: string;
  sourceCitation: string;
  confidenceScore: number;
  observedHeat?: string;
  evidenceConfidence?: string;
  opportunityHypothesis?: string;
  actualOutcome?: string;
}

export interface ScenarioResearchSession {
  id: string;
  projectId: string;
  title: string;
  status: 'completed' | 'running' | 'partial';
  updatedAt: string;
  question: string;
  strategy: string;
  sources: { id: string; platform: string; url: string; author: string; views: string; verified: boolean }[];
  sampling: string;
  comparison: { dimension: string; kolPattern: string; brandPattern: string; takeaway: string }[];
  findings: ResearchFindingItem[];
  counterevidence: string[];
  confidence: string;
  limitations: string[];
  reportSummary: string;
}

export interface ScenarioAsset {
  id: string;
  projectId: string;
  collectionId: string;
  title: string;
  filename: string;
  kind: 'video' | 'audio' | 'document' | 'render_artifact' | 'image';
  duration?: string;
  resolution?: string;
  sizeLabel: string;
  sha256: string;
  status: 'verified' | 'partial' | 'missing_file' | 'draft';
  tags: string[];
  createdAt: string;
  linkedAnalysisId?: string;
  linkedStudioProjectId?: string;
  linkedPublicationId?: string;
  deleteGuardReason?: string;
  previewSummary: string;
}

export interface ScenarioCollection {
  id: string;
  projectId: string;
  title: string;
  description: string;
  assetCount: number;
  updatedAt: string;
}

export interface MediaShotItem {
  id: string;
  shotIndex: number;
  startTime: string;
  endTime: string;
  durationSec: number;
  shotType: string;
  visualDescription: string;
  ocrText: string;
  transcriptSnippet: string;
  audioEnergy: 'High' | 'Medium' | 'Calm';
  epistemicTag: 'observed' | 'derived' | 'residual_unknown';
}

export interface ScenarioMediaAnalysis {
  id: string;
  assetId: string;
  projectId: string;
  title: string;
  verificationLevel: 'Level 2 Verified (Visual + Audio + OCR)' | 'Level 1 Partial (Audio-only)';
  status: 'verified' | 'partial';
  adapterUsed: 'miro/media_intel';
  durationSec: number;
  shotCount: number;
  femaleVoiceRatio: string;
  bpmEstimate: number;
  observedFacts: string[];
  derivedInsights: string[];
  residualUnknowns: string[];
  shots: MediaShotItem[];
  audioStems: { id: string; name: string; status: string; notes: string }[];
}

export type ProductionMethodId =
  | 'kol_footage'
  | 'video_remake'
  | 'ai_video'
  | 'fashion_video'
  | 'ai_short_drama'
  | 'manual_editing'
  | 'batch_production';

export interface StudioStageSpec {
  stageNumber: number;
  id: string;
  title: string;
  status: 'completed' | 'active' | 'pending' | 'needs_approval';
  summary: string;
  deliverableCount: number;
}

export interface StudioTimelineClip {
  id: string;
  track: 'video' | 'audio_voice' | 'audio_bgm' | 'subtitle' | 'overlay';
  label: string;
  startSec: number;
  durationSec: number;
  sourceAssetId?: string;
  color: string;
  locked?: boolean;
}

export interface ScenarioStudioProject {
  id: string;
  projectId: string;
  title: string;
  productionMethod: ProductionMethodId;
  activeStageNumber: number;
  revision: string;
  fingerprint: string;
  aspectRatio: '9:16 (1080x1920)';
  targetDurationSec: number;
  status: 'in_production' | 'ready_for_export' | 'exported';
  stages: StudioStageSpec[];
  creativeAngles: { id: string; name: string; hook: string; targetPersona: string; selected: boolean }[];
  scriptVariants: { id: string; name: string; duration: string; hookLine: string; bodyOutline: string; cta: string; approved: boolean }[];
  references: { id: string; kind: 'character' | 'product' | 'outfit' | 'scene'; title: string; note: string; locked: boolean }[];
  shotMappings: { shotNumber: number; timecode: string; visualPrompt: string; voiceover: string; overlayText: string; sourceShotId: string }[];
  timelineClips: StudioTimelineClip[];
  renderQueue: { id: string; version: string; resolution: string; status: 'completed' | 'rendering' | 'queued'; sha256: string; outputAssetId?: string }[];
}

export interface ScenarioPublication {
  id: string;
  projectId: string;
  studioProjectId: string;
  assetId: string;
  title: string;
  platform: 'Threads' | 'TikTok' | 'Facebook' | 'YouTube';
  account: string;
  profileId: string;
  caption: string;
  visibility: 'Public' | 'Followers' | 'Unlisted';
  status: 'UNKNOWN' | 'Awaiting Approval' | 'Verified' | 'PARTIAL' | 'Draft';
  revision: string;
  fingerprint: string;
  receiptUrl?: string;
  postId?: string;
  eyeTag6?: string;
  submittedAt?: string;
  reconcileNote: string;
  attempts: { id: string; timestamp: string; action: string; outcome: string; eyeEvidenceId?: string }[];
}

export interface ScenarioApproval {
  id: string;
  projectId: string;
  taskId: string;
  publicationId?: string;
  title: string;
  actionType: 'write_via_adapter (Post)' | 'require_generation_approval (VLM/Remake)' | 'desktop_window_write';
  status: 'pending' | 'approved' | 'rejected' | 'revoked';
  scope: string;
  account: string;
  profileLease: string;
  revision: string;
  fingerprint: string;
  expiry: string;
  expectedEffects: string[];
  readinessCheck: { actorVerified: boolean; tabFresh: boolean; noDuplicateJournal: boolean; gatewayOnline: boolean };
  requestedAt: string;
  resolvedAt?: string;
}

export interface WorkflowNodeSpec {
  id: string;
  stepNumber: number;
  title: string;
  kind: 'trigger' | 'rea_eye_read' | 'media_intel' | 'llm_synthesis' | 'approval_gate' | 'adapter_write' | 'reconcile';
  inputSchema: string;
  outputSchema: string;
  status: 'valid' | 'warning' | 'running';
  adapterName: string;
}

export interface ScenarioWorkflow {
  id: string;
  projectId: string;
  title: string;
  version: string;
  maturity: 'Validated' | 'Candidate (C04 History)' | 'Candidate (C05 Demo)' | 'Draft';
  status: 'active' | 'candidate' | 'paused';
  description: string;
  scheduleCron?: string;
  nodes: WorkflowNodeSpec[];
  runs: { id: string; version: string; startedAt: string; duration: string; status: 'completed' | 'partial' | 'unknown'; summary: string }[];
}

export interface ScenarioDayPlanSlot {
  id: string;
  projectId: string;
  timeSlot: string;
  platform: 'Threads' | 'TikTok' | 'Facebook' | 'YouTube';
  account: string;
  title: string;
  status: 'Verified' | 'Pending' | 'Deferred' | 'Unknown Needs Reconcile' | 'Missed';
  linkedPublicationId?: string;
  linkedTaskId?: string;
  note: string;
}

export interface EyeRecordItem {
  id: string;
  author: string;
  tag: string;
  url: string;
  post_id: string;
  has_video: boolean;
  text: string;
  capturedAt: string;
  tabId: string;
  fresh: boolean;
}

export interface ScenarioBrowserProfile {
  id: string;
  name: string;
  chromeDir: string;
  status: 'Connected via REA-MẮT Gateway' | 'Standby' | 'Human Takeover';
  leaseOwner: string;
  bridgePort: number;
  activeTabId: string;
  tabs: {
    id: string;
    platform: string;
    title: string;
    url: string;
    actorAccount: string;
    actorVerified: boolean;
    lastEyeScan: string;
  }[];
  eyeRecords: EyeRecordItem[];
}

export interface ScenarioDesktopWindow {
  id: string;
  appTitle: string;
  processName: string;
  hwnd: string;
  executionEpoch: string;
  ownershipState: OwnershipStatus;
  status: 'Observed' | 'Active Lease' | 'Human Override';
  lastReceipt: string;
}

export interface ScenarioDemonstration {
  id: string;
  title: string;
  sourceEnv: 'Browser + CapCut Desktop';
  capturedAt: string;
  stepCount: number;
  extractedCandidateWorkflowId: string;
  confidence: string;
  summary: string;
}

export interface ScenarioSkillOrKnowledge {
  id: string;
  title: string;
  kind: 'Knowledge' | 'Evidence' | 'Experience' | 'Candidate Skill' | 'Validated Capability';
  maturityTier: 1 | 2 | 3 | 4 | 5;
  scope: string;
  provenance: string;
  contradictoryEvidence: string;
  staleness: 'Fresh (< 24h)' | 'Review Needed (14d)' | 'Stale';
  applicability: string;
  failureConditions: string;
  validationCasesPassed: string;
  version: string;
  rollbackVersion: string;
  summary: string;
}

export interface ScenarioCapabilityGroup {
  id: string;
  code: string;
  title: string;
  category: string;
  status: 'Available' | 'Conditional' | 'Partial' | 'Blocked' | 'Unverified' | 'Planned';
  adapterPath: string;
  doctorCheck: string;
  gapNote?: string;
}

export interface ScenarioCompositeCapability {
  code: string; // C01..C13
  title: string;
  status: 'Verified' | 'Prototype Interactive' | 'Partial' | 'Conditional';
  involvedModules: string[];
  description: string;
  kans377Evidence: string;
}

/* ============================================================================
   3. INITIAL SEED DATA — "CHIẾN DỊCH KANS 377"
   ============================================================================ */

export const INITIAL_EXECUTION_STRATEGIES: ExecutionStrategySpec[] = [
  {
    id: 'reuse_result',
    name: 'Reuse Existing Results',
    viName: '1. Tái sử dụng kết quả & bằng chứng có sẵn',
    badge: 'Tức thì · Demo local',
    rationale: 'Dùng lại dữ liệu demo local đã lưu (biên bản REA-MẮT và phân tích mẫu KANS 377 trong kho SHA-256 demo). Không chạy bước live.',
    preflightReadiness: 'Chưa kiểm tra với BE — demo local',
    estimatedCost: 'Chưa có ước tính (chờ Backend Strategy Engine)',
    verificationMethod: 'Đối chiếu mã băm SHA-256 demo & Epoch demo',
  },
  {
    id: 'reuse_skill',
    name: 'Reuse Validated Skills',
    viName: '2. Chạy kỹ năng đã kiểm chứng (Validated Skill)',
    badge: 'Chuẩn hóa · An toàn',
    rationale: 'Áp dụng kỹ năng demo "Phân tách Hook Khoa học Da liễu KANS 377 v2.4". Mức validated là nhãn demo, chưa có BE xác nhận.',
    preflightReadiness: 'Chưa kiểm tra với BE — demo local',
    estimatedCost: 'Chưa có ước tính (chờ Backend Strategy Engine)',
    verificationMethod: 'Schema Validator + Epistemic Tagging E02 (demo)',
  },
  {
    id: 'execute_workflow',
    name: 'Execute Existing Workflow',
    viName: '3. Thực thi Workflow định sẵn (DAG)',
    badge: '7 Nodes · Có cổng duyệt',
    rationale: 'Chạy workflow demo "wf-kans-daily-radar" (trinh sát → cắt cảnh → soạn bài → Write Gate). Cần BE online + tab Bridge LIVE mới chạy bước live thật.',
    preflightReadiness: 'Kiểm tra thật qua GET /health + GET /tasks/runtime/status',
    estimatedCost: 'Chưa có ước tính (chờ Backend Strategy Engine)',
    verificationMethod: 'REA-MẮT Receipt + Journal Reconcile (khi có BE)',
  },
  {
    id: 'hybrid',
    name: 'Hybrid Execution (Reuse + Live Step)',
    viName: '4. Kết hợp tái sử dụng & thực thi bước thiếu (Khuyên dùng)',
    badge: 'Khuyên dùng · Tối ưu',
    rationale: 'Tái sử dụng dữ liệu demo local, chỉ chạy bổ sung bước đối soát live khi BE online và Bridge có tab LIVE (kiểm tra thật, không hardcode ID demo).',
    preflightReadiness: 'Kiểm tra thật: BE online + tab Bridge LIVE',
    estimatedCost: 'Chưa có ước tính (chờ Backend Strategy Engine)',
    verificationMethod: 'Cross-check Evidence ID + Live Actor Verify (khi có BE)',
    recommended: true,
  },
  {
    id: 'exploratory',
    name: 'Exploratory Execution',
    viName: '5. Trinh sát mở & thử nghiệm có giám sát',
    badge: 'Cần giám sát Live',
    rationale: 'Dò tìm mẫu KANS 377 mới qua REA-MẮT Read-only và trích xuất Candidate Workflow mới. Chỉ chạy khi có lease Bridge thật.',
    preflightReadiness: 'Cần BE online + lease tab Bridge LIVE (kiểm tra thật)',
    estimatedCost: 'Chưa có ước tính (chờ Backend Strategy Engine)',
    verificationMethod: 'Human Review + Candidate Sandbox Gate',
  },
];

const INITIAL_PROJECTS: ScenarioProject[] = [
  {
    id: 'proj-kans-377',
    title: 'Chiến dịch KANS 377 — Serum Dưỡng Trắng & Phục Hồi',
    code: 'KANS-377',
    status: 'active',
    summary:
      'Nghiên cứu 15 video KOL TikTok/Douyin, phân tích cấu trúc shot khoa học da liễu (Niacinamide + Tranexamic Acid + 377), sản xuất video review 9:16 và xuất bản an toàn lên Threads @kemkhongta, TikTok @haodaojrk5, Facebook.',
    updatedAt: 'Vừa xong · Hôm nay 14:45',
    moduleColor: 'pink',
    stats: {
      researchSessions: 6,
      mediaAssets: 8,
      studioProjects: 2,
      publications: 4,
      activeTasks: 2,
      pendingApprovals: 1,
    },
    contextInstructions: [
      'Luôn nhấn mạnh bộ 3 hoạt chất Phenylethyl Resorcinol (377) + Niacinamide + Tranexamic Acid với bằng chứng quan sát được từ bao bì và bảng thành phần.',
      'Tách bạch rõ Observation (từ REA-MẮT & Media Intel) với Hypothesis (giả thuyết chuyển đổi); tuyệt đối không bịa số liệu doanh thu.',
      'Mọi thao tác đăng lên Threads @kemkhongta và TikTok @haodaojrk5 bắt buộc qua Browser Gateway (Profile 20) kèm verify_actor và cổng phê duyệt fingerprint.',
    ],
    constraints: [
      'CẤM tự động replay khi trạng thái sau submit là UNKNOWN (phải chạy Reconcile read-only trước).',
      'CẤM gọi VLM hoặc AI Video Remake trả phí khi chưa có require_generation_approval.',
      'Không đưa tuyên bố y khoa quá mức (trị nám vĩnh viễn); giữ giọng văn reviewer khoa học, trung thực.',
    ],
    goals: [
      'Hoàn thành bộ báo cáo đối chiếu 15 video KOL vs Brand Showcase cho dòng KANS 377.',
      'Xuất bản 3 biến thể video ngắn (45s–60s) đạt chuẩn Level 2 Verified.',
      'Đóng gói quy trình thành Validated Workflow chạy định kỳ mỗi 08:30 sáng.',
    ],
    openDecisions: [
      {
        id: 'dec-01',
        question: 'Chọn góc mở đầu (Hook 3s đầu) nào cho lô đăng tối nay trên @haodaojrk5?',
        status: 'resolved',
        answer: 'Chọn Góc 2: So sánh trực quan kết cấu chất kem & bảng thành phần 377 dưới ánh sáng thật.',
      },
      {
        id: 'dec-02',
        question: 'Xử lý 3 video mẫu chỉ thu được luồng audio-only (thiếu Sherpa STT local)?',
        status: 'open',
        answer: 'Giữ nhãn PARTIAL trong báo cáo, không suy diễn lời thoại cho đến khi cài gói STT.',
      },
    ],
    linkedIds: {
      researchIds: ['res-kans-kol', 'res-competitor-serum'],
      assetIds: ['ast-kans-kol-01', 'ast-kans-kol-02', 'ast-kans-script-doc', 'ast-kans-render-v2', 'ast-missing-raw-05'],
      analysisIds: ['ana-kans-01', 'ana-kans-02'],
      studioProjectIds: ['stu-kans-review-01', 'stu-kans-drama-02'],
      publicationIds: ['pub-kans-threads-01', 'pub-kans-tiktok-02', 'pub-kans-fb-03', 'pub-kans-batch-04'],
      workflowIds: ['wf-kans-daily-radar', 'wf-candidate-threads'],
      taskIds: ['task-kans-crawl-01', 'task-kans-pub-02', 'task-kans-analyze-03', 'task-threads-post-04', 'task-kans-partial-05', 'task-kans-stop-06'],
    },
  },
  {
    id: 'proj-aio-launch',
    title: 'Tự động hóa kênh TikTok & Threads Giáo dục',
    code: 'AIO-EDU',
    status: 'active',
    summary: 'Xây dựng chuỗi bài giảng ngắn 60s tự động trích xuất từ kho học liệu, kiểm chứng phụ đề song ngữ và lên lịch Day-plan.',
    updatedAt: 'Hôm qua · 18:20',
    moduleColor: 'lavender',
    stats: {
      researchSessions: 3,
      mediaAssets: 12,
      studioProjects: 1,
      publications: 5,
      activeTasks: 0,
      pendingApprovals: 0,
    },
    contextInstructions: ['Giữ phong cách sư phạm ấm áp, rõ ràng, ví dụ thực tế.'],
    constraints: ['Kiểm tra chính tả tiếng Việt & IPA trước khi render.'],
    goals: ['Duy trì 2 bài/ngày trên Threads với tỷ lệ lưu bài > 5%.'],
    openDecisions: [],
    linkedIds: {
      researchIds: ['res-kans-kol'],
      assetIds: ['ast-kans-script-doc'],
      analysisIds: ['ana-kans-01'],
      studioProjectIds: ['stu-kans-review-01'],
      publicationIds: ['pub-kans-fb-03'],
      workflowIds: ['wf-kans-daily-radar'],
      taskIds: ['task-kans-analyze-03'],
    },
  },
  {
    id: 'proj-summer-fashion',
    title: 'Lookbook Thời trang Hè & AI Short Drama',
    code: 'FASH-26',
    status: 'draft',
    summary: 'Thử nghiệm phương pháp sản xuất Fashion Video & AI Short Drama 5 tập có khóa đồng nhất nhân vật (Character Consistency Lock).',
    updatedAt: '3 ngày trước',
    moduleColor: 'apricot',
    stats: {
      researchSessions: 1,
      mediaAssets: 4,
      studioProjects: 1,
      publications: 0,
      activeTasks: 0,
      pendingApprovals: 0,
    },
    contextInstructions: ['Khóa bảng màu pastel nắng ấm và trang phục linen xuyên suốt 12 cảnh.'],
    constraints: ['Mọi bước sinh video AI đều phải qua cổng duyệt ngân sách.'],
    goals: ['Hoàn thiện 1 tập pilot 90 giây.'],
    openDecisions: [],
    linkedIds: {
      researchIds: [],
      assetIds: ['ast-kans-kol-02'],
      analysisIds: [],
      studioProjectIds: ['stu-kans-drama-02'],
      publicationIds: [],
      workflowIds: [],
      taskIds: [],
    },
  },
];

const INITIAL_CONVERSATIONS: ScenarioConversation[] = [
  {
    id: 'conv-kans-main',
    projectId: 'proj-kans-377',
    title: 'Điều phối chiến dịch KANS 377: Trinh sát → Dựng video → Xuất bản',
    updatedAt: '14:42 hôm nay',
    activeStrategyId: 'hybrid',
    modelName: 'Miro Core · Plan-Act v3',
    attachedAssetIds: ['ast-kans-kol-01', 'ast-kans-script-doc', 'ast-kans-render-v2'],
    timeline: [
      {
        id: 'tl-01',
        kind: 'user',
        timestamp: '14:20',
        content:
          'Hãy tổng hợp kết quả trinh sát 15 video KANS 377 trên Profile 20, dùng phân tích shot của video @kans.official.vn để hoàn thiện bản dựng v2 và chuẩn bị đăng lên Threads @kemkhongta cùng TikTok @haodaojrk5.',
      },
      {
        id: 'tl-02',
        kind: 'strategy',
        timestamp: '14:20',
        title: 'Đã chọn Chiến lược Thực thi Kết hợp (Hybrid Execution)',
        content:
          'Tái sử dụng dữ liệu demo local KANS 377 (biên bản REA-MẮT + phân tích Level 2 mẫu). Các bước live (đối soát tab Threads, gói xuất bản Fingerprint) chỉ chạy khi BE xác nhận availability thật — xem banner runtime phía trên.',
        meta: 'Strategy: hybrid · Preflight: kiểm tra thật qua BE',
        statusTone: 'info',
        strategyId: 'hybrid',
      },
      {
        id: 'tl-03',
        kind: 'plan',
        timestamp: '14:21',
        title: 'Kế hoạch thực thi 4 bước (Plan-Act Loop)',
        content:
          '1. Đọc kho Evidence KANS 377 (5/5 records) → 2. Ánh xạ 19 shots vào kịch bản Góc Khoa học Da liễu → 3. Kiểm tra đối soát bài đăng UNKNOWN trên Threads @kemkhongta → 4. Đệ trình Cổng duyệt Write Gate cho TikTok @haodaojrk5.',
        meta: '3/4 bước hoàn tất · 1 chờ duyệt',
        statusTone: 'info',
        linkedEntityId: 'task-kans-pub-02',
        linkedRoute: '/tasks',
      },
      {
        id: 'tl-04',
        kind: 'tool_call',
        timestamp: '14:22',
        title: 'read_via_eye (Browser Gateway · Profile 20)',
        content: 'Đọc danh sách eye-records từ tab TikTok Search & Threads @kemkhongta (Read-only, locator post_id-first, tag 6 số).',
        meta: 'Gateway: 127.0.0.1:18767 · Tab #13029',
        statusTone: 'info',
      },
      {
        id: 'tl-05',
        kind: 'evidence',
        timestamp: '14:23',
        title: 'Bằng chứng REA-MẮT & Media Intel đã xác minh',
        content:
          'OBSERVED: Video 7711654770578083093 dài 106s, 19 shots, giọng nữ 68.7%. DERIVED: Cấu trúc mở đầu cận cảnh giọt serum + bảng thành phần 377 giữ chân người xem tốt nhất. RESIDUAL UNKNOWN: 3/5 video phụ chỉ có luồng audio-only.',
        meta: 'Provenance: rea-eye · sha256:8f9a…21c',
        statusTone: 'success',
        linkedEntityId: 'ana-kans-01',
        linkedRoute: '/media-intelligence/analyses/ana-kans-01',
      },
      {
        id: 'tl-06',
        kind: 'partial',
        timestamp: '14:26',
        title: 'Cảnh báo kết quả PARTIAL trên lô phân tích phụ',
        content:
          '2/5 video có đủ Visual + Audio + OCR (Level 2). 3/5 video chỉ đọc được luồng Audio (Level 1) do thiếu gói Sherpa ONNX STT cục bộ. Đã gắn nhãn PARTIAL, không suy diễn lời thoại.',
        meta: 'Epistemic Honesty E02 · PARTIAL',
        statusTone: 'warning',
        linkedEntityId: 'ana-kans-02',
        linkedRoute: '/media-intelligence',
      },
      {
        id: 'tl-07',
        kind: 'artifact',
        timestamp: '14:35',
        title: 'Artifact hoàn tất: KANS_377_Scientific_Review_v2.mp4',
        content:
          'Đã xuất bản dựng 9:16 (1080x1920, 48 giây, phụ đề song ngữ + lớp phủ hoạt chất 377) và đăng ký vào Thư viện với mã băm sha256:8f9a4c21c.',
        meta: 'MP4 · 42.8 MB · rev-4',
        statusTone: 'success',
        linkedEntityId: 'ast-kans-render-v2',
        linkedRoute: '/library/assets/ast-kans-render-v2',
      },
      {
        id: 'tl-08',
        kind: 'approval',
        timestamp: '14:40',
        title: 'Cổng duyệt thao tác Ghi (Write Gate): Đăng TikTok @haodaojrk5',
        content:
          'Yêu cầu xác nhận Fingerprint sha256:8f9a…21c & Revision rev-4 trước khi gọi write_via_adapter trên Profile 20.',
        meta: 'Approval ID: appr-kans-tiktok-01 · PENDING',
        statusTone: 'approval',
        linkedEntityId: 'appr-kans-tiktok-01',
        linkedRoute: '/approvals',
      },
    ],
  },
  {
    id: 'conv-kans-reconcile',
    projectId: 'proj-kans-377',
    title: 'Đối soát sự cố UNKNOWN sau khi đăng Threads @kemkhongta',
    updatedAt: '13:50 hôm nay',
    activeStrategyId: 'reuse_result',
    modelName: 'Miro Core · Safety Guard',
    attachedAssetIds: ['ast-kans-render-v2'],
    timeline: [
      {
        id: 'tl-r1',
        kind: 'assistant',
        timestamp: '13:45',
        title: 'Phát hiện trạng thái UNKNOWN sau submit',
        content:
          'Lần đăng `pub-kans-threads-01` lên Threads `@kemkhongta` bị mất kết nối WebSocket ở giây thứ 4 sau khi click Post. Hệ thống đã khóa tự động replay để chống đăng trùng.',
        meta: 'Rule: No Auto-Replay on UNKNOWN',
        statusTone: 'unknown',
        linkedEntityId: 'pub-kans-threads-01',
        linkedRoute: '/publishing/pub-kans-threads-01',
      },
    ],
  },
  {
    id: 'conv-aio- curriculum',
    projectId: 'proj-aio-launch',
    title: 'Thiết kế luồng tự động hóa 30 video từ vựng AIO English',
    updatedAt: 'Hôm qua',
    activeStrategyId: 'execute_workflow',
    modelName: 'Miro Core · Workflow Planner',
    attachedAssetIds: ['ast-kans-script-doc'],
    timeline: [
      {
        id: 'tl-a1',
        kind: 'user',
        timestamp: 'Hôm qua',
        content: 'Tạo lịch đăng 2 khung giờ 12:10 và 21:00 mỗi ngày cho kênh Threads giáo dục.',
      },
    ],
  },
];

const INITIAL_TASKS: ScenarioTask[] = [
  {
    id: 'task-kans-crawl-01',
    projectId: 'proj-kans-377',
    title: 'Trinh sát & Thu thập 15 Video KOL KANS 377 trên Profile 20',
    goal: 'Đọc eye-records qua Browser Gateway trên TikTok & Douyin, trích xuất metadata và tải 5 video tiêu biểu về kho.',
    status: 'running',
    priority: 'high',
    moduleColor: 'blue',
    progress: 72,
    progressLabel: '11/15 video · Đang đọc REA-MẮT',
    currentStepLabel: 'Bước 3/4: Thu thập eye-record tag 6 số trên tab #13029',
    targetResource: 'Chrome Profile 20 · Tab #13029',
    actorAccount: '@haodaojrk5',
    createdAt: 'Hôm nay 14:10',
    updatedAt: 'Vừa xong',
    runs: [
      {
        id: 'run-crawl-1',
        runLabel: 'Run #1 (Hybrid Strategy)',
        strategy: 'hybrid',
        triggeredBy: 'Operator via AI Workspace',
        attempts: [
          {
            id: 'att-crawl-1',
            attemptNumber: 1,
            epoch: 'epoch-20261128-04',
            startedAt: '14:10:05',
            status: 'running',
            workerLease: 'lease-p20-13029',
            steps: [
              {
                id: 'st-c1',
                index: 1,
                title: 'Kiểm tra kết nối Browser Gateway & Allowlist Origin',
                adapter: 'miro/browser/gateway.py',
                status: 'completed',
                duration: '0.8s',
                evidenceId: 'ev-eye-01',
                detail: 'Origin tiktok.com hợp lệ, Profile 20 đang mở sẵn.',
              },
              {
                id: 'st-c2',
                index: 2,
                title: 'Xác minh tài khoản đang đứng (verify_actor)',
                adapter: 'miro/eye/tiktok_collector.py',
                status: 'completed',
                duration: '1.4s',
                evidenceId: 'ev-eye-02',
                detail: 'Actor khớp @haodaojrk5.',
              },
              {
                id: 'st-c3',
                index: 3,
                title: 'Quét danh sách video tìm kiếm "KANS 377 serum"',
                adapter: 'read_via_eye',
                status: 'running',
                duration: '18.2s',
                evidenceId: 'ev-eye-03',
                detail: 'Đã thu thập 11/15 eye-records có post_id & tag 6 số.',
              },
              {
                id: 'st-c4',
                index: 4,
                title: 'Lưu biên bản vào Research Session res-kans-kol',
                adapter: 'miro/research/store.py',
                status: 'queued',
                duration: '-',
                detail: 'Chờ bước 3 hoàn tất.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'task-kans-pub-02',
    projectId: 'proj-kans-377',
    title: 'Xuất bản Video Review KANS 377 v2 lên TikTok @haodaojrk5',
    goal: 'Kiểm tra preflight, dừng ở Cổng duyệt Write Gate chờ xác nhận Fingerprint sha256:8f9a…21c rồi mới bấm Post.',
    status: 'awaiting_approval',
    priority: 'urgent',
    moduleColor: 'pink',
    progress: 65,
    progressLabel: 'Chờ duyệt Write Gate (Bước 3/4)',
    currentStepLabel: 'Dừng tại Cổng duyệt: appr-kans-tiktok-01 (rev-4)',
    targetResource: 'TikTok Studio · Profile 20',
    actorAccount: '@haodaojrk5',
    createdAt: 'Hôm nay 14:36',
    updatedAt: '2 phút trước',
    runs: [
      {
        id: 'run-pub-1',
        runLabel: 'Run #1 (Safe Publishing Flow)',
        strategy: 'execute_workflow',
        triggeredBy: 'Publishing Handoff (Studio Stage 09)',
        attempts: [
          {
            id: 'att-pub-1',
            attemptNumber: 1,
            epoch: 'epoch-20261128-05',
            startedAt: '14:36:12',
            status: 'awaiting_approval',
            workerLease: 'lease-p20-tiktok',
            steps: [
              {
                id: 'st-p1',
                index: 1,
                title: 'Kiểm tra Journal chống đăng trùng & SHA-256 Artifact',
                adapter: 'miro/publishing/guard.py',
                status: 'completed',
                duration: '0.5s',
                detail: 'Chưa có bài đăng trùng cho sha256:8f9a4c21c.',
              },
              {
                id: 'st-p2',
                index: 2,
                title: 'Mắt đọc (REA-MẮT): Xác minh tab TikTok Studio & Actor @haodaojrk5',
                adapter: 'read_via_eye',
                status: 'completed',
                duration: '2.1s',
                evidenceId: 'ev-eye-04',
                detail: 'Tab tươi (vừa quét 40s trước), đúng tài khoản @haodaojrk5.',
              },
              {
                id: 'st-p3',
                index: 3,
                title: 'Cổng duyệt thao tác Ghi (Write Approval Gate)',
                adapter: 'write_via_adapter',
                status: 'awaiting_approval',
                duration: 'Đang chờ',
                detail: 'Chờ người dùng phê duyệt appr-kans-tiktok-01 (rev-4).',
              },
              {
                id: 'st-p4',
                index: 4,
                title: 'Mắt đọc lại biên nhận (Receipt Verification)',
                adapter: 'read_via_eye',
                status: 'queued',
                duration: '-',
                detail: 'Sẽ chạy ngay sau khi submit để lấy URL & post_id thật.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'task-threads-post-04',
    projectId: 'proj-kans-377',
    title: 'Đăng bài mở màn KANS 377 lên Threads @kemkhongta',
    goal: 'Đăng video ngắn 48s kèm chuỗi bình luận phân tích hoạt chất 377 lên Threads.',
    status: 'unknown_reconcile',
    priority: 'urgent',
    moduleColor: 'apricot',
    progress: 85,
    progressLabel: 'UNKNOWN sau submit · Cần đối soát',
    currentStepLabel: 'Mất kết nối sau click Post — Khóa Replay, chờ Reconcile',
    targetResource: 'Threads · Profile 20 (@kemkhongta)',
    actorAccount: '@kemkhongta',
    createdAt: 'Hôm nay 13:40',
    updatedAt: '13:45',
    runs: [
      {
        id: 'run-thr-1',
        runLabel: 'Run #1 (Day-plan Slot 13:40)',
        strategy: 'execute_workflow',
        triggeredBy: 'Schedule Day-plan',
        attempts: [
          {
            id: 'att-thr-1',
            attemptNumber: 1,
            epoch: 'epoch-20261128-02',
            startedAt: '13:40:00',
            endedAt: '13:44:52',
            status: 'unknown',
            workerLease: 'lease-p20-threads',
            steps: [
              {
                id: 'st-t1',
                index: 1,
                title: 'Xác minh Actor @kemkhongta & Phê duyệt rev-2',
                adapter: 'read_via_eye',
                status: 'completed',
                duration: '1.9s',
                detail: 'Đạt chuẩn.',
              },
              {
                id: 'st-t2',
                index: 2,
                title: 'Điền caption, đính kèm video và bấm nút Đăng (Post)',
                adapter: 'miro/adapters/threads_adapter.py',
                status: 'unknown',
                duration: '14.0s',
                detail: 'Đã gửi sự kiện click Post nhưng tab đóng băng trước khi nhận phản hồi mạng.',
              },
              {
                id: 'st-t3',
                index: 3,
                title: 'Đối soát biên nhận qua REA-MẮT (Reconcile)',
                adapter: 'read_via_eye',
                status: 'unknown',
                duration: 'Chờ lệnh',
                detail: 'Bấm "Chạy Đối soát REA-MẮT" để kiểm tra trang cá nhân @kemkhongta.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'task-kans-partial-05',
    projectId: 'proj-kans-377',
    title: 'Phân tích Media Intelligence lô 5 video KOL KANS 377',
    goal: 'Chạy miro/media_intel cắt cảnh, OCR chữ trên vỏ hộp và tách lời thoại 5 video mẫu.',
    status: 'partial',
    priority: 'normal',
    moduleColor: 'pink',
    progress: 100,
    progressLabel: 'PARTIAL (2/5 Full Visual · 3 Audio-only)',
    currentStepLabel: 'Hoàn tất một phần — Đã ghi nhận giới hạn Residual Unknown',
    targetResource: 'miro/media_intel (Local GPU/CPU)',
    actorAccount: 'Local Worker',
    createdAt: 'Hôm nay 11:15',
    updatedAt: '11:28',
    runs: [
      {
        id: 'run-med-1',
        runLabel: 'Run #1 (Batch Media Analysis)',
        strategy: 'reuse_skill',
        triggeredBy: 'Research Session res-kans-kol',
        attempts: [
          {
            id: 'att-med-1',
            attemptNumber: 1,
            epoch: 'epoch-20261128-01',
            startedAt: '11:15:00',
            endedAt: '11:28:10',
            status: 'partial',
            workerLease: 'lease-media-worker-01',
            steps: [
              {
                id: 'st-m1',
                index: 1,
                title: 'Phân tích Shot & OCR 2 video chính (@kans.official.vn, @matmoithattha)',
                adapter: 'miro/media_intel',
                status: 'completed',
                duration: '42.5s',
                evidenceId: 'ana-kans-01',
                detail: 'Đạt Level 2 Verified: 19 shots + 13 shots, đầy đủ keyframe & OCR.',
              },
              {
                id: 'st-m2',
                index: 2,
                title: 'Phân tích 3 video phụ & trích xuất STT',
                adapter: 'miro/media_intel',
                status: 'partial',
                duration: '19.0s',
                evidenceId: 'ana-kans-02',
                detail: 'Chỉ thu được nhịp âm thanh (Level 1 Audio-only); model Sherpa STT chưa cài đặt.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'task-kans-analyze-03',
    projectId: 'proj-kans-377',
    title: 'Tổng hợp Báo cáo Đối chiếu 15 KOL & Khởi tạo 3 Góc Kịch bản',
    goal: 'Phân tách Observation / Inference / Hypothesis và bàn giao sang Creative Studio.',
    status: 'completed',
    priority: 'normal',
    moduleColor: 'sand',
    progress: 100,
    progressLabel: 'ĐẠT · Đã xác minh (Level 2)',
    currentStepLabel: 'Đã bàn giao sang Creative Studio (stu-kans-review-01)',
    targetResource: 'Research & Studio Bridge',
    actorAccount: 'Miro Core',
    createdAt: 'Hôm nay 10:00',
    updatedAt: '10:35',
    runs: [
      {
        id: 'run-ana-1',
        runLabel: 'Run #1',
        strategy: 'reuse_result',
        triggeredBy: 'Operator',
        attempts: [
          {
            id: 'att-ana-1',
            attemptNumber: 1,
            epoch: 'epoch-20261128-01',
            startedAt: '10:00:00',
            endedAt: '10:35:00',
            status: 'completed',
            workerLease: 'lease-core-01',
            steps: [
              {
                id: 'st-a1',
                index: 1,
                title: 'Kiểm chứng chéo 15 nguồn & gắn nhãn nhận thức E02',
                adapter: 'miro/research/synthesizer.py',
                status: 'completed',
                duration: '12.4s',
                detail: 'Hoàn tất 10 mục báo cáo chuẩn.',
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'task-kans-stop-06',
    projectId: 'proj-kans-377',
    title: 'Thử nghiệm quét mở rộng 50 bình luận đối thủ trên Douyin',
    goal: 'Thu thập thêm bình luận hỏi giá để làm FAQ.',
    status: 'cancel_requested',
    priority: 'normal',
    moduleColor: 'blue',
    progress: 38,
    progressLabel: 'Cancel Requested (Pha 1/2: Chờ Worker dừng)',
    currentStepLabel: 'Đang lưu checkpoint journal trước khi trả Lease Profile 20',
    targetResource: 'Chrome Profile 20 · Tab Douyin',
    actorAccount: '@haodaojrk5',
    createdAt: 'Hôm nay 14:30',
    updatedAt: '1 phút trước',
    runs: [
      {
        id: 'run-stp-1',
        runLabel: 'Run #1 (Exploratory)',
        strategy: 'exploratory',
        triggeredBy: 'Operator',
        attempts: [
          {
            id: 'att-stp-1',
            attemptNumber: 1,
            epoch: 'epoch-20261128-04',
            startedAt: '14:30:00',
            status: 'cancel_requested',
            workerLease: 'lease-p20-douyin',
            steps: [
              {
                id: 'st-s1',
                index: 1,
                title: 'Đọc 20 bình luận đầu tiên qua eye collector',
                adapter: 'read_via_eye',
                status: 'completed',
                duration: '9.5s',
                detail: 'Đã lưu 20 comment records.',
              },
              {
                id: 'st-s2',
                index: 2,
                title: 'Nhận tín hiệu Request Stop từ Operator — Đang đóng phiên an toàn',
                adapter: 'miro/runtime/lease_manager.py',
                status: 'running',
                duration: '2.0s',
                detail: '2-Phase Stop: CANCEL_REQUESTED → chờ xác nhận WORKER_STOPPED.',
              },
            ],
          },
        ],
      },
    ],
  },
];

const INITIAL_RESEARCH_SESSIONS: ScenarioResearchSession[] = [
  {
    id: 'res-kans-kol',
    projectId: 'proj-kans-377',
    title: 'Phân tích 15 video KOL review KANS 377 trên TikTok & Douyin',
    status: 'completed',
    updatedAt: 'Hôm nay 12:15',
    question:
      'Cấu trúc kịch bản, nhịp cắt cảnh (shot pacing) và cách trình bày hoạt chất Phenylethyl Resorcinol (377) nào tạo ra tương tác hỏi mua thực tế cao nhất mà vẫn đảm bảo tính trung thực khoa học?',
    strategy:
      'Thu thập có kiểm soát qua REA-MẮT trên Profile 20 kết hợp phân tích cấu trúc hình/tiếng qua miro/media_intel; tách biệt rõ độ nóng tương tác (Observed Heat) với giả thuyết cơ hội (Opportunity Hypothesis).',
    sources: [
      {
        id: 'src-01',
        platform: 'TikTok',
        url: 'https://www.tiktok.com/@kans.official.vn/video/7711654770578083093',
        author: '@kans.official.vn',
        views: '142.8K views · 19 shots · 106s',
        verified: true,
      },
      {
        id: 'src-02',
        platform: 'TikTok',
        url: 'https://www.tiktok.com/@matmoithattha/video/7711982341029384712',
        author: '@matmoithattha',
        views: '89.4K views · 13 shots · 35.5s',
        verified: true,
      },
      {
        id: 'src-03',
        platform: 'TikTok',
        url: 'https://www.tiktok.com/@skincare.lab.vn/video/7712004918273645190',
        author: '@skincare.lab.vn',
        views: '34.1K views · 74s (Audio-only probe)',
        verified: false,
      },
    ],
    sampling: '15 video hàng đầu theo từ khóa "KANS 377 serum" trong 30 ngày qua (5 Brand Showcase, 7 Beauty Reviewer, 3 Bác sĩ/Dược sĩ da liễu).',
    comparison: [
      {
        dimension: '3 giây đầu (Hook)',
        kolPattern: 'Cận cảnh giọt serum trên nền da thật dưới đèn ring-light + câu hỏi trực diện về thâm sau mụn.',
        brandPattern: 'Banner khuyến mãi Black Friday + bộ 3 sản phẩm Toner/Serum/Cream xoay 3D.',
        takeaway: 'Hook cận cảnh chất kem thật của Reviewer giữ tỷ lệ xem qua 5s cao hơn 24%.',
      },
      {
        dimension: 'Giải thích hoạt chất 377',
        kolPattern: 'Chèn thẻ đồ họa ngắn 4 giây so sánh 377 + Niacinamide + Tranexamic Acid.',
        brandPattern: 'Liệt kê 8 công dụng liên tiếp bằng giọng đọc nhanh.',
        takeaway: 'Chỉ tập trung vào đúng bộ 3 hoạt chất giúp người xem dễ nhớ và bình luận hỏi thêm.',
      },
      {
        dimension: 'Nhịp cắt cảnh (Shot Pacing)',
        kolPattern: 'Trung bình 2.7 giây/shot (13–19 shots/video), xen kẽ A-roll nói chuyện và B-roll swat chất kem.',
        brandPattern: 'Trung bình 5.5 giây/shot, nhiều cảnh studio tĩnh.',
        takeaway: 'Áp dụng nhịp 2.5s–3.0s/shot cho bản dựng stu-kans-review-01.',
      },
    ],
    findings: [
      {
        id: 'f-01',
        epistemicType: 'Observation',
        statement:
          'Video 7711654770578083093 (@kans.official.vn) dài 106s gồm đúng 19 shots, tỷ lệ giọng nữ chiếm 68.7% thời lượng, xuất hiện OCR "377 + Niacinamide" ở giây 08–14.',
        sourceCitation: 'REA-MẮT Eye Record #rec-01 & Media Intel ana-kans-01',
        confidenceScore: 98,
        observedHeat: '142.8K lượt xem · 1.840 lượt lưu',
        evidenceConfidence: 'Cao (98% · Level 2 Verified)',
        opportunityHypothesis: 'Dùng khung hình giải thích bộ 3 hoạt chất ở giây thứ 6 sẽ tăng tỷ lệ lưu video.',
        actualOutcome: 'Đang kiểm chứng qua bản dựng stu-kans-review-01',
      },
      {
        id: 'f-02',
        epistemicType: 'Inference',
        statement:
          'Người xem tương tác mạnh nhất ở các video có cảnh test độ thẩm thấu sau 15 giây thoa lên mu bàn tay, thay vì chỉ quay lọ sản phẩm.',
        sourceCitation: 'Đối chiếu nhóm KOL Reviewer (7 videos) vs Brand (5 videos)',
        confidenceScore: 84,
        observedHeat: 'Tỷ lệ bình luận hỏi "da dầu dùng có bí không" chiếm 41%',
        evidenceConfidence: 'Khá cao (84% · Cross-checked)',
        opportunityHypothesis: 'Bổ sung Shot #4 quay cận cảnh bề mặt da khô thoáng sau 15s.',
        actualOutcome: 'Đã đưa vào Shot #4 của kịch bản Variant A',
      },
      {
        id: 'f-03',
        epistemicType: 'Hypothesis',
        statement:
          'Nếu rút gọn thời lượng từ 106s xuống 48s theo cấu trúc 16 shots nhanh và đăng vào khung 20:00 trên @haodaojrk5, tỷ lệ xem hết video có thể vượt mốc 35%.',
        sourceCitation: 'Mô hình giả thuyết chiến dịch KANS-377 (Chưa phải doanh thu thật)',
        confidenceScore: 70,
        observedHeat: 'Chưa có dữ liệu thực tế cho bản 48s',
        evidenceConfidence: 'Trung bình (70% · Giả thuyết chờ A/B test)',
        opportunityHypothesis: 'Chạy thử nghiệm 1 bài trên Threads + 1 bài trên TikTok để đo completion rate.',
        actualOutcome: 'Chờ kết quả sau khi duyệt pub-kans-tiktok-02',
      },
    ],
    counterevidence: [
      '2 video có lượt xem cao (>100K) thực chất nhờ chạy quảng cáo livestream giảm giá sâu, không phải nhờ cấu trúc kịch bản khoa học.',
      'Một số bình luận phản ánh da nhạy cảm bị châm chích nhẹ nếu dùng chung với AHA nồng độ cao — cần thêm cảnh báo an toàn trong video.',
    ],
    confidence: '86% (Level 2 Verified cho 2 video mẫu chính; có 3 video phụ chỉ ở mức Level 1 Audio-only).',
    limitations: [
      'Không có quyền truy cập dữ liệu GMV / doanh thu nội bộ của TikTok Shop đối thủ (không đánh đồng View/Trend Score với doanh số).',
      '3/5 video trong lô phân tích sâu chưa có bản gỡ băng lời thoại đầy đủ do thiếu model Sherpa ONNX STT local.',
    ],
    reportSummary:
      'Báo cáo đề xuất sản xuất video 48 giây theo phương pháp KOL Footage + Scientific Overlay (Góc Khoa học Da liễu), sử dụng 16 shots với nhịp cắt 3 giây/shot và cảnh báo rõ cách phối hợp hoạt chất an toàn.',
  },
  {
    id: 'res-competitor-serum',
    projectId: 'proj-kans-377',
    title: 'Đối chiếu thành phần Niacinamide & Tranexamic Acid trong phân khúc 300k–500k',
    status: 'completed',
    updatedAt: 'Hôm qua 16:40',
    question: 'Điểm khác biệt cốt lõi của tổ hợp 377 trong KANS so với các serum Niacinamide đơn chất là gì?',
    strategy: 'Tra cứu bảng công bố thành phần (INCI) và tổng hợp phản hồi người dùng sau 4 tuần sử dụng.',
    sources: [
      {
        id: 'src-c1',
        platform: 'Web Corpus',
        url: 'https://incidecoder.com/ingredients/phenylethyl-resorcinol',
        author: 'INCI Decoder Reference',
        views: 'Tài liệu tham chiếu chuẩn',
        verified: true,
      },
    ],
    sampling: '6 dòng serum dưỡng sáng phổ biến tại Việt Nam.',
    comparison: [],
    findings: [],
    counterevidence: ['Cần chống nắng kỹ vào ban ngày khi dùng hoạt chất dưỡng sáng.'],
    confidence: '92% (Tài liệu INCI rõ ràng)',
    limitations: ['Chỉ đối chiếu trên công thức công bố, không đo nghiệm lâm sàng độc lập.'],
    reportSummary: 'Tổ hợp 377 + Tranexamic Acid + Niacinamide tác động đa đích vào quá trình hình thành sắc tố mà ít gây khô da.',
  },
];

const INITIAL_COLLECTIONS: ScenarioCollection[] = [
  {
    id: 'col-kans-377',
    projectId: 'proj-kans-377',
    title: 'Bộ sưu tập Chiến dịch KANS 377 (Master Corpus)',
    description: 'Chứa toàn bộ footage KOL gốc, kịch bản, phân tích shot và bản render cuối cùng có khóa SHA-256.',
    assetCount: 5,
    updatedAt: 'Hôm nay 14:35',
  },
  {
    id: 'col-aio-edu',
    projectId: 'proj-aio-launch',
    title: 'Học liệu Từ vựng & Mẫu câu AIO English',
    description: 'Kho âm thanh phát âm chuẩn và thẻ minh họa bài giảng.',
    assetCount: 12,
    updatedAt: 'Hôm qua',
  },
];

const INITIAL_ASSETS: ScenarioAsset[] = [
  {
    id: 'ast-kans-kol-01',
    projectId: 'proj-kans-377',
    collectionId: 'col-kans-377',
    title: 'Video KOL Mở hộp & Phân tích KANS 377 (@kans.official.vn)',
    filename: 'kans_377_official_showcase_7711654770578083093.mp4',
    kind: 'video',
    duration: '01:46 (106s)',
    resolution: '1080x1920 (9:16)',
    sizeLabel: '68.4 MB',
    sha256: 'sha256:4a7b91e0c3d28f19a6b54e1290f8c3d1',
    status: 'verified',
    tags: ['KANS 377', 'Level 2 Verified', '19 Shots', 'Master Reference'],
    createdAt: 'Hôm nay 10:12',
    linkedAnalysisId: 'ana-kans-01',
    linkedStudioProjectId: 'stu-kans-review-01',
    deleteGuardReason: 'Đang được tham chiếu bởi Phân tích ana-kans-01 và Dự án Studio stu-kans-review-01.',
    previewSummary: '19 shots · Giọng nữ 68.7% · Có OCR hoạt chất Phenylethyl Resorcinol 377.',
  },
  {
    id: 'ast-kans-kol-02',
    projectId: 'proj-kans-377',
    collectionId: 'col-kans-377',
    title: 'Footage Cận cảnh Chất kem & Thẩm thấu (@matmoithattha)',
    filename: 'kans_377_texture_swat_35s.mp4',
    kind: 'video',
    duration: '00:35 (35.5s)',
    resolution: '1080x1920 (9:16)',
    sizeLabel: '29.1 MB',
    sha256: 'sha256:9c2e51f4b8a01d73e6c920a1f5b8e412',
    status: 'verified',
    tags: ['KANS 377', 'B-Roll Texture', '13 Shots'],
    createdAt: 'Hôm nay 10:18',
    linkedAnalysisId: 'ana-kans-01',
    linkedStudioProjectId: 'stu-kans-review-01',
    previewSummary: '13 shots nhịp nhanh 2.7s/shot · Cận cảnh giọt serum trong suốt thẩm thấu sau 15s.',
  },
  {
    id: 'ast-kans-script-doc',
    projectId: 'proj-kans-377',
    collectionId: 'col-kans-377',
    title: 'Creative Brief & Kịch bản 3 Góc tiếp cận KANS 377 v2',
    filename: 'KANS_377_Creative_Brief_and_Scripts_v2.md',
    kind: 'document',
    sizeLabel: '48 KB',
    sha256: 'sha256:1d8f3a92e7b4c051a2d9e8f1c3b5a709',
    status: 'verified',
    tags: ['Creative Brief', '3 Script Variants', 'Approved'],
    createdAt: 'Hôm nay 11:45',
    linkedStudioProjectId: 'stu-kans-review-01',
    previewSummary: 'Tài liệu định hướng 9 giai đoạn sản xuất, bảng ánh xạ 16 shots và lời thoại chuẩn khoa học.',
  },
  {
    id: 'ast-kans-render-v2',
    projectId: 'proj-kans-377',
    collectionId: 'col-kans-377',
    title: 'Render Artifact: Video Review KANS 377 — Góc nhìn Khoa học (v2 · rev-4)',
    filename: 'KANS_377_Scientific_Review_v2_rev4.mp4',
    kind: 'render_artifact',
    duration: '00:48 (48s)',
    resolution: '1080x1920 (9:16 · 60fps)',
    sizeLabel: '42.8 MB',
    sha256: 'sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021',
    status: 'verified',
    tags: ['Render Artifact', 'rev-4', 'Ready for Publishing', 'SHA-Bound'],
    createdAt: 'Hôm nay 14:35',
    linkedStudioProjectId: 'stu-kans-review-01',
    linkedPublicationId: 'pub-kans-tiktok-02',
    deleteGuardReason: 'Đang gắn với Cổng phê duyệt xuất bản appr-kans-tiktok-01 và bài đăng pub-kans-threads-01.',
    previewSummary: 'Bản dựng hoàn chỉnh 48s gồm 16 shots, voiceover đã chuẩn hóa LUFS, phụ đề nổi và thẻ thành phần 377.',
  },
  {
    id: 'ast-missing-raw-05',
    projectId: 'proj-kans-377',
    collectionId: 'col-kans-377',
    title: 'Bản thu âm Voiceover Thử nghiệm (Tệp nguồn bị di chuyển)',
    filename: 'voice_take_01_raw_moved.wav',
    kind: 'audio',
    duration: '00:52',
    sizeLabel: '14.2 MB',
    sha256: 'sha256:0000missing7f8e9a1b2c3d4e5f6a7b8',
    status: 'missing_file',
    tags: ['Missing File', 'Needs Relink', 'Audio Stem'],
    createdAt: 'Hôm qua 20:10',
    deleteGuardReason: 'Tệp vật lý trên ổ đĩa bị đổi đường dẫn — cần Relink hoặc gỡ liên kết khỏi Timeline nháp trước khi xóa.',
    previewSummary: 'Cảnh báo: Không tìm thấy tệp tại C:\\Miro\\media\\raw\\voice_take_01_raw_moved.wav. Hỗ trợ Relink an toàn.',
  },
];

const INITIAL_MEDIA_ANALYSES: ScenarioMediaAnalysis[] = [
  {
    id: 'ana-kans-01',
    assetId: 'ast-kans-kol-01',
    projectId: 'proj-kans-377',
    title: 'Phân tích Đa tầng Video KANS 377 (@kans.official.vn · 19 Shots)',
    verificationLevel: 'Level 2 Verified (Visual + Audio + OCR)',
    status: 'verified',
    adapterUsed: 'miro/media_intel',
    durationSec: 106,
    shotCount: 19,
    femaleVoiceRatio: '68.7%',
    bpmEstimate: 118,
    observedFacts: [
      'Thời lượng chính xác 106.0 giây, chia làm 19 cảnh cắt (shots) rõ ràng.',
      'Tỷ lệ khung hình có giọng nói nữ (female speech) chiếm 68.7%, nhạc nền BGM nhẹ 118 BPM.',
      'OCR phát hiện cụm chữ "KANS 377", "Phenylethyl Resorcinol", "Niacinamide 5%" ở các shot #1, #3, #5, #8.',
    ],
    derivedInsights: [
      'Nhịp cắt cảnh ở 15 giây đầu rất nhanh (2.1s/shot) để khóa sự chú ý, sau đó giãn ra 5.8s/shot ở phần giải thích cơ chế.',
      'Sự kết hợp giữa khung chữ OCR màu đỏ đô trên nền kem sáng giúp thông số hoạt chất nổi bật rõ trên màn hình điện thoại.',
    ],
    residualUnknowns: [
      'Không xác định được thông số đèn studio chính xác; màu da ở Shot #7 có thể đã qua filter làm mịn nhẹ của ứng dụng.',
    ],
    shots: [
      {
        id: 'sh-01',
        shotIndex: 1,
        startTime: '00:00',
        endTime: '00:03',
        durationSec: 3,
        shotType: 'Macro Hook (Cận cảnh lọ & giọt serum)',
        visualDescription: 'Lọ KANS 377 màu đỏ trắng đặt nghiêng, ống nhỏ giọt释放 giọt serum trong suốt lên nền kính.',
        ocrText: 'KANS 377 · DƯỠNG SÁNG KHOA HỌC',
        transcriptSnippet: 'Tại sao cùng dùng Niacinamide nhưng da vẫn xỉn màu? Bí quyết nằm ở hoạt chất 377 này.',
        audioEnergy: 'High',
        epistemicTag: 'observed',
      },
      {
        id: 'sh-02',
        shotIndex: 2,
        startTime: '00:03',
        endTime: '00:06',
        durationSec: 3,
        shotType: 'A-Roll Talking Head',
        visualDescription: 'Reviewer chỉ vào vùng má dưới ánh sáng tự nhiên, biểu cảm trực diện.',
        ocrText: 'THÂM MỤN & KHÔNG ĐỀU MÀU',
        transcriptSnippet: 'Khi bước qua tuổi 25, một hoạt chất đơn lẻ thường không đủ để khóa cả 3 khâu hình thành sắc tố.',
        audioEnergy: 'High',
        epistemicTag: 'observed',
      },
      {
        id: 'sh-03',
        shotIndex: 3,
        startTime: '00:06',
        endTime: '00:11',
        durationSec: 5,
        shotType: 'Ingredient Graphic Overlay',
        visualDescription: 'Sơ đồ 3 vòng tròn hoạt chất: Phenylethyl Resorcinol (377) + Tranexamic Acid + Niacinamide.',
        ocrText: '377 + TRANEXAMIC ACID + NIACINAMIDE',
        transcriptSnippet: 'Tổ hợp 377 kết hợp Tranexamic Acid và Niacinamide giúp vừa ức chế gốc, vừa ngăn vận chuyển melanin.',
        audioEnergy: 'Medium',
        epistemicTag: 'observed',
      },
      {
        id: 'sh-04',
        shotIndex: 4,
        startTime: '00:11',
        endTime: '00:16',
        durationSec: 5,
        shotType: 'Texture Swatch (B-Roll)',
        visualDescription: 'Thoa serum lên mu bàn tay, chất lỏng thấm nhanh sau 4 nhịp vỗ nhẹ.',
        ocrText: 'THẤM NHANH · KHÔNG BẾT DÍNH',
        transcriptSnippet: 'Kết cấu lỏng nhẹ như nước, thoa đến đâu ráo mịn đến đó, cực hợp với khí hậu nóng ẩm.',
        audioEnergy: 'Medium',
        epistemicTag: 'observed',
      },
      {
        id: 'sh-05',
        shotIndex: 5,
        startTime: '00:16',
        endTime: '00:22',
        durationSec: 6,
        shotType: 'Routine Pairing Guide',
        visualDescription: 'Đặt bộ 3 Toner - Serum 377 - Kem dưỡng trên khay giấy ấm.',
        ocrText: 'LƯU Ý: LUÔN CHỐNG NẮNG BAN NGÀY',
        transcriptSnippet: 'Dùng đều đặn sáng tối và nhớ thoa kem chống nắng đủ lượng để bảo vệ thành quả dưỡng sáng.',
        audioEnergy: 'Calm',
        epistemicTag: 'derived',
      },
      {
        id: 'sh-06',
        shotIndex: 6,
        startTime: '00:22',
        endTime: '00:28',
        durationSec: 6,
        shotType: 'Before/After Skin Texture Note',
        visualDescription: 'So sánh độ ẩm và độ rạng rỡ của bề mặt da sau 14 ngày.',
        ocrText: 'SAU 14 NGÀY KIÊN TRÌ',
        transcriptSnippet: 'Độ ẩm tăng rõ rệt, các vết thâm mới mờ dần mà không hề gây bong tróc.',
        audioEnergy: 'Medium',
        epistemicTag: 'residual_unknown',
      },
    ],
    audioStems: [
      { id: 'stem-v', name: 'Vocal / Speech Stem (Demucs)', status: 'Verified · -14 LUFS', notes: 'Giọng nữ rõ, không lẫn tạp âm.' },
      { id: 'stem-b', name: 'Background Music Stem', status: 'Verified · -26 LUFS', notes: 'Nhạc lo-fi acoustic ấm áp.' },
    ],
  },
  {
    id: 'ana-kans-02',
    assetId: 'ast-kans-kol-02',
    projectId: 'proj-kans-377',
    title: 'Phân tích Lô Video Phụ (@skincare.lab.vn · Level 1 Audio-only)',
    verificationLevel: 'Level 1 Partial (Audio-only)',
    status: 'partial',
    adapterUsed: 'miro/media_intel',
    durationSec: 74,
    shotCount: 0,
    femaleVoiceRatio: '54.2%',
    bpmEstimate: 110,
    observedFacts: [
      'Luồng âm thanh dài 74 giây, phát hiện tiếng nói chuyện liên tục từ giây 02 đến giây 68.',
    ],
    derivedInsights: [
      'Nhịp nói chậm rãi, phù hợp với phong cách giải thích dược mỹ phẩm.',
    ],
    residualUnknowns: [
      'Chưa phân tích được khung hình Visual và chưa gỡ băng STT chi tiết do thiếu gói Sherpa ONNX STT trên máy trạm. Tuyệt đối không giả làm Level 2 Verified.',
    ],
    shots: [],
    audioStems: [
      { id: 'stem-p1', name: 'Audio Probe Stream', status: 'Partial (Level 1)', notes: 'Chỉ đo năng lượng âm thanh & VAD.' },
    ],
  },
];

const INITIAL_STUDIO_PROJECTS: ScenarioStudioProject[] = [
  {
    id: 'stu-kans-review-01',
    projectId: 'proj-kans-377',
    title: 'Video Review KANS 377 — Góc nhìn Khoa học Da liễu (48s)',
    productionMethod: 'kol_footage',
    activeStageNumber: 7,
    revision: 'rev-4',
    fingerprint: 'sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021',
    aspectRatio: '9:16 (1080x1920)',
    targetDurationSec: 48,
    status: 'ready_for_export',
    stages: [
      { stageNumber: 1, id: 'stg-01', title: '01. Creative Brief', status: 'completed', summary: 'Mục tiêu: Giải thích bộ 3 hoạt chất 377 trung thực, rõ ràng cho tệp 22–35 tuổi.', deliverableCount: 1 },
      { stageNumber: 2, id: 'stg-02', title: '02. Research & Insights', status: 'completed', summary: 'Liên kết trực tiếp 3 findings từ phiên nghiên cứu res-kans-kol.', deliverableCount: 3 },
      { stageNumber: 3, id: 'stg-03', title: '03. Creative Exploration', status: 'completed', summary: 'Đã thử nghiệm 3 góc tiếp cận; chốt Góc Khoa học Da liễu.', deliverableCount: 3 },
      { stageNumber: 4, id: 'stg-04', title: '04. Scripts & Storyboards', status: 'completed', summary: '3 biến thể kịch bản (A: Khoa học, B: Trải nghiệm 14 ngày, C: So sánh nhanh).', deliverableCount: 3 },
      { stageNumber: 5, id: 'stg-05', title: '05. Production Planning', status: 'completed', summary: 'Khóa 4 References (Sản phẩm, Bảng thành phần, Ánh sáng, Phụ đề) & 16 Shot mappings.', deliverableCount: 16 },
      { stageNumber: 6, id: 'stg-06', title: '06. Production Workspace', status: 'completed', summary: 'Đã lắp ráp footage KOL đã xác minh + tạo thẻ đồ họa hoạt chất.', deliverableCount: 8 },
      { stageNumber: 7, id: 'stg-07', title: '07. Video Editor (Timeline)', status: 'active', summary: 'Timeline 5 tracks (Video, Voice, BGM, Subtitle, Overlay) · Đang ở rev-4.', deliverableCount: 5 },
      { stageNumber: 8, id: 'stg-08', title: '08. Review & Export', status: 'completed', summary: 'Đã đối chiếu với Master Reference & xuất bản dựng MP4 sha256:8f9a…21c.', deliverableCount: 2 },
      { stageNumber: 9, id: 'stg-09', title: '09. Publishing Handoff', status: 'needs_approval', summary: 'Đã chuyển sang Hàng đợi Xuất bản (Threads & TikTok) kèm Fingerprint.', deliverableCount: 2 },
    ],
    creativeAngles: [
      {
        id: 'ang-01',
        name: 'Góc 1: Khoa học Da liễu — Cơ chế đa đích của tổ hợp 377',
        hook: 'Tại sao thoa Niacinamide mãi vẫn chưa đều màu? Hãy nhìn vào sơ đồ 3 chốt chặn sắc tố này.',
        targetPersona: 'Người dùng hiểu biết thành phần (Skincare Enthusiasts)',
        selected: true,
      },
      {
        id: 'ang-02',
        name: 'Góc 2: Kiểm chứng Kết cấu — Thấm trong 15 giây cho da dầu mụn',
        hook: 'Thử thách thoa 2 ống serum KANS 377 dưới thời tiết 34 độ xem có bí da không.',
        targetPersona: 'Người có làn da dầu / hỗn hợp thiên dầu',
        selected: false,
      },
      {
        id: 'ang-03',
        name: 'Góc 3: Tối giản Chu trình — 1 lọ thay thế 2 bước dưỡng sáng',
        hook: 'Rút gọn bàn trang điểm chỉ còn 3 bước sáng-tối mà da vẫn rạng rỡ.',
        targetPersona: 'Nhân viên văn phòng bận rộn',
        selected: false,
      },
    ],
    scriptVariants: [
      {
        id: 'scr-a',
        name: 'Biến thể A (Đã duyệt): Góc nhìn Khoa học & Kết cấu thật (48s)',
        duration: '48 giây · 16 shots',
        hookLine: '00:00–00:04: Đừng chỉ nhìn vào% Niacinamide đơn lẻ nếu bạn muốn xử lý vết thâm cứng đầu.',
        bodyOutline: '00:04–00:36: Giải thích trực quan Phenylethyl Resorcinol (377) + Tranexamic Acid + Niacinamide kết hợp cảnh test độ thấm 15s.',
        cta: '00:36–00:48: Lưu lại bảng phối hợp hoạt chất này và nhớ chống nắng kỹ mỗi sáng nhé.',
        approved: true,
      },
      {
        id: 'scr-b',
        name: 'Biến thể B: Nhật ký 14 ngày phục hồi nền da',
        duration: '55 giây · 18 shots',
        hookLine: '00:00–00:05: Cận cảnh nền da thật dưới cam thường sau 2 tuần dùng đều đặn KANS 377.',
        bodyOutline: '00:05–00:45: Chia sẻ cảm giác trên da ở ngày 1, ngày 7 và ngày 14 kèm lưu ý dưỡng ẩm.',
        cta: '00:45–00:55: Để lại tình trạng da của bạn ở phần bình luận để mình gợi ý lịch dùng.',
        approved: false,
      },
      {
        id: 'scr-c',
        name: 'Biến thể C: Hỏi nhanh đáp gọn 3 hiểu lầm về hoạt chất 377',
        duration: '36 giây · 12 shots',
        hookLine: '00:00–00:03: Hoạt chất 377 có bắt nắng hay gây bong tróc như lời đồn?',
        bodyOutline: '00:03–00:28: Giải đáp 3 câu hỏi phổ biến nhất từ 50 bình luận thực tế.',
        cta: '00:28–00:36: Xem chi tiết bảng INCI ở cuối video.',
        approved: false,
      },
    ],
    references: [
      { id: 'ref-01', kind: 'product', title: 'Lọ Serum KANS 377 Đỏ Trắng (Chính diện)', note: 'Giữ nguyên tông đỏ thương hiệu & font chữ bao bì, cấm biến dạng logo.', locked: true },
      { id: 'ref-02', kind: 'scene', title: 'Bàn gỗ sáng + Khay giấy ấm Tactile', note: 'Ánh sáng tự nhiên 5200K, bóng đổ mềm.', locked: true },
      { id: 'ref-03', kind: 'character', title: 'Reviewer Da liễu (Áo blouse kem / sơ mi tối giản)', note: 'Đồng nhất ngoại hình và tông giọng điềm tĩnh.', locked: true },
      { id: 'ref-04', kind: 'outfit', title: 'Bảng thẻ đồ họa INCI màu Cát ấm & Nâu đồng', note: 'Theo chuẩn Miro Tactile Design System.', locked: true },
    ],
    shotMappings: [
      {
        shotNumber: 1,
        timecode: '00:00 - 00:03',
        visualPrompt: 'Macro shot giọt serum KANS 377 nhỏ xuống mặt kính sạch, ánh sáng xuyên qua trong suốt.',
        voiceover: 'Tại sao cùng dưỡng sáng nhưng có người mờ thâm rất nhanh, có người lại dậm chân tại chỗ?',
        overlayText: 'BÍ QUYẾT TỔ HỢP HOẠT CHẤT 377',
        sourceShotId: 'sh-01 (ast-kans-kol-01)',
      },
      {
        shotNumber: 2,
        timecode: '00:03 - 00:09',
        visualPrompt: 'Sơ đồ 3 tác động: 377 (Phenylethyl Resorcinol) + Tranexamic Acid + Niacinamide.',
        voiceover: 'Thay vì chỉ dùng 1 hoạt chất đơn lẻ, công thức này phối hợp 377 cùng Tranexamic Acid và Niacinamide.',
        overlayText: '377 + TRANEXAMIC + NIACINAMIDE',
        sourceShotId: 'sh-03 (ast-kans-kol-01)',
      },
      {
        shotNumber: 3,
        timecode: '00:09 - 00:18',
        visualPrompt: 'Cận cảnh thoa serum lên mu bàn tay, vỗ nhẹ 4 nhịp, bề mặt da ráo mịn.',
        voiceover: 'Chất serum lỏng nhẹ như nước, thấm ngay sau 15 giây mà không để lại màng ẩm dính.',
        overlayText: 'THẤM SAU 15 GIÂY · RÁO MỊN',
        sourceShotId: 'sh-04 (ast-kans-kol-02)',
      },
      {
        shotNumber: 4,
        timecode: '00:18 - 00:48',
        visualPrompt: 'Hướng dẫn thứ tự Toner -> Serum 377 -> Kem chống nắng ban ngày.',
        voiceover: 'Dùng đều đặn sáng tối và đừng quên kem chống nắng mỗi sáng để bảo vệ nền da khỏe đẹp nhé.',
        overlayText: 'LUÔN CHỐNG NẮNG ĐỦ LƯỢNG BAN NGÀY',
        sourceShotId: 'sh-05 (ast-kans-kol-01)',
      },
    ],
    timelineClips: [
      { id: 'clp-v1', track: 'video', label: 'Shot 1: Macro Drop KANS 377', startSec: 0, durationSec: 8, sourceAssetId: 'ast-kans-kol-01', color: '#F1D1DB', locked: true },
      { id: 'clp-v2', track: 'video', label: 'Shot 2: Sơ đồ 3 Hoạt chất 377', startSec: 8, durationSec: 12, sourceAssetId: 'ast-kans-kol-01', color: '#DDD2ED' },
      { id: 'clp-v3', track: 'video', label: 'Shot 3: Texture Swatch 15s', startSec: 20, durationSec: 14, sourceAssetId: 'ast-kans-kol-02', color: '#F4D7C3' },
      { id: 'clp-v4', track: 'video', label: 'Shot 4: Routine & Chống nắng', startSec: 34, durationSec: 14, sourceAssetId: 'ast-kans-kol-01', color: '#CBE3D3' },
      { id: 'clp-a1', track: 'audio_voice', label: 'Voiceover_KhoaHoc_DaLieu_v2 (-14 LUFS)', startSec: 0, durationSec: 47, color: '#CCDFED', locked: true },
      { id: 'clp-b1', track: 'audio_bgm', label: 'Acoustic_Warm_Paper_BGM (-26 LUFS)', startSec: 0, durationSec: 48, color: '#E8DBBE' },
      { id: 'clp-s1', track: 'subtitle', label: 'Phụ đề Tiếng Việt + Thuật ngữ INCI (16 câu)', startSec: 0, durationSec: 48, color: '#FAF5EC' },
      { id: 'clp-o1', track: 'overlay', label: 'Thẻ Infographic: 377 + Tranexamic + Niacinamide', startSec: 8, durationSec: 11, color: '#F7ECD5' },
    ],
    renderQueue: [
      {
        id: 'rnd-02',
        version: 'v2 · rev-4 (Current Approved)',
        resolution: '1080x1920 · MP4 H.264',
        status: 'completed',
        sha256: 'sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021',
        outputAssetId: 'ast-kans-render-v2',
      },
      {
        id: 'rnd-01',
        version: 'v1 · rev-2 (Draft Archive)',
        resolution: '1080x1920 · MP4 H.264',
        status: 'completed',
        sha256: 'sha256:3b1c9a02f4e8d712a6c509e1b4d8f210',
      },
    ],
  },
  {
    id: 'stu-kans-drama-02',
    projectId: 'proj-kans-377',
    title: 'AI Short Drama: Chuyện Phòng Lab Da Liễu (Tập 1 · 60s)',
    productionMethod: 'ai_short_drama',
    activeStageNumber: 4,
    revision: 'rev-1',
    fingerprint: 'sha256:7e2d1f90a4b8c312e5f601a9d8c7b304',
    aspectRatio: '9:16 (1080x1920)',
    targetDurationSec: 60,
    status: 'in_production',
    stages: [],
    creativeAngles: [],
    scriptVariants: [],
    references: [],
    shotMappings: [],
    timelineClips: [],
    renderQueue: [],
  },
];

const INITIAL_PUBLICATIONS: ScenarioPublication[] = [
  {
    id: 'pub-kans-threads-01',
    projectId: 'proj-kans-377',
    studioProjectId: 'stu-kans-review-01',
    assetId: 'ast-kans-render-v2',
    title: 'Đăng Threads @kemkhongta — Phân tích tổ hợp 377 + Niacinamide (Suất 13:40)',
    platform: 'Threads',
    account: '@kemkhongta',
    profileId: 'profile-20',
    caption:
      'Giải mã tổ hợp dưỡng sáng 377 (Phenylethyl Resorcinol) + Tranexamic Acid + Niacinamide trong KANS 377: vì sao phối hợp đa đích lại hiệu quả và êm dịu hơn tăng nồng độ đơn chất? 🌿✨ #KANS377 #SkincareKhoaHoc',
    visibility: 'Public',
    status: 'UNKNOWN',
    revision: 'rev-4',
    fingerprint: 'sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021',
    eyeTag6: '377901',
    submittedAt: 'Hôm nay 13:44:50',
    reconcileNote:
      'Mất kết nối sau khi gửi sự kiện click Post. Giữ nguyên trạng thái UNKNOWN theo luật nguồn thật; CẤM đăng lại cho tới khi chạy Reconcile read-only qua REA-MẮT.',
    attempts: [
      {
        id: 'pat-01',
        timestamp: '13:44:10',
        action: 'verify_actor (@kemkhongta trên Profile 20)',
        outcome: 'ĐẠT · Actor khớp @kemkhongta',
        eyeEvidenceId: 'ev-eye-thr-01',
      },
      {
        id: 'pat-02',
        timestamp: '13:44:50',
        action: 'write_via_adapter (Submit Post + Video 48s)',
        outcome: 'UNKNOWN (Mất phản hồi mạng trước khi lấy được post_id)',
      },
    ],
  },
  {
    id: 'pub-kans-tiktok-02',
    projectId: 'proj-kans-377',
    studioProjectId: 'stu-kans-review-01',
    assetId: 'ast-kans-render-v2',
    title: 'Đăng TikTok @haodaojrk5 — Video Review KANS 377 Góc Khoa học (48s)',
    platform: 'TikTok',
    account: '@haodaojrk5',
    profileId: 'profile-20',
    caption:
      'Cận cảnh chất serum KANS 377 thấm sau 15 giây & sơ đồ 3 hoạt chất dưỡng sáng khoa học. Lưu ý luôn chống nắng kỹ ban ngày nhé! #KANS377 #ReviewLamDep #Skincare',
    visibility: 'Public',
    status: 'Awaiting Approval',
    revision: 'rev-4',
    fingerprint: 'sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021',
    eyeTag6: '377902',
    reconcileNote: 'Đang dừng tại Cổng duyệt Write Gate (appr-kans-tiktok-01). Mọi kiểm tra preflight đã sẵn sàng.',
    attempts: [
      {
        id: 'pat-t1',
        timestamp: '14:36:15',
        action: 'Preflight & Actor Check (@haodaojrk5)',
        outcome: 'ĐẠT · Chờ người dùng bấm Phê duyệt thực thi',
        eyeEvidenceId: 'ev-eye-04',
      },
    ],
  },
  {
    id: 'pub-kans-fb-03',
    projectId: 'proj-kans-377',
    studioProjectId: 'stu-kans-review-01',
    assetId: 'ast-kans-render-v2',
    title: 'Đăng Facebook Reels — Tóm tắt Bảng thành phần KANS 377',
    platform: 'Facebook',
    account: 'KANS Skincare Vietnam Community',
    profileId: 'profile-20',
    caption: 'Bản tóm tắt 48 giây về cơ chế phối hợp 377 + Tranexamic Acid + Niacinamide.',
    visibility: 'Public',
    status: 'Verified',
    revision: 'rev-4',
    fingerprint: 'sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021',
    receiptUrl: 'https://www.facebook.com/reel/129481029384710',
    postId: 'fb-reel-129481029384710',
    eyeTag6: '377884',
    submittedAt: 'Hôm nay 12:10:22',
    reconcileNote: 'REA-MẮT đã đọc lại receipt thành công: khớp tag #377884, có video, đúng tài khoản.',
    attempts: [
      {
        id: 'pat-f1',
        timestamp: '12:10:22',
        action: 'write_via_adapter + Receipt Readback',
        outcome: 'VERIFIED · post_id: fb-reel-129481029384710',
        eyeEvidenceId: 'ev-eye-fb-03',
      },
    ],
  },
  {
    id: 'pub-kans-batch-04',
    projectId: 'proj-kans-377',
    studioProjectId: 'stu-kans-review-01',
    assetId: 'ast-kans-render-v2',
    title: 'Lô xuất bản đa kênh buổi trưa (Facebook ĐẠT · Threads UNKNOWN)',
    platform: 'Threads',
    account: '@kemkhongta + FB Reels',
    profileId: 'profile-20',
    caption: 'Batch publication cho khung giờ 12:10 - 13:45.',
    visibility: 'Public',
    status: 'PARTIAL',
    revision: 'rev-4',
    fingerprint: 'sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021',
    reconcileNote: 'Kết quả PARTIAL: 1 kênh đã Verified (Facebook), 1 kênh đang UNKNOWN chờ đối soát (Threads).',
    attempts: [],
  },
];

const INITIAL_APPROVALS: ScenarioApproval[] = [
  {
    id: 'appr-kans-tiktok-01',
    projectId: 'proj-kans-377',
    taskId: 'task-kans-pub-02',
    publicationId: 'pub-kans-tiktok-02',
    title: 'Phê duyệt Đăng Video KANS 377 v2 lên TikTok @haodaojrk5',
    actionType: 'write_via_adapter (Post)',
    status: 'pending',
    scope: '1 lần gọi write_via_adapter duy nhất trên tab TikTok Studio (#13029)',
    account: '@haodaojrk5',
    profileLease: 'Profile 20 · Lease #13029 (Epoch 20261128-05)',
    revision: 'rev-4',
    fingerprint: 'sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021',
    expiry: 'Còn hiệu lực 12 phút (Fail-closed nếu quá hạn)',
    expectedEffects: [
      'Tải lên tệp KANS_377_Scientific_Review_v2_rev4.mp4 (42.8 MB) vào tab TikTok Studio.',
      'Điền caption đã khóa ở rev-4 (kèm tag đối soát #377902) và bấm nút Đăng ở chế độ Công khai (Public).',
      'Ngay sau khi bấm: gọi read_via_eye đọc lại biên nhận (URL & post_id).',
    ],
    readinessCheck: {
      actorVerified: true,
      tabFresh: true,
      noDuplicateJournal: true,
      gatewayOnline: true,
    },
    requestedAt: 'Hôm nay 14:40',
  },
  {
    id: 'appr-kans-vlm-02',
    projectId: 'proj-kans-377',
    taskId: 'task-kans-analyze-03',
    title: 'Phê duyệt Sinh B-Roll Cận cảnh Giọt Serum bằng AI Video (Paid Generation)',
    actionType: 'require_generation_approval (VLM/Remake)',
    status: 'approved',
    scope: 'Tối đa 2 clips × 4 giây (Ước tính $0.24)',
    account: 'Miro Studio Cloud Budget',
    profileLease: 'Studio Render Worker #01',
    revision: 'rev-2',
    fingerprint: 'sha256:5c1a8e40b2d9f713a4e6c802b1f9d403',
    expiry: 'Đã sử dụng',
    expectedEffects: ['Sinh 2 clip B-roll 1080x1920 bổ trợ cho Shot #1.'],
    readinessCheck: {
      actorVerified: true,
      tabFresh: true,
      noDuplicateJournal: true,
      gatewayOnline: true,
    },
    requestedAt: 'Hôm nay 11:00',
    resolvedAt: 'Hôm nay 11:02',
  },
  {
    id: 'appr-kans-threads-replay-03',
    projectId: 'proj-kans-377',
    taskId: 'task-threads-post-04',
    publicationId: 'pub-kans-threads-01',
    title: 'Yêu cầu Đăng lại (Replay) bài Threads @kemkhongta khi đang UNKNOWN',
    actionType: 'write_via_adapter (Post)',
    status: 'rejected',
    scope: 'Bị từ chối tự động theo quy tắc Fail-closed (Cấm replay UNKNOWN)',
    account: '@kemkhongta',
    profileLease: 'Profile 20 · Threads Tab',
    revision: 'rev-4',
    fingerprint: 'sha256:8f9a4c21c7e3b109d5a82f4e6b1c9021',
    expiry: 'Đã hủy',
    expectedEffects: ['Ngăn chặn nguy cơ đăng trùng 2 bài giống hệt nhau trên @kemkhongta.'],
    readinessCheck: {
      actorVerified: true,
      tabFresh: false,
      noDuplicateJournal: false,
      gatewayOnline: true,
    },
    requestedAt: 'Hôm nay 13:46',
    resolvedAt: 'Hôm nay 13:46 (Rejected by Policy & Operator)',
  },
];

const INITIAL_WORKFLOWS: ScenarioWorkflow[] = [
  {
    id: 'wf-kans-daily-radar',
    projectId: 'proj-kans-377',
    title: 'Quy trình Trinh sát, Phân tích Shot & Xuất bản KANS 377 Hàng ngày',
    version: 'v2.1 (Validated)',
    maturity: 'Validated',
    status: 'active',
    description:
      'Luồng tự động 7 bước: Đọc tín hiệu KOL trên Profile 20 qua REA-MẮT → Cắt cảnh & OCR qua miro/media_intel → Tổng hợp 3 góc kịch bản → Lắp ráp Timeline → Dừng ở Cổng duyệt Write Gate → Đăng & Đối soát Receipt.',
    scheduleCron: '0 8,12,20 * * * (08:00, 12:10, 20:00 hàng ngày)',
    nodes: [
      { id: 'nd-1', stepNumber: 1, title: '1. Khởi chạy theo Khung giờ / Lệnh', kind: 'trigger', inputSchema: 'ProjectContext (KANS-377)', outputSchema: 'RunLeaseToken', status: 'valid', adapterName: 'miro/scheduler' },
      { id: 'nd-2', stepNumber: 2, title: '2. Trinh sát REA-MẮT trên Profile 20', kind: 'rea_eye_read', inputSchema: 'SearchQuery + Profile20', outputSchema: 'EyeRecordList (post_id, tag6)', status: 'valid', adapterName: 'read_via_eye (miro/eye)' },
      { id: 'nd-3', stepNumber: 3, title: '3. Phân tích Shot & Âm thanh', kind: 'media_intel', inputSchema: 'VideoAssets[]', outputSchema: 'MediaAnalysis (Level 1/2)', status: 'warning', adapterName: 'miro/media_intel' },
      { id: 'nd-4', stepNumber: 4, title: '4. Tổng hợp Phản chứng & Kịch bản', kind: 'llm_synthesis', inputSchema: 'EyeRecords + Shots', outputSchema: 'ScriptVariants[3]', status: 'valid', adapterName: 'miro/studio/planner' },
      { id: 'nd-5', stepNumber: 5, title: '5. Cổng duyệt Thao tác Ghi (Write Gate)', kind: 'approval_gate', inputSchema: 'ArtifactSHA256 + Revision', outputSchema: 'BoundApprovalToken', status: 'valid', adapterName: 'miro/security/write_gate' },
      { id: 'nd-6', stepNumber: 6, title: '6. Thực thi Đăng qua Adapter', kind: 'adapter_write', inputSchema: 'BoundApprovalToken + LivePage', outputSchema: 'SubmitAttemptJournal', status: 'valid', adapterName: 'write_via_adapter' },
      { id: 'nd-7', stepNumber: 7, title: '7. Đọc lại Biên nhận & Đối soát', kind: 'reconcile', inputSchema: 'SubmitAttemptJournal', outputSchema: 'VerifiedPublication | UNKNOWN', status: 'valid', adapterName: 'read_via_eye (Reconcile)' },
    ],
    runs: [
      { id: 'wfr-03', version: 'v2.1', startedAt: 'Hôm nay 14:10', duration: 'Đang chạy', status: 'partial', summary: 'Đang dừng ở Node #5 (Chờ duyệt appr-kans-tiktok-01).' },
      { id: 'wfr-02', version: 'v2.1', startedAt: 'Hôm nay 13:40', duration: '4m 52s', status: 'unknown', summary: 'Node #7 phát hiện UNKNOWN trên Threads @kemkhongta — đã khóa replay.' },
      { id: 'wfr-01', version: 'v2.0', startedAt: 'Hôm nay 12:05', duration: '5m 18s', status: 'completed', summary: 'Hoàn tất xuất bản Facebook Reels (post_id: fb-reel-129481029384710).' },
    ],
  },
  {
    id: 'wf-candidate-threads',
    projectId: 'proj-kans-377',
    title: 'Candidate Workflow: Đối soát & Gỡ kẹt Bài đăng Threads UNKNOWN (C04 + C05)',
    version: 'v0.3-candidate',
    maturity: 'Candidate (C04 History)',
    status: 'candidate',
    description:
      'Quy trình ứng viên được trích xuất tự động từ lịch sử xử lý sự cố của Operator (C04) và bản ghi thao tác mẫu (C05): Mở trang cá nhân → Quét tag 6 số → Khớp mã băm → Cập nhật Journal mà không đăng lại.',
    nodes: [
      { id: 'cnd-1', stepNumber: 1, title: '1. Nhận Publication có trạng thái UNKNOWN', kind: 'trigger', inputSchema: 'PublicationId', outputSchema: 'JournalEntry', status: 'valid', adapterName: 'miro/publishing/journal' },
      { id: 'cnd-2', stepNumber: 2, title: '2. Quét Read-only Trang cá nhân Actor', kind: 'rea_eye_read', inputSchema: 'ActorHandle + Tag6', outputSchema: 'MatchedEyeRecord?', status: 'valid', adapterName: 'read_via_eye' },
      { id: 'cnd-3', stepNumber: 3, title: '3. Chốt trạng thái Verified hoặc Cho phép Đăng mới', kind: 'reconcile', inputSchema: 'MatchedEyeRecord?', outputSchema: 'ReconcileReceipt', status: 'valid', adapterName: 'miro/publishing/reconciler' },
    ],
    runs: [],
  },
];

const INITIAL_DAY_PLAN_SLOTS: ScenarioDayPlanSlot[] = [
  {
    id: 'slot-01',
    projectId: 'proj-kans-377',
    timeSlot: '08:30',
    platform: 'Threads',
    account: '@kemkhongta',
    title: 'Suất sáng: Điểm tin 3 hoạt chất dưỡng sáng KANS 377',
    status: 'Verified',
    linkedPublicationId: 'pub-kans-fb-03',
    note: 'ĐẠT · Đã xác minh biên nhận lúc 08:32 (post_id: thr-992817263).',
  },
  {
    id: 'slot-02',
    projectId: 'proj-kans-377',
    timeSlot: '12:10',
    platform: 'Facebook',
    account: 'KANS Skincare Vietnam Community',
    title: 'Suất trưa: Reels 48s Cận cảnh chất kem & bảng thành phần',
    status: 'Verified',
    linkedPublicationId: 'pub-kans-fb-03',
    note: 'ĐẠT · Đã xác minh biên nhận (fb-reel-129481029384710).',
  },
  {
    id: 'slot-03',
    projectId: 'proj-kans-377',
    timeSlot: '13:40',
    platform: 'Threads',
    account: '@kemkhongta',
    title: 'Suất chiều: Video Review KANS 377 Góc Khoa học (Tag #377901)',
    status: 'Unknown Needs Reconcile',
    linkedPublicationId: 'pub-kans-threads-01',
    linkedTaskId: 'task-threads-post-04',
    note: 'UNKNOWN sau submit · Đang khóa replay, cần bấm Đối soát REA-MẮT.',
  },
  {
    id: 'slot-04',
    projectId: 'proj-kans-377',
    timeSlot: '15:00',
    platform: 'TikTok',
    account: '@haodaojrk5',
    title: 'Suất chiều: Video Review KANS 377 v2 (Tag #377902)',
    status: 'Pending',
    linkedPublicationId: 'pub-kans-tiktok-02',
    linkedTaskId: 'task-kans-pub-02',
    note: 'Đang chờ Operator phê duyệt Write Gate (appr-kans-tiktok-01).',
  },
  {
    id: 'slot-05',
    projectId: 'proj-kans-377',
    timeSlot: '20:00',
    platform: 'Threads',
    account: '@kemkhongta',
    title: 'Suất tối: Hỏi đáp 5 lưu ý khi kết hợp 377 vào chu trình tối',
    status: 'Deferred',
    note: 'Tạm hoãn tự động (Deferred) cho tới khi suất 13:40 của @kemkhongta được đối soát xong.',
  },
];

const INITIAL_BROWSER_PROFILES: ScenarioBrowserProfile[] = [
  {
    id: 'profile-20',
    name: 'Chrome Profile 20 (Primary Production Profile)',
    chromeDir: '--profile-directory="Profile 20"',
    status: 'Connected via REA-MẮT Gateway',
    leaseOwner: 'Miro Browser Gateway (inst-d01ea6bd)',
    bridgePort: 18767,
    activeTabId: 'tab-13029',
    tabs: [
      {
        id: 'tab-13029',
        platform: 'TikTok Studio',
        title: 'TikTok Studio — Tải lên video (@haodaojrk5)',
        url: 'https://www.tiktok.com/tiktokstudio/upload',
        actorAccount: '@haodaojrk5',
        actorVerified: true,
        lastEyeScan: '35 giây trước (Fresh)',
      },
      {
        id: 'tab-13030',
        platform: 'Threads',
        title: 'Threads — Trang cá nhân @kemkhongta',
        url: 'https://www.threads.net/@kemkhongta',
        actorAccount: '@kemkhongta',
        actorVerified: true,
        lastEyeScan: '2 phút trước (Cần quét対 soát #377901)',
      },
      {
        id: 'tab-13031',
        platform: 'TikTok Search',
        title: 'Tìm kiếm: KANS 377 serum — TikTok',
        url: 'https://www.tiktok.com/search?q=KANS%20377',
        actorAccount: '@haodaojrk5',
        actorVerified: true,
        lastEyeScan: '1 phút trước (11/15 records)',
      },
      {
        id: 'tab-13032',
        platform: 'Facebook Reels',
        title: 'Meta Business Suite — KANS Skincare Vietnam',
        url: 'https://business.facebook.com/latest/posts/published_posts',
        actorAccount: 'KANS Skincare Vietnam Community',
        actorVerified: true,
        lastEyeScan: '12:11 (Verified #377884)',
      },
    ],
    eyeRecords: [
      {
        id: 'eye-rec-01',
        author: '@kans.official.vn',
        tag: '377101',
        url: 'https://www.tiktok.com/@kans.official.vn/video/7711654770578083093',
        post_id: '7711654770578083093',
        has_video: true,
        text: 'Bộ 3 dưỡng sáng KANS 377: Phenylethyl Resorcinol + Niacinamide + Tranexamic Acid chính hãng.',
        capturedAt: '14:15:22',
        tabId: 'tab-13031',
        fresh: true,
      },
      {
        id: 'eye-rec-02',
        author: '@matmoithattha',
        tag: '377102',
        url: 'https://www.tiktok.com/@matmoithattha/video/7711982341029384712',
        post_id: '7711982341029384712',
        has_video: true,
        text: 'Test thực tế độ thấm của serum KANS 377 sau 15 giây trên nền da hỗn hợp thiên dầu.',
        capturedAt: '14:16:05',
        tabId: 'tab-13031',
        fresh: true,
      },
      {
        id: 'eye-rec-03',
        author: '@kemkhongta',
        tag: '377800',
        url: 'https://www.threads.net/@kemkhongta/post/C_kans377_morning',
        post_id: 'C_kans377_morning',
        has_video: false,
        text: 'Điểm tin sáng: Vì sao hoạt chất 377 cần đi cùng Niacinamide để khóa sắc tố đa tầng? #377800',
        capturedAt: '08:32:10',
        tabId: 'tab-13030',
        fresh: true,
      },
    ],
  },
  {
    id: 'profile-7',
    name: 'Chrome Profile 7 (YouTube Long-form & Shorts)',
    chromeDir: '--profile-directory="Profile 7"',
    status: 'Standby',
    leaseOwner: 'None (Idle)',
    bridgePort: 18768,
    activeTabId: 'tab-yt-01',
    tabs: [
      {
        id: 'tab-yt-01',
        platform: 'YouTube Studio',
        title: 'YouTube Studio — Kênh Bảnh Love You',
        url: 'https://studio.youtube.com/',
        actorAccount: 'Bảnh Love You',
        actorVerified: true,
        lastEyeScan: 'Hôm qua',
      },
    ],
    eyeRecords: [],
  },
];

const INITIAL_DESKTOP_WINDOWS: ScenarioDesktopWindow[] = [
  {
    id: 'win-capcut',
    appTitle: 'CapCut Desktop — Dự án KANS_377_Scientific_Review_v2',
    processName: 'CapCut.exe',
    hwnd: '0x001408A2',
    executionEpoch: 'epoch-20261128-05',
    ownershipState: 'agent_owns_execution',
    status: 'Active Lease',
    lastReceipt: 'Exported MP4 1080x1920 (sha256:8f9a…21c) lúc 14:35:02',
  },
  {
    id: 'win-explorer',
    appTitle: 'File Explorer — C:\\Miro\\media\\kans-377\\',
    processName: 'explorer.exe',
    hwnd: '0x0009041C',
    executionEpoch: 'epoch-20261128-05',
    ownershipState: 'agent_owns_execution',
    status: 'Observed',
    lastReceipt: 'Verified 4 files, 1 missing file (voice_take_01_raw_moved.wav)',
  },
  {
    id: 'win-notepad',
    appTitle: 'Notepad — KANS_377_Caption_Checklist.txt',
    processName: 'notepad.exe',
    hwnd: '0x002105F0',
    executionEpoch: 'epoch-20261128-04',
    ownershipState: 'ownership_acknowledged',
    status: 'Observed',
    lastReceipt: 'Read-only snapshot khớp nội dung rev-4',
  },
];

const INITIAL_DEMONSTRATIONS: ScenarioDemonstration[] = [
  {
    id: 'demo-kans-export',
    title: 'Thao tác mẫu: Đối soát tag 6 số trên Threads & Xuất file CapCut 1080p',
    sourceEnv: 'Browser + CapCut Desktop',
    capturedAt: 'Hôm nay 09:40',
    stepCount: 9,
    extractedCandidateWorkflowId: 'wf-candidate-threads',
    confidence: '94% (9/9 bước ánh xạ được sang Adapter)',
    summary:
      'Người dùng thực hiện mẫu thao tác mở tab Threads @kemkhongta, tìm mã tag 6 số ở cuối bài để xác nhận bài đã lên mà không bấm đăng lại.',
  },
];

const INITIAL_KNOWLEDGE_AND_SKILLS: ScenarioSkillOrKnowledge[] = [
  {
    id: 'kn-tier5-eye-gate',
    title: 'Luật Cổng Duyệt REA-MẮT & Chống Đăng Trùng (Eye Gate v3)',
    kind: 'Validated Capability',
    maturityTier: 5,
    scope: 'Toàn bộ thao tác WRITE trên Threads, TikTok, Facebook, YouTube',
    provenance: 'docs/PLATFORM_RUNBOOK.md & docs/security/eye-gate.md',
    contradictoryEvidence: 'Không có (0 vi phạm trong 140 lần chạy kiểm thử)',
    staleness: 'Fresh (< 24h)',
    applicability: 'Bắt buộc cho mọi adapter trước khi chạm nút Post / Submit.',
    failureConditions: 'Tự động khóa (Fail-closed) nếu tab quá 15 phút chưa quét lại hoặc lệch Actor.',
    validationCasesPassed: '24/24 test cases (pytest tests/test_no_direct_browser.py)',
    version: 'v3.2.0',
    rollbackVersion: 'v3.1.4',
    summary: 'Mắt đọc trước (read_via_eye) → Não đối chiếu Actor & Journal → Tay bấm 1 lần (write_via_adapter) → Mắt đọc lại Receipt.',
  },
  {
    id: 'sk-tier4-kans-hook',
    title: 'Kỹ năng Phân tách Hook Khoa học Da liễu & Ánh xạ 16 Shots (KANS 377)',
    kind: 'Candidate Skill',
    maturityTier: 4,
    scope: 'Dự án Dược mỹ phẩm & Skincare Review (proj-kans-377)',
    provenance: 'Rút trích từ phiên nghiên cứu res-kans-kol & phân tích ana-kans-01',
    contradictoryEvidence: 'Cần lưu ý không áp dụng cho video livestream bán hàng giá rẻ.',
    staleness: 'Fresh (< 24h)',
    applicability: 'Dùng khi chuyển từ bảng phân tích shot sang kịch bản 45s–60s.',
    failureConditions: 'Khi video nguồn chỉ có luồng Audio-only (Level 1) mà không có hình B-roll.',
    validationCasesPassed: '11/12 test cases (Đang chờ Operator promote lên Tier 5)',
    version: 'v0.9-rc2',
    rollbackVersion: 'v0.8',
    summary: 'Tự động chia video 48s thành 4 cụm: Macro Hook (3s) → Sơ đồ 3 hoạt chất (6s) → Test độ thấm 15s (9s) → Hướng dẫn chu trình & chống nắng (30s).',
  },
  {
    id: 'ex-tier3-unknown-threads',
    title: 'Bài học Kinh nghiệm: Xử lý Mất kết nối sau khi bấm Post trên Threads',
    kind: 'Experience',
    maturityTier: 3,
    scope: 'Adapter Threads (Profile 20 · @kemkhongta)',
    provenance: 'Sự cố thực tế tại task-threads-post-04 (Epoch 20261128-02)',
    contradictoryEvidence: 'Trong 80% trường hợp mất kết nối ở giây thứ 4, bài đăng thực chất ĐÃ LÊN thành công trên server Threads.',
    staleness: 'Fresh (< 24h)',
    applicability: 'Khi gặp trạng thái UNKNOWN sau submit.',
    failureConditions: 'Nếu tự động replay ngay lập tức sẽ gây đăng trùng 2 bài.',
    validationCasesPassed: 'Đã kiểm chứng trên 6 phiên đối soát',
    version: 'v1.1',
    rollbackVersion: 'v1.0',
    summary: 'Luôn giữ trạng thái UNKNOWN, tạm hoãn slot kế tiếp của cùng tài khoản và chạy read_via_eye tìm tag 6 số trên trang cá nhân.',
  },
  {
    id: 'ev-tier2-inci-377',
    title: 'Hồ sơ Bằng chứng Hoạt chất Phenylethyl Resorcinol (377) + Tranexamic Acid',
    kind: 'Evidence',
    maturityTier: 2,
    scope: 'Kho bằng chứng Chiến dịch KANS 377',
    provenance: 'OCR từ vỏ hộp ast-kans-kol-01 + Tài liệu INCI Decoder',
    contradictoryEvidence: 'Cần kèm khuyến nghị chống nắng phổ rộng ban ngày.',
    staleness: 'Fresh (< 24h)',
    applicability: 'Làm nguồn trích dẫn cho phụ đề và bình luận giải thích.',
    failureConditions: 'Cấm suy diễn thành cam kết trị nám y khoa.',
    validationCasesPassed: 'Verified SHA-256',
    version: 'v2.0',
    rollbackVersion: 'v1.0',
    summary: 'Tập hợp bằng chứng hình ảnh OCR và trích dẫn công dụng dưỡng sáng an toàn.',
  },
];

const INITIAL_CAPABILITY_GROUPS: ScenarioCapabilityGroup[] = [
  { id: 'cap-01', code: 'G01', title: 'Browser Gateway & REA-MẮT Eye Collectors', category: 'Perception & Action', status: 'Available', adapterPath: 'miro/browser/gateway.py', doctorCheck: 'PASS · Port 18767 Online · Profile 20 Connected' },
  { id: 'cap-02', code: 'G02', title: 'Media Intelligence (Shot Cut, OCR, Audio Stems)', category: 'Media & Studio', status: 'Partial', adapterPath: 'miro/media_intel', doctorCheck: 'PARTIAL · Visual/OCR/Demucs OK · Thiếu gói Sherpa ONNX STT local', gapNote: 'Cài đặt model sherpa-onnx-zipformer-vi để nâng 3 video phụ từ Level 1 lên Level 2.' },
  { id: 'cap-03', code: 'G03', title: 'Safe Publishing & Journal Reconciler', category: 'Publishing', status: 'Available', adapterPath: 'miro/publishing', doctorCheck: 'PASS · Write Gate & Duplicate Guard Active' },
  { id: 'cap-04', code: 'G04', title: 'Desktop Window Control & Lease Manager', category: 'Perception & Action', status: 'Available', adapterPath: 'miro/desktop', doctorCheck: 'PASS · Win32 Lease & Epoch Tracking Active' },
  { id: 'cap-05', code: 'G05', title: 'Creative Studio & Multi-track Timeline Render', category: 'Media & Studio', status: 'Available', adapterPath: 'miro/studio', doctorCheck: 'PASS · FFmpeg Render & SHA-256 Artifact Registry OK' },
  { id: 'cap-06', code: 'G06', title: 'Paid VLM & AI Video Remake Generator', category: 'Media & Studio', status: 'Conditional', adapterPath: 'miro/media_intel/vlm', doctorCheck: 'CONDITIONAL · Yêu cầu require_generation_approval cho từng task', gapNote: 'Đang khóa auto-run theo luật cứng REA-MEDIA.' },
];

const INITIAL_COMPOSITE_CAPABILITIES: ScenarioCompositeCapability[] = [
  { code: 'C01', title: 'Prompt-to-Campaign Orchestration', status: 'Verified', involvedModules: ['AI Workspace', 'Projects', 'Tasks'], description: 'Biến yêu cầu tự nhiên thành kế hoạch đa bước gắn ngữ cảnh dự án KANS 377.', kans377Evidence: 'conv-kans-main → task-kans-crawl-01' },
  { code: 'C02', title: 'REA-MẮT Competitive Video Intelligence', status: 'Verified', involvedModules: ['Browser Profile 20', 'Research', 'Media Intel'], description: 'Đọc tín hiệu video KOL qua Eye Collector kết hợp cắt cảnh và tách Observation vs Hypothesis.', kans377Evidence: 'res-kans-kol + ana-kans-01 (19 shots)' },
  { code: 'C03', title: 'Evidence-to-Script & Storyboard Synthesis', status: 'Verified', involvedModules: ['Research', 'Creative Studio'], description: 'Chuyển hóa bằng chứng shot và phản chứng thành 3 góc kịch bản và bảng phân cảnh 16 shots.', kans377Evidence: 'stu-kans-review-01 (Stages 01–05)' },
  { code: 'C04', title: 'Task History to Candidate Workflow Extraction', status: 'Prototype Interactive', involvedModules: ['Tasks', 'Workflows', 'Skills'], description: 'Rút trích chuỗi bước thực thi thành công thành quy trình mẫu có thể tái sử dụng.', kans377Evidence: 'wf-candidate-threads' },
  { code: 'C05', title: 'Human Demonstration to Workflow Capture', status: 'Prototype Interactive', involvedModules: ['Browser', 'Desktop', 'Workflows'], description: 'Quan sát thao tác mẫu của người dùng trên trình duyệt & CapCut để sinh Candidate Workflow.', kans377Evidence: 'demo-kans-export' },
  { code: 'C06', title: 'Multi-Stage Video Production & Timeline Assembly', status: 'Verified', involvedModules: ['Library', 'Creative Studio', 'Video Editor'], description: 'Lắp ráp footage, voiceover, nhạc nền, phụ đề trên timeline 5 tracks và xuất MP4 có mã băm.', kans377Evidence: 'ast-kans-render-v2 (sha256:8f9a…21c)' },
  { code: 'C07', title: 'Approval-Gated Multi-Platform Publishing', status: 'Verified', involvedModules: ['Publishing', 'Approvals', 'Browser Gateway'], description: 'Kiểm tra chống trùng, xác minh Actor, duyệt Fingerprint + Revision rồi mới ghi qua Adapter.', kans377Evidence: 'pub-kans-tiktok-02 + appr-kans-tiktok-01' },
  { code: 'C08', title: 'UNKNOWN Post-Submit Read-Only Reconciliation', status: 'Verified', involvedModules: ['Publishing', 'Browser Eye', 'Schedules'], description: 'Khóa replay khi mất kết nối sau submit và đối soát biên nhận bằng tag 6 số qua REA-MẮT.', kans377Evidence: 'pub-kans-threads-01 (#377901)' },
  { code: 'C09', title: 'Seamless Human Takeover & Return Handshake', status: 'Verified', involvedModules: ['Live Workspace', 'Browser', 'Desktop'], description: 'Chuyển giao quyền điều khiển 5 trạng thái giữa Agent và Người dùng kèm kiểm tra lệch trạng thái.', kans377Evidence: 'Profile 20 Lease Handshake' },
  { code: 'C10', title: 'Day-Plan Slot Scheduling & Drift Recovery', status: 'Verified', involvedModules: ['Schedules', 'Publishing', 'Tasks'], description: 'Lập lịch đăng theo khung giờ, tự động hoãn (Defer) suất kế tiếp nếu suất trước đang UNKNOWN.', kans377Evidence: 'slot-03 → slot-05 (@kemkhongta)' },
  { code: 'C11', title: '5-Tier Knowledge & Skill Promotion Pipeline', status: 'Prototype Interactive', involvedModules: ['Knowledge', 'Experience', 'Skills'], description: 'Thăng cấp từ lịch sử thô → Bằng chứng → Kinh nghiệm → Kỹ năng ứng viên → Năng lực chuẩn.', kans377Evidence: 'sk-tier4-kans-hook → kn-tier5-eye-gate' },
  { code: 'C12', title: 'Capability Doctor & Epistemic Gap Diagnosis', status: 'Verified', involvedModules: ['Capabilities', 'Runtime', 'Media Intel'], description: 'Chẩn đoán thiếu hụt gói phụ thuộc (như Sherpa STT) và giữ nhãn PARTIAL trung thực.', kans377Evidence: 'cap-02 + ana-kans-02' },
  { code: 'C13', title: 'End-to-End Campaign Evaluation & Audit Trail', status: 'Prototype Interactive', involvedModules: ['Activity', 'Capabilities', 'Overview'], description: 'Đánh giá độ phủ 13 năng lực hợp thành và truy vết toàn bộ biên nhận thực thi.', kans377Evidence: 'KANS 377 Full Campaign Ledger' },
];

/* ============================================================================
   4. SCENARIO CONTEXT INTERFACE & PROVIDER IMPLEMENTATION
   ============================================================================ */

export interface MiroScenarioContextValue {
  // Active Selection & Cross-Screen Journey Context
  activeProjectId: string;
  setActiveProjectId: (id: string) => void;
  activeProject: ScenarioProject;

  selectedAssetId: string;
  setSelectedAssetId: (id: string) => void;
  selectedAsset: ScenarioAsset;

  selectedAnalysisId: string;
  setSelectedAnalysisId: (id: string) => void;
  selectedAnalysis: ScenarioMediaAnalysis;

  selectedStudioProjectId: string;
  setSelectedStudioProjectId: (id: string) => void;
  selectedStudioProject: ScenarioStudioProject;

  selectedTaskId: string;
  setSelectedTaskId: (id: string) => void;
  selectedTask: ScenarioTask;

  selectedWorkflowId: string;
  setSelectedWorkflowId: (id: string) => void;
  selectedWorkflow: ScenarioWorkflow;

  selectedResearchId: string;
  setSelectedResearchId: (id: string) => void;
  selectedResearch: ScenarioResearchSession;

  selectedPublicationId: string;
  setSelectedPublicationId: (id: string) => void;
  selectedPublication: ScenarioPublication;

  // Shell & UI Modes
  sidebarMode: SidebarMode;
  setSidebarMode: (mode: SidebarMode) => void;
  cycleSidebarMode: () => void;

  focusMode: boolean;
  setFocusMode: (val: boolean) => void;
  toggleFocusMode: () => void;

  favorites: string[];
  toggleFavorite: (path: string) => void;
  isFavorite: (path: string) => boolean;

  recentDestinations: { path: string; label: string; timestamp: string }[];
  recordDestination: (path: string, label: string) => void;

  // Global Modals & Drawers State
  resourcePickerOpen: boolean;
  setResourcePickerOpen: (open: boolean) => void;
  artifactViewerOpen: boolean;
  setArtifactViewerOpen: (open: boolean, assetId?: string) => void;
  evidenceInspectorOpen: boolean;
  setEvidenceInspectorOpen: (open: boolean, analysisId?: string) => void;
  remoteCompanionOpen: boolean;
  setRemoteCompanionOpen: (open: boolean) => void;
  notificationCenterOpen: boolean;
  setNotificationCenterOpen: (open: boolean) => void;

  // Four-Dimensional State Simulation & Safety Ownership
  fourDimPreset: FourDimScenarioPresetId;
  setFourDimPreset: (preset: FourDimScenarioPresetId) => void;
  fourDimState: FourDimStateSnapshot;

  ownershipStatus: OwnershipStatus;
  setOwnershipStatus: (status: OwnershipStatus) => void;
  requestHumanTakeover: () => void;
  acknowledgeAndReturnToAgent: () => void;

  stopPhase: StopPhaseStatus;
  requestTwoPhaseStop: (taskId?: string) => void;
  resetStopPhase: () => void;

  // Collections of Entities
  projects: ScenarioProject[];
  conversations: ScenarioConversation[];
  executionStrategies: ExecutionStrategySpec[];
  tasks: ScenarioTask[];
  researchSessions: ScenarioResearchSession[];
  collections: ScenarioCollection[];
  assets: ScenarioAsset[];
  mediaAnalyses: ScenarioMediaAnalysis[];
  studioProjects: ScenarioStudioProject[];
  publications: ScenarioPublication[];
  approvals: ScenarioApproval[];
  workflows: ScenarioWorkflow[];
  dayPlanSlots: ScenarioDayPlanSlot[];
  browserProfiles: ScenarioBrowserProfile[];
  desktopWindows: ScenarioDesktopWindow[];
  demonstrations: ScenarioDemonstration[];
  knowledgeItems: ScenarioSkillOrKnowledge[];
  capabilityGroups: ScenarioCapabilityGroup[];
  compositeCapabilities: ScenarioCompositeCapability[];

  // Interactive State Mutations (Cross-Screen Actions)
  // NOTE (DEMO shell): approve/reconcile ở đây chỉ mutate scenario state,
  // không gọi BE, không tạo receipt thật. Receipt demo luôn gắn nhãn DEMO.
  approveRequest: (approvalId: string) => void;
  rejectRequest: (approvalId: string) => void;
  revokeApproval: (approvalId: string) => void;
  reconcilePublicationViaEye: (publicationId: string) => Promise<void>;
  reconcileError: string | null;
  relinkMissingAsset: (assetId: string) => void;
  archivedAssetIds: string[];
  archiveAsset: (assetId: string) => void;
  promoteCandidateSkill: (skillId: string) => void;
  promoteCandidateWorkflow: (workflowId: string) => void;
  advanceStudioStage: (studioProjectId: string, stageNumber: number) => void;
  setStudioProductionMethod: (studioProjectId: string, method: ProductionMethodId) => void;
  triggerQuickPromptTask: (promptText: string, strategy?: ExecutionStrategyId) => string;
}

const MiroScenarioContext = createContext<MiroScenarioContextValue | null>(null);

// DEMO-only persistence (interactive demo, isolated from production):
// writes live in React state + localStorage under `miro-demo-scenario-v1-*`.
// Not a production DB, does not fake any API.
const DEMO_Persist_PREFIX = 'miro-demo-scenario-v1-';

// Batch 00.1 — Data Honesty gate: scenario data chỉ xuất hiện khi demo được bật
// tường minh (env NEXT_PUBLIC_MIRO_DEMO=1, localStorage miro-demo-mode=1,
// hoặc URL ?demo=1). Mặc định TẮT → provider trả rỗng trung thực, BE là source
// of truth. Không xóa localStorage mù quáng — chỉ không đọc seed vào state.
export function isScenarioDemoEnabled(): boolean {
  // TRUNG THUC TUYET DOI (theo yeu cau nguoi dung): khong con du lieu gia nao
  // duoc phat len UI trong moi truong nao. Ke ca ?demo=1 / localStorage /
  // NEXT_PUBLIC_MIRO_DEMO deu bi bo qua. Provider luon tra danh sach rong;
  // BE la nguon du lieu duy nhat. Cac INITIAL_* seed ben duoi chi con nhu
  // dinh nghia type/hang so ky thuat, khong con duoc nap vao state.
  return false;
}
function loadDemoPersist<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(DEMO_Persist_PREFIX + key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}
function saveDemoPersist(key: string, value: unknown) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_Persist_PREFIX + key, JSON.stringify(value));
  } catch {
    // DEMO-only: ignore quota/serialization errors.
  }
}

export function MiroScenarioProvider({ children }: { children: React.ReactNode }) {
  // Batch 00.1 — Data Honesty gate: mặc định TẮT demo → lists rỗng trung thực.
  // Bật tường minh qua NEXT_PUBLIC_MIRO_DEMO=1 | localStorage miro-demo-mode=1 | URL ?demo=1.
  const demoOn = isScenarioDemoEnabled();
  const pick = <T,>(seed: T[]): T[] => (demoOn ? seed : []);
  const pickPersist = <T,>(key: string, seed: T[]): T[] =>
    (demoOn ? loadDemoPersist(key, seed) : []);
  const [projects, setProjects] = useState<ScenarioProject[]>(() => pick(INITIAL_PROJECTS));
  const [conversations, setConversations] = useState<ScenarioConversation[]>(() => pick(INITIAL_CONVERSATIONS));
  const [tasks, setTasks] = useState<ScenarioTask[]>(() => pickPersist('tasks', INITIAL_TASKS));
  const [researchSessions] = useState<ScenarioResearchSession[]>(() => pick(INITIAL_RESEARCH_SESSIONS));
  const [collections] = useState<ScenarioCollection[]>(() => pick(INITIAL_COLLECTIONS));
  const [assets, setAssets] = useState<ScenarioAsset[]>(() => pick(INITIAL_ASSETS));
  const [mediaAnalyses] = useState<ScenarioMediaAnalysis[]>(() => pick(INITIAL_MEDIA_ANALYSES));
  const [studioProjects, setStudioProjects] = useState<ScenarioStudioProject[]>(() => pickPersist('studioProjects', INITIAL_STUDIO_PROJECTS));
  const [publications, setPublications] = useState<ScenarioPublication[]>(() => pickPersist('publications', INITIAL_PUBLICATIONS));
  const [approvals, setApprovals] = useState<ScenarioApproval[]>(() => pickPersist('approvals', INITIAL_APPROVALS));
  const [workflows, setWorkflows] = useState<ScenarioWorkflow[]>(() => pick(INITIAL_WORKFLOWS));
  const [dayPlanSlots, setDayPlanSlots] = useState<ScenarioDayPlanSlot[]>(() => pick(INITIAL_DAY_PLAN_SLOTS));
  const [browserProfiles] = useState<ScenarioBrowserProfile[]>(() => pick(INITIAL_BROWSER_PROFILES));
  const [desktopWindows, setDesktopWindows] = useState<ScenarioDesktopWindow[]>(() => pick(INITIAL_DESKTOP_WINDOWS));
  const [demonstrations] = useState<ScenarioDemonstration[]>([]); // TRUNG THUC: khong dung seed
  const [knowledgeItems, setKnowledgeItems] = useState<ScenarioSkillOrKnowledge[]>(() => pick(INITIAL_KNOWLEDGE_AND_SKILLS));
  // Batch 00.1 — taxonomy/capability là định nghĩa tĩnh, không phải dữ liệu người dùng → giữ nguyên.
  const [capabilityGroups] = useState<ScenarioCapabilityGroup[]>([]); // TRUNG THUC: lay tu BE /platforms
  const [compositeCapabilities] = useState<ScenarioCompositeCapability[]>([]); // TRUNG THUC: BE chua co composite endpoint
  const [reconcileError, setReconcileError] = useState<string | null>(null);

  // Active IDs
  const [activeProjectId, setActiveProjectId] = useState<string>('proj-kans-377');
  const [selectedAssetId, setSelectedAssetId] = useState<string>(() => '');
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>('ana-kans-01');
  const [selectedStudioProjectId, setSelectedStudioProjectId] = useState<string>('stu-kans-review-01');
  const [selectedTaskId, setSelectedTaskId] = useState<string>('task-kans-pub-02');
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<string>('wf-kans-daily-radar');
  const [selectedResearchId, setSelectedResearchId] = useState<string>('res-kans-kol');
  const [selectedPublicationId, setSelectedPublicationId] = useState<string>('pub-kans-threads-01');

  // Shell & UI states
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>(() => loadDemoPersist('sidebarMode', 'expanded'));
  const [focusMode, setFocusMode] = useState<boolean>(false);
  const [favorites, setFavorites] = useState<string[]>([
    '/workspace',
    '/projects/proj-kans-377',
    '/studio',
    '/publishing',
    '/live',
  ]);
  const [recentDestinations, setRecentDestinations] = useState<
    { path: string; label: string; timestamp: string }[]
  >([
    { path: '/projects/proj-kans-377', label: 'Chiến dịch KANS 377', timestamp: '14:42' },
    { path: '/media-intelligence/analyses/ana-kans-01', label: 'Phân tích 19 Shots KANS 377', timestamp: '14:38' },
    { path: '/studio/projects/stu-kans-review-01', label: 'Studio: Review KANS 377 (48s)', timestamp: '14:35' },
    { path: '/publishing/pub-kans-threads-01', label: 'Đối soát Threads @kemkhongta', timestamp: '14:30' },
  ]);

  // Global Modals & Drawers
  const [resourcePickerOpen, setResourcePickerOpen] = useState<boolean>(false);
  const [artifactViewerOpen, setArtifactViewerOpenState] = useState<boolean>(false);
  const [evidenceInspectorOpen, setEvidenceInspectorOpenState] = useState<boolean>(false);
  const [remoteCompanionOpen, setRemoteCompanionOpen] = useState<boolean>(false);
  const [notificationCenterOpen, setNotificationCenterOpen] = useState<boolean>(false);

  // 4-Dim & Safety Ownership
  const [fourDimPreset, setFourDimPreset] = useState<FourDimScenarioPresetId>('normal');
  const [ownershipStatus, setOwnershipStatus] = useState<OwnershipStatus>(() => loadDemoPersist('ownership', 'agent_owns_execution'));
  const [stopPhase, setStopPhase] = useState<StopPhaseStatus>(() => loadDemoPersist('tasksStopPhase', 'running'));

  // DEMO-only: archived asset ids for the interactive Library demo.
  const [archivedAssetIds, setArchivedAssetIds] = useState<string[]>(() => loadDemoPersist('archivedAssetIds', []));

  // DEMO-only persist: save interactive writes to localStorage (reload keeps state).
  useEffect(() => { saveDemoPersist('sidebarMode', sidebarMode); }, [sidebarMode]);
  useEffect(() => { saveDemoPersist('approvals', approvals); }, [approvals]);
  useEffect(() => { saveDemoPersist('publications', publications); }, [publications]);
  useEffect(() => { saveDemoPersist('tasks', tasks); }, [tasks]);
  useEffect(() => { saveDemoPersist('tasksStopPhase', stopPhase); }, [stopPhase]);
  useEffect(() => { saveDemoPersist('ownership', ownershipStatus); }, [ownershipStatus]);
  useEffect(() => { saveDemoPersist('selectedAssetId', selectedAssetId); }, [selectedAssetId]);
  useEffect(() => { saveDemoPersist('archivedAssetIds', archivedAssetIds); }, [archivedAssetIds]);

  const cycleSidebarMode = useCallback(() => {
    setSidebarMode((prev) =>
      prev === 'expanded' ? 'compact' : prev === 'compact' ? 'hidden' : 'expanded'
    );
  }, []);

  const toggleFocusMode = useCallback(() => {
    setFocusMode((prev) => !prev);
  }, []);

  const toggleFavorite = useCallback((path: string) => {
    setFavorites((prev) => {
      if (prev.includes(path)) return prev.filter((p) => p !== path);
      if (prev.length >= 5) return [...prev.slice(1), path];
      return [...prev, path];
    });
  }, []);

  const isFavorite = useCallback(
    (path: string) => favorites.includes(path),
    [favorites]
  );

  const recordDestination = useCallback((path: string, label: string) => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    setRecentDestinations((prev) => {
      const filtered = prev.filter((item) => item.path !== path);
      return [{ path, label, timestamp: hhmm }, ...filtered].slice(0, 5);
    });
  }, []);

  const setArtifactViewerOpen = useCallback((open: boolean, assetId?: string) => {
    if (assetId) setSelectedAssetId(assetId);
    setArtifactViewerOpenState(open);
  }, []);

  const setEvidenceInspectorOpen = useCallback((open: boolean, analysisId?: string) => {
    if (analysisId) setSelectedAnalysisId(analysisId);
    setEvidenceInspectorOpenState(open);
  }, []);

  const requestHumanTakeover = useCallback(() => {
    setOwnershipStatus((prev) =>
      prev === 'agent_owns_execution'
        ? 'takeover_requested'
        : prev === 'takeover_requested'
        ? 'human_owns_resource'
        : 'human_owns_resource'
    );
    setDesktopWindows((prev) =>
      prev.map((w, i) => (i === 0 ? { ...w, ownershipState: 'human_owns_resource', status: 'Human Override' } : w))
    );
  }, []);

  const acknowledgeAndReturnToAgent = useCallback(() => {
    setOwnershipStatus('agent_owns_execution');
    setDesktopWindows((prev) =>
      prev.map((w, i) => (i === 0 ? { ...w, ownershipState: 'agent_owns_execution', status: 'Active Lease' } : w))
    );
  }, []);

  const requestTwoPhaseStop = useCallback((taskId?: string) => {
    setStopPhase((prev) => (prev === 'running' ? 'cancel_requested' : 'worker_stopped'));
    setFourDimPreset('cancel_requested');
    if (taskId) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'cancel_requested',
                progressLabel: 'Cancel Requested (Pha 1/2: Đang lưu Journal)',
              }
            : t
        )
      );
    }
  }, []);

  const resetStopPhase = useCallback(() => {
    setStopPhase('running');
    setFourDimPreset('normal');
  }, []);

  // Mutation: Approve Request (DEMO shell — chỉ mutate approval đúng id + entity liên kết thật).
  // Không tạo receipt thật: postId demo gắn nhãn demo-receipt, KHÔNG giả dạng receipt BE.
  // Không flip Verified/completed ở đây — Verified chỉ khi BE publish + read_via_eye có receipt thật.
  const approveRequest = useCallback(
    (approvalId: string) => {
      const target = approvals.find((a) => a.id === approvalId);
      if (!target || target.status !== 'pending') return;
      const nowIso = new Date().toISOString();
      const linkedPublicationId = target.publicationId;
      const linkedTaskId = target.taskId;
      const demoPostId = `demo-receipt-${approvalId}`;
      setApprovals((prev) =>
        prev.map((a) =>
          a.id === approvalId
            ? { ...a, status: 'approved' as const, resolvedAt: `Vừa xong (Approved by Operator) · ${nowIso}` }
            : a
        )
      );
      if (linkedPublicationId) {
        setPublications((prev) =>
          prev.map((p) =>
            p.id === linkedPublicationId
              ? {
                  ...p,
                  receiptUrl: undefined,
                  postId: demoPostId,
                  submittedAt: nowIso,
                  reconcileNote:
                    'DEMO receipt, không phải BE: approval demo đã ghi nhận, chờ BE /api/threads/publish + read_via_eye để có receipt thật.',
                  attempts: [
                    ...p.attempts,
                    {
                      id: `pat-demo-approve-${approvalId}-${Date.now()}`,
                      timestamp: nowIso,
                      action: `demo_approve (${approvalId})`,
                      outcome: `DEMO · intent đã duyệt, chưa post thật (postId demo: ${demoPostId})`,
                    },
                  ],
                }
              : p
          )
        );
      }
      if (linkedTaskId) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === linkedTaskId
              ? {
                  ...t,
                  progressLabel: 'DEMO · Intent đã duyệt, chờ BE post + receipt thật',
                  currentStepLabel: `DEMO · Approved ${approvalId}, chưa xác minh receipt (${demoPostId})`,
                }
              : t
          )
        );
      }
      if (linkedPublicationId) {
        setDayPlanSlots((prev) =>
          prev.map((s) =>
            s.linkedPublicationId === linkedPublicationId
              ? { ...s, note: `DEMO · Đã duyệt ${approvalId}, chờ receipt BE thật (demo: ${demoPostId}).` }
              : s
          )
        );
      }
    },
    [approvals]
  );

  const rejectRequest = useCallback((approvalId: string) => {
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === approvalId
          ? { ...a, status: 'rejected', resolvedAt: 'Vừa xong (Rejected by Operator)' }
          : a
      )
    );
  }, []);

  const revokeApproval = useCallback((approvalId: string) => {
    setApprovals((prev) =>
      prev.map((a) =>
        a.id === approvalId
          ? { ...a, status: 'revoked', resolvedAt: 'Vừa xong (Revoked before execution)' }
          : a
      )
    );
  }, []);

  // Mutation: Reconcile UNKNOWN Publication — BE-first qua /api/threads/reconcile.
  // Giữ UNKNOWN mặc định. Chỉ flip Verified khi BE trả về receipt thật (post_id/url).
  // Không có BE/evidence tươi: append attempt `read_via_eye` + note "chưa có evidence tươi — giữ UNKNOWN".
  const reconcilePublicationViaEye = useCallback(
    async (publicationId: string) => {
      const target = publications.find((p) => p.id === publicationId);
      if (!target) {
        setReconcileError(`Không tìm thấy publication ${publicationId}. Giữ nguyên trạng thái.`);
        return;
      }
      if (target.status !== 'UNKNOWN') {
        setReconcileError(null);
        return;
      }
      const nowIso = new Date().toISOString();
      setReconcileError(null);
      try {
        const res = await reconcileThreads({
          text: target.caption,
          owner: target.account,
          shortcode: target.eyeTag6 ? `#${target.eyeTag6}` : target.id,
        });
        const postId = typeof res.post_id === 'string' ? res.post_id : null;
        const url = typeof res.url === 'string' ? res.url : undefined;
        const verified = res.reconciled === true && !!postId;
        if (verified) {
          setPublications((prev) =>
            prev.map((p) =>
              p.id === publicationId
                ? {
                    ...p,
                    status: 'Verified',
                    receiptUrl: url,
                    postId,
                    reconcileNote: `ĐẠT · BE /api/threads/reconcile xác minh receipt thật (${postId}).`,
                    attempts: [
                      ...p.attempts,
                      {
                        id: `pat-rec-be-${Date.now()}`,
                        timestamp: nowIso,
                        action: 'read_via_eye (BE /api/threads/reconcile)',
                        outcome: `VERIFIED · receipt BE thật (post_id: ${postId})`,
                      },
                    ],
                  }
                : p
            )
          );
        } else {
          setPublications((prev) =>
            prev.map((p) =>
              p.id === publicationId
                ? {
                    ...p,
                    reconcileNote:
                      'UNKNOWN · Reconcile BE không trả receipt tươi — giữ UNKNOWN, không đăng lại, không flip Verified.',
                    attempts: [
                      ...p.attempts,
                      {
                        id: `pat-rec-be-${Date.now()}`,
                        timestamp: nowIso,
                        action: 'read_via_eye (BE /api/threads/reconcile)',
                        outcome: 'UNKNOWN · chưa có evidence tươi — giữ UNKNOWN',
                      },
                    ],
                  }
                : p
            )
          );
        }
      } catch (e) {
        const reason = e instanceof Error ? e.message : 'BE unreachable';
        setReconcileError(`Reconcile BE thất bại (${reason}). Giữ UNKNOWN — không flip Verified.`);
        setPublications((prev) =>
          prev.map((p) =>
            p.id === publicationId
              ? {
                  ...p,
                  reconcileNote: 'UNKNOWN · chưa có evidence tươi — giữ UNKNOWN.',
                  attempts: [
                    ...p.attempts,
                    {
                      id: `pat-rec-be-${Date.now()}`,
                      timestamp: nowIso,
                      action: 'read_via_eye (BE /api/threads/reconcile)',
                      outcome: 'UNKNOWN · chưa có evidence tươi — giữ UNKNOWN',
                    },
                  ],
                }
              : p
          )
        );
      }
    },
    [publications]
  );

  // Mutation: Relink Missing Asset
  const relinkMissingAsset = useCallback((assetId: string) => {
    setAssets((prev) =>
      prev.map((a) =>
        a.id === assetId
          ? {
              ...a,
              status: 'verified',
              filename: 'voice_take_01_relinked_verified.wav',
              sha256: 'sha256:7f8e9a1b2c3d4e5f6a7b89012c3d4e5f',
              tags: ['Relinked', 'Verified', 'Audio Stem'],
              previewSummary: 'Đã liên kết lại tệp vật lý và xác minh mã băm SHA-256 thành công.',
            }
          : a
      )
    );
  }, []);

  // DEMO-only: archive asset into scenario state (soft-delete, filter out of Library list).
  const archiveAsset = useCallback((assetId: string) => {
    setArchivedAssetIds((prev) => (prev.includes(assetId) ? prev : [...prev, assetId]));
  }, []);

  // Mutation: Promote Candidate Skill / Workflow
  const promoteCandidateSkill = useCallback((skillId: string) => {
    setKnowledgeItems((prev) =>
      prev.map((k) =>
        k.id === skillId
          ? {
              ...k,
              kind: 'Validated Capability',
              maturityTier: 5,
              validationCasesPassed: '12/12 test cases (Promoted to Tier 5 Validated)',
              version: 'v1.0.0',
            }
          : k
      )
    );
  }, []);

  const promoteCandidateWorkflow = useCallback((workflowId: string) => {
    setWorkflows((prev) =>
      prev.map((w) =>
        w.id === workflowId
          ? {
              ...w,
              maturity: 'Validated',
              status: 'active',
              version: 'v1.0 (Validated)',
            }
          : w
      )
    );
  }, []);

  // Mutation: Studio Stage & Production Method
  const advanceStudioStage = useCallback((studioProjectId: string, stageNumber: number) => {
    setStudioProjects((prev) =>
      prev.map((sp) =>
        sp.id === studioProjectId
          ? {
              ...sp,
              activeStageNumber: stageNumber,
              stages: sp.stages.map((st) =>
                st.stageNumber < stageNumber
                  ? { ...st, status: 'completed' }
                  : st.stageNumber === stageNumber
                  ? { ...st, status: 'active' }
                  : st
              ),
            }
          : sp
      )
    );
  }, []);

  const setStudioProductionMethod = useCallback(
    (studioProjectId: string, method: ProductionMethodId) => {
      setStudioProjects((prev) =>
        prev.map((sp) =>
          sp.id === studioProjectId ? { ...sp, productionMethod: method } : sp
        )
      );
    },
    []
  );

  // Mutation: Trigger Quick Prompt Task
  const triggerQuickPromptTask = useCallback(
    (promptText: string, strategy: ExecutionStrategyId = 'hybrid') => {
      const newTaskId = `task-kans-${Date.now().toString().slice(-4)}`;
      const newTask: ScenarioTask = {
        id: newTaskId,
        projectId: activeProjectId,
        // F-DUALID-01: nhãn Demo local rõ — tách biệt task BE thật (task-*).
        title: `[Demo local] ${promptText.slice(0, 60)}`,
        goal: promptText,
        status: 'running',
        priority: 'high',
        moduleColor: 'lavender',
        progress: 25,
        progressLabel: 'Bước 1/3 · Đang lập kế hoạch Plan-Act',
        currentStepLabel: `Chiến lược: ${strategy} · Đang kiểm tra nguồn lực KANS 377`,
        targetResource: 'AI Workspace + Browser Gateway',
        actorAccount: '@haodaojrk5',
        createdAt: 'Vừa xong',
        updatedAt: 'Vừa xong',
        runs: [
          {
            id: `run-${newTaskId}`,
            runLabel: `Run #1 (${strategy})`,
            strategy,
            triggeredBy: 'Operator Quick Prompt',
            attempts: [
              {
                id: `att-${newTaskId}`,
                attemptNumber: 1,
                epoch: 'epoch-20261128-06',
                startedAt: 'Vừa xong',
                status: 'running',
                workerLease: 'lease-core-quick',
                steps: [
                  {
                    id: `st-${newTaskId}-1`,
                    index: 1,
                    title: 'Phân tích yêu cầu & Kiểm tra bằng chứng KANS 377 sẵn có',
                    adapter: 'miro/workspace/planner.py',
                    status: 'running',
                    duration: '1.2s',
                    detail: promptText,
                  },
                ],
              },
            ],
          },
        ],
      };

      setTasks((prev) => [newTask, ...prev]);
      setSelectedTaskId(newTaskId);
      setConversations((prev) =>
        prev.map((c, idx) =>
          idx === 0
            ? {
                ...c,
                activeStrategyId: strategy,
                updatedAt: 'Vừa xong',
                timeline: [
                  ...c.timeline,
                  {
                    id: `tl-u-${Date.now()}`,
                    kind: 'user',
                    timestamp: 'Vừa xong',
                    content: promptText,
                  },
                  {
                    id: `tl-p-${Date.now() + 1}`,
                    kind: 'plan',
                    timestamp: 'Vừa xong',
                    title: `Đã khởi tạo tác vụ ${newTaskId}`,
                    content: `Áp dụng chiến lược ${strategy} trong ngữ cảnh dự án KANS 377.`,
                    meta: `Task ID: ${newTaskId} · RUNNING`,
                    statusTone: 'info',
                    linkedEntityId: newTaskId,
                    linkedRoute: '/tasks',
                  },
                ],
              }
            : c
        )
      );
      setProjects((prev) =>
        prev.map((p) =>
          p.id === activeProjectId
            ? {
                ...p,
                stats: { ...p.stats, activeTasks: p.stats.activeTasks + 1 },
                linkedIds: { ...p.linkedIds, taskIds: [newTaskId, ...p.linkedIds.taskIds] },
              }
            : p
        )
      );
      return newTaskId;
    },
    [activeProjectId]
  );

  // Batch 00.1 — Data Honesty: sentinel rỗng khi demo tắt. Consumer đọc field
  // nhận chuỗi rỗng/0 thay vì crash; list filter ra rỗng → empty state.
  const EMPTY_STATS = { researchSessions: 0, mediaAssets: 0, studioProjects: 0, publications: 0, activeTasks: 0, pendingApprovals: 0 };
  // Derived active objects
  const activeProject = useMemo(
    () =>
      projects.find((p) => p.id === activeProjectId) ??
      projects[0] ??
      ({ id: '', title: 'Chưa có dự án', code: '—', status: 'draft', summary: '', updatedAt: '', moduleColor: 'lavender', stats: EMPTY_STATS, contextInstructions: [], constraints: [], goals: [], openDecisions: [], linkedIds: { researchIds: [], assetIds: [], analysisIds: [], studioProjectIds: [], publicationIds: [], workflowIds: [], taskIds: [] } } as ScenarioProject),
    [projects, activeProjectId]
  );
  const selectedAsset = useMemo(
    () => assets.find((a) => a.id === selectedAssetId) ?? assets[0] ?? ({ id: '', title: 'Chưa có asset', filename: '', sha256: '', sizeLabel: '', status: 'missing_file', kind: 'video', previewSummary: '' } as unknown as ScenarioAsset),
    [assets, selectedAssetId]
  );
  const selectedAnalysis = useMemo(
    () => mediaAnalyses.find((m) => m.id === selectedAnalysisId) ?? mediaAnalyses[0] ?? ({ id: '', assetId: '', projectId: '', title: 'Chưa có phân tích', verificationLevel: 'Level 1 Partial (Audio-only)', status: 'partial', adapterUsed: 'miro/media_intel', durationSec: 0, shotCount: 0, femaleVoiceRatio: '', bpmEstimate: 0, observedFacts: [], derivedInsights: [], residualUnknowns: [], shots: [], audioStems: [] } as unknown as ScenarioMediaAnalysis),
    [mediaAnalyses, selectedAnalysisId]
  );
  const selectedStudioProject = useMemo(
    () => studioProjects.find((s) => s.id === selectedStudioProjectId) ?? studioProjects[0] ?? ({ id: '', projectId: '', title: 'Chưa có studio project', productionMethod: 'manual_editing', activeStageNumber: 0, revision: '', fingerprint: '', aspectRatio: '9:16 (1080x1920)', targetDurationSec: 0, status: 'in_production', stages: [], creativeAngles: [], scriptVariants: [], references: [], shotMappings: [], timelineClips: [], renderQueue: [] } as unknown as ScenarioStudioProject),
    [studioProjects, selectedStudioProjectId]
  );
  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? tasks[0] ?? ({ id: '', title: 'Chưa có task', status: 'completed', goal: '', targetResource: '', actorAccount: '', progressLabel: '', projectId: '', runs: [] } as unknown as ScenarioTask),
    [tasks, selectedTaskId]
  );
  const selectedWorkflow = useMemo(
    () => workflows.find((w) => w.id === selectedWorkflowId) ?? workflows[0] ?? ({ id: '', projectId: '', title: 'Chưa có workflow', version: '', maturity: 'Draft', status: 'paused', description: '', nodes: [], runs: [], executionLog: [] } as unknown as ScenarioWorkflow),
    [workflows, selectedWorkflowId]
  );
  const selectedResearch = useMemo(
    () => researchSessions.find((r) => r.id === selectedResearchId) ?? researchSessions[0] ?? ({ id: '', projectId: '', title: 'Chưa có research', status: 'partial', updatedAt: '', question: '', strategy: '', sources: [], sampling: '', comparison: [], findings: [], counterevidence: [], confidence: '', limitations: [], reportSummary: '' } as unknown as ScenarioResearchSession),
    [researchSessions, selectedResearchId]
  );
  const selectedPublication = useMemo(
    () => publications.find((p) => p.id === selectedPublicationId) ?? publications[0] ?? ({ id: '', status: 'UNKNOWN', attempts: [] } as unknown as ScenarioPublication),
    [publications, selectedPublicationId]
  );

  const fourDimState = useMemo(() => FOUR_DIM_PRESETS[fourDimPreset], [fourDimPreset]);

  const value = useMemo<MiroScenarioContextValue>(
    () => ({
      activeProjectId,
      setActiveProjectId,
      activeProject,
      selectedAssetId,
      setSelectedAssetId,
      selectedAsset,
      selectedAnalysisId,
      setSelectedAnalysisId,
      selectedAnalysis,
      selectedStudioProjectId,
      setSelectedStudioProjectId,
      selectedStudioProject,
      selectedTaskId,
      setSelectedTaskId,
      selectedTask,
      selectedWorkflowId,
      setSelectedWorkflowId,
      selectedWorkflow,
      selectedResearchId,
      setSelectedResearchId,
      selectedResearch,
      selectedPublicationId,
      setSelectedPublicationId,
      selectedPublication,
      sidebarMode,
      setSidebarMode,
      cycleSidebarMode,
      focusMode,
      setFocusMode,
      toggleFocusMode,
      favorites,
      toggleFavorite,
      isFavorite,
      recentDestinations,
      recordDestination,
      resourcePickerOpen,
      setResourcePickerOpen,
      artifactViewerOpen,
      setArtifactViewerOpen,
      evidenceInspectorOpen,
      setEvidenceInspectorOpen,
      remoteCompanionOpen,
      setRemoteCompanionOpen,
      notificationCenterOpen,
      setNotificationCenterOpen,
      fourDimPreset,
      setFourDimPreset,
      fourDimState,
      ownershipStatus,
      setOwnershipStatus,
      requestHumanTakeover,
      acknowledgeAndReturnToAgent,
      stopPhase,
      requestTwoPhaseStop,
      resetStopPhase,
      projects,
      conversations,
      executionStrategies: INITIAL_EXECUTION_STRATEGIES,
      tasks,
      researchSessions,
      collections,
      assets,
      mediaAnalyses,
      studioProjects,
      publications,
      approvals,
      workflows,
      dayPlanSlots,
      browserProfiles,
      desktopWindows,
      demonstrations,
      knowledgeItems,
      capabilityGroups,
      compositeCapabilities,
      approveRequest,
      rejectRequest,
      revokeApproval,
      reconcilePublicationViaEye,
      reconcileError,
      relinkMissingAsset,
      archivedAssetIds,
      archiveAsset,
      promoteCandidateSkill,
      promoteCandidateWorkflow,
      advanceStudioStage,
      setStudioProductionMethod,
      triggerQuickPromptTask,
    }),
    [
      activeProjectId,
      activeProject,
      selectedAssetId,
      selectedAsset,
      selectedAnalysisId,
      selectedAnalysis,
      selectedStudioProjectId,
      selectedStudioProject,
      selectedTaskId,
      selectedTask,
      selectedWorkflowId,
      selectedWorkflow,
      selectedResearchId,
      selectedResearch,
      selectedPublicationId,
      selectedPublication,
      sidebarMode,
      cycleSidebarMode,
      focusMode,
      toggleFocusMode,
      favorites,
      toggleFavorite,
      isFavorite,
      recentDestinations,
      recordDestination,
      resourcePickerOpen,
      artifactViewerOpen,
      setArtifactViewerOpen,
      evidenceInspectorOpen,
      setEvidenceInspectorOpen,
      remoteCompanionOpen,
      notificationCenterOpen,
      fourDimPreset,
      fourDimState,
      ownershipStatus,
      requestHumanTakeover,
      acknowledgeAndReturnToAgent,
      stopPhase,
      requestTwoPhaseStop,
      resetStopPhase,
      projects,
      conversations,
      tasks,
      researchSessions,
      collections,
      assets,
      mediaAnalyses,
      studioProjects,
      publications,
      approvals,
      workflows,
      dayPlanSlots,
      browserProfiles,
      desktopWindows,
      demonstrations,
      knowledgeItems,
      capabilityGroups,
      compositeCapabilities,
      approveRequest,
      rejectRequest,
      revokeApproval,
      reconcilePublicationViaEye,
      reconcileError,
      relinkMissingAsset,
      archivedAssetIds,
      archiveAsset,
      promoteCandidateSkill,
      promoteCandidateWorkflow,
      advanceStudioStage,
      setStudioProductionMethod,
      triggerQuickPromptTask,
    ]
  );

  return React.createElement(
    MiroScenarioContext.Provider,
    { value },
    children
  );
}

export function useMiroScenario(): MiroScenarioContextValue {
  const ctx = useContext(MiroScenarioContext);
  if (!ctx) {
    throw new Error('useMiroScenario must be used within a MiroScenarioProvider');
  }
  return ctx;
}
