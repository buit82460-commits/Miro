"use client";

import React, { useState, useMemo } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  ChevronRight,
  Clock,
  Code2,
  Cpu,
  Eye,
  FileCode2,
  Film,
  Filter,
  FolderKanban,
  GitBranch,
  History,
  Layers,
  Maximize2,
  Play,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMiroScenario, type WorkflowNodeSpec } from '@/lib/scenario/kans377-scenario';
import { BeWorkflowOpsPanel } from '@/features/workflows/BeWorkflowOpsPanel';
import {
  FourDimStateBar,
  MaturityBadge,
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

/* ============================================================================
   1. 12 NODE GROUPS LIBRARY SPECIFICATION
   ============================================================================ */

export interface NodeLibraryTemplate {
  groupId: string;
  groupName: string;
  viGroupName: string;
  kind: WorkflowNodeSpec['kind'];
  defaultTitle: string;
  adapterName: string;
  inputSchema: string;
  outputSchema: string;
  description: string;
  requiresWriteGate?: boolean;
}

export const NODE_LIBRARY_12_GROUPS: NodeLibraryTemplate[] = [
  {
    groupId: 'grp-01',
    groupName: '1. Trigger',
    viGroupName: 'Khởi chạy & Lịch trình',
    kind: 'trigger',
    defaultTitle: 'Khởi chạy theo Khung giờ / Lệnh',
    adapterName: 'miro/scheduler',
    inputSchema: 'ProjectContext (KANS-377) + CronTrigger',
    outputSchema: 'RunLeaseToken (EpochBound)',
    description: 'Bắt đầu một Workflow Run gắn chặt với phiên bản (Workflow Version) và cấp Lease thực thi.',
  },
  {
    groupId: 'grp-02',
    groupName: '2. REA-MẮT Eye Read',
    viGroupName: 'Đọc tín hiệu Trình duyệt (Read-only)',
    kind: 'rea_eye_read',
    defaultTitle: 'Trinh sát REA-MẮT trên Profile 20',
    adapterName: 'read_via_eye (miro/eye)',
    inputSchema: 'SearchQuery + Profile20Lease',
    outputSchema: 'EyeRecordList (author, post_id, tag6, has_video)',
    description: 'Thu thập eye-record qua Browser Gateway, tuyệt đối không gọi DOM/click trực tiếp ngoài Gateway.',
  },
  {
    groupId: 'grp-03',
    groupName: '3. Media Intelligence (miro/media_intel)',
    viGroupName: 'Phân tích Video / Shot / OCR / Stems',
    kind: 'media_intel',
    defaultTitle: 'Phân tích Shot & Âm thanh (REA-MEDIA)',
    adapterName: 'miro/media_intel',
    inputSchema: 'VideoAssets[] (SHA-256)',
    outputSchema: 'MediaAnalysis (Shots, OCR, AudioStems, Level 1/2)',
    description: 'Adapter duy nhất cho phân tích media (cấm gọi cv2/sherpa_onnx trực tiếp).',
  },
  {
    groupId: 'grp-04',
    groupName: '4. AI Synthesis',
    viGroupName: 'Tổng hợp Phản chứng & Kịch bản',
    kind: 'llm_synthesis',
    defaultTitle: 'Tổng hợp Phản chứng & 3 Góc Kịch bản',
    adapterName: 'miro/studio/planner',
    inputSchema: 'EyeRecords + MediaAnalysis.Shots',
    outputSchema: 'ScriptVariants[3] + EpistemicTags',
    description: 'Tách biệt Observation, Inference và Hypothesis; sinh kịch bản video khoa học da liễu.',
  },
  {
    groupId: 'grp-05',
    groupName: '5. Research',
    viGroupName: 'Đối chiếu Nguồn & Tín hiệu KOL',
    kind: 'rea_eye_read',
    defaultTitle: 'Đối chiếu 15 Video KOL vs Brand Showcase',
    adapterName: 'miro/research/comparator',
    inputSchema: 'EyeRecordList + CorpusRefs',
    outputSchema: 'ComparisonMatrix + Counterevidence[]',
    description: 'So sánh cấu trúc Hook 3s đầu và phản chứng từ bình luận người dùng thật.',
  },
  {
    groupId: 'grp-06',
    groupName: '6. Creative Studio',
    viGroupName: 'Lắp ráp Timeline & Render MP4',
    kind: 'llm_synthesis',
    defaultTitle: 'Lắp ráp Timeline 5 Tracks & Xuất Artifact',
    adapterName: 'miro/studio/renderer',
    inputSchema: 'ScriptVariant + ShotMappings[16]',
    outputSchema: 'RenderArtifact (MP4 H.264 + SHA-256)',
    description: 'Dựng video 9:16 bằng FFmpeg và khóa mã băm SHA-256 chống trôi nội dung.',
  },
  {
    groupId: 'grp-07',
    groupName: '7. Resource Library',
    viGroupName: 'Kho Tài nguyên & Khóa SHA-256',
    kind: 'trigger',
    defaultTitle: 'Tra cứu & Khóa Fingerprint Tài nguyên',
    adapterName: 'miro/library/registry',
    inputSchema: 'AssetQuery | SHA256Digest',
    outputSchema: 'VerifiedAssetHandle (rev-4)',
    description: 'Kiểm tra tính toàn vẹn tệp vật lý và chống trùng lặp tài nguyên trong dự án.',
  },
  {
    groupId: 'grp-08',
    groupName: '8. Approval Gate',
    viGroupName: 'Cổng Duyệt Thao tác Ghi (Write Gate)',
    kind: 'approval_gate',
    defaultTitle: 'Cổng duyệt Fingerprint + Revision + Actor',
    adapterName: 'miro/security/write_gate',
    inputSchema: 'ArtifactSHA256 + Revision + TargetActor',
    outputSchema: 'BoundApprovalToken (12m TTL)',
    description: 'Chặn mọi lệnh ghi hoặc VLM trả phí cho tới khi Operator duyệt đúng phạm vi.',
    requiresWriteGate: true,
  },
  {
    groupId: 'grp-09',
    groupName: '9. Adapter Write (Post)',
    viGroupName: 'Thực thi Đăng qua Adapter (1 lần bấm)',
    kind: 'adapter_write',
    defaultTitle: 'Thực thi Đăng bài qua Platform Adapter',
    adapterName: 'write_via_adapter (miro/browser/gateway)',
    inputSchema: 'BoundApprovalToken + FreshEyeEvidence + LivePage',
    outputSchema: 'SubmitAttemptJournal (Post-Submit State)',
    description: 'Kiểm tra verify_actor & duplicate journal trước khi ghi. Nếu lỗi sau submit → chuyển sang Reconcile, CẤM auto-retry!',
    requiresWriteGate: true,
  },
  {
    groupId: 'grp-10',
    groupName: '10. Reconcile Read-only',
    viGroupName: 'Đối soát Biên nhận Sau Submit',
    kind: 'reconcile',
    defaultTitle: 'Đọc lại Biên nhận & Đối soát Tag 6 số',
    adapterName: 'read_via_eye (miro/publishing/reconciler)',
    inputSchema: 'SubmitAttemptJournal + Tag6 (#377901)',
    outputSchema: 'VerifiedPublication (post_id) | UNKNOWN_LOCKED',
    description: 'Mắt đọc lại trang cá nhân tìm tag 6 số để xác nhận bài đã lên mà không đăng trùng.',
  },
  {
    groupId: 'grp-11',
    groupName: '11. Condition / Logic',
    viGroupName: 'Rẽ nhánh Theo Trạng thái & Epistemic',
    kind: 'approval_gate',
    defaultTitle: 'Rẽ nhánh: Verified vs PARTIAL vs UNKNOWN',
    adapterName: 'miro/workflow/router',
    inputSchema: 'StepOutcome + VerificationLevel',
    outputSchema: 'BranchDecision (Continue | DeferNextSlot | Halt)',
    description: 'Tự động hoãn (Defer) suất kế tiếp nếu phát hiện bài trước đang UNKNOWN hoặc PARTIAL.',
  },
  {
    groupId: 'grp-12',
    groupName: '12. Verification',
    viGroupName: 'Kiểm chứng Cấp độ Bằng chứng (Level 1/2)',
    kind: 'reconcile',
    defaultTitle: 'Kiểm định Cấp độ Bằng chứng & Cập nhật Sổ cái',
    adapterName: 'miro/verification/auditor',
    inputSchema: 'MediaAnalysis + ReconcileReceipt',
    outputSchema: 'AuditLedgerRecord (E01-E05 Compliant)',
    description: 'Đảm bảo không làm đẹp giả tạo (beauty-masking) khi thiếu gói STT hoặc mất kết nối.',
  },
];

/* ============================================================================
   2. PARAMETER MAPPING & INSPECTOR METADATA HELPER
   ============================================================================ */

interface NodeInspectorSpec {
  mappingFrom: string;
  mappingTo: string;
  permissionGate: string;
  failurePolicy: string;
  sampleOutput: string;
}

function getNodeInspectorSpec(node: WorkflowNodeSpec): NodeInspectorSpec {
  switch (node.kind) {
    case 'trigger':
      return {
        mappingFrom: '{{project.proj_kans_377.contextInstructions}}',
        mappingTo: '{{run.context.leaseToken}}',
        permissionGate: 'Read-only Project Context & Scheduler Lease Lock (1 owner/resource).',
        failurePolicy: 'Fail-fast nếu đang có Run khác giữ Lease trên cùng tài nguyên (Overlap Guard).',
        sampleOutput: '{ "leaseId": "lease-20261128-05", "project": "KANS-377", "version": "v2.1" }',
      };
    case 'rea_eye_read':
      return {
        mappingFrom: '{{run.context.searchQuery}} ("KANS 377 serum")',
        mappingTo: '{{steps.rea_eye_read.output.eyeRecords}}',
        permissionGate: 'Bắt buộc đi qua Browser Gateway (127.0.0.1:18767) · Chế độ Read-only (Cấm click/type).',
        failurePolicy: 'Nếu tab chưa mở hoặc mất kết nối Bridge → trả về TAB_UNKNOWN, không dùng snapshot ngoài Gateway.',
        sampleOutput: '[ { "author": "@kans.official.vn", "post_id": "7711654770578083093", "tag": "377101", "has_video": true } ]',
      };
    case 'media_intel':
      return {
        mappingFrom: '{{steps.rea_eye_read.output.eyeRecords}} → {{steps.media_intel.input.videoUrls}}',
        mappingTo: '{{steps.media_intel.output.shots}} (19 shots · Level 2)',
        permissionGate: 'Bắt buộc qua adapter duy nhất miro/media_intel. Nếu gọi VLM trả phí phải có require_generation_approval.',
        failurePolicy: 'Nếu thiếu gói Sherpa ONNX STT local → gán nhãn trung thực PARTIAL (Level 1 Audio-only), cấm tự suy diễn lời thoại.',
        sampleOutput: '{ "verifiedFull": 2, "partialAudioOnly": 3, "shotsExtracted": 19, "femaleVoiceRatio": "68.7%" }',
      };
    case 'llm_synthesis':
      return {
        mappingFrom: '{{steps.media_intel.output.shots}} + {{project.constraints}}',
        mappingTo: '{{steps.llm_synthesis.output.scriptVariants}}',
        permissionGate: 'Local/Cloud LLM Synthesis trong phạm vi ngân sách dự án · Không có side-effect ra nền tảng ngoài.',
        failurePolicy: 'Kiểm tra Schema & Epistemic Tagging (Observation vs Hypothesis). Tự động loại bỏ câu cam kết y khoa quá mức.',
        sampleOutput: '{ "selectedAngle": "Góc 2: Khoa học Da liễu 377 + Tranexamic + Niacinamide", "durationSec": 48, "revision": "rev-4" }',
      };
    case 'approval_gate':
      return {
        mappingFrom: '{{steps.llm_synthesis.output.artifactSha256}} + {{steps.llm_synthesis.output.revision}}',
        mappingTo: '{{steps.approval_gate.output.boundApprovalToken}}',
        permissionGate: 'BẮT BUỘC Operator phê duyệt thủ công tại Write Gate (khớp Actor + Profile 20 Lease + SHA-256 + rev-4).',
        failurePolicy: 'Fail-closed: Tạm dừng Workflow Run ở trạng thái Awaiting Approval. Tự động hủy nếu quá hạn 12 phút hoặc lệch Revision.',
        sampleOutput: '{ "approvalId": "appr-kans-tiktok-01", "boundSha256": "sha256:8f9a4c21...9021", "actor": "@haodaojrk5", "status": "PENDING" }',
      };
    case 'adapter_write':
      return {
        mappingFrom: '{{steps.approval_gate.output.boundApprovalToken}} + {{browser.profile20.freshEyeHandle}}',
        mappingTo: '{{steps.adapter_write.output.attemptJournal}}',
        permissionGate: 'write_via_adapter · Bắt buộc verify_actor trước khi bấm Post & kiểm tra chống trùng trong Publication/Journal.',
        failurePolicy: 'QUY TẮC SỐNG CÒN: Với node adapter_write, nếu mất kết nối hoặc lỗi sau khi gửi sự kiện Submit → chuyển ngay sang trạng thái UNKNOWN và kích hoạt node Reconcile; CẤM TUYỆT ĐỐI auto-retry hay replay gây đăng trùng!',
        sampleOutput: '{ "journalId": "jrn-thr-377901", "actorVerified": true, "submitClicked": true, "postSubmitState": "NEEDS_RECEIPT_READBACK" }',
      };
    case 'reconcile':
    default:
      return {
        mappingFrom: '{{steps.adapter_write.output.attemptJournal}} + {{publication.eyeTag6}}',
        mappingTo: '{{steps.reconcile.output.verifiedPublication}}',
        permissionGate: 'Read-only Receipt Verification qua read_via_eye trên đúng tài khoản đích (@kemkhongta / @haodaojrk5).',
        failurePolicy: 'Nếu chưa tìm thấy post_id khớp tag 6 số → giữ nguyên trạng thái UNKNOWN và tạm hoãn (Defer) suất kế tiếp của cùng tài khoản.',
        sampleOutput: '{ "status": "VERIFIED", "post_id": "C_kans377_reconciled_377901", "matchedTag": "#377901", "replayBlocked": true }',
      };
  }
}

/* ============================================================================
   3. MAIN WORKFLOWS STUDIO COMPONENT
   ============================================================================ */

export interface WorkflowsPageProps {
  initialWorkflowId?: string;
  initialRunId?: string;
  initialCreateNew?: boolean;
}

export function WorkflowsPage({
  initialWorkflowId,
  initialRunId,
  initialCreateNew = false,
}: WorkflowsPageProps) {
  const navigate = useNavigate();
  const {
    activeProject,
    workflows,
    selectedWorkflow,
    selectedWorkflowId,
    setSelectedWorkflowId,
    promoteCandidateWorkflow,
    demonstrations,
    tasks,
    publications,
    setEvidenceInspectorOpen,
    setArtifactViewerOpen,
  } = useMiroScenario();

  // Sync route param workflowId if provided
  const currentWorkflow = useMemo(() => {
    if (initialWorkflowId) {
      const found = workflows.find((w) => w.id === initialWorkflowId);
      if (found) return found;
    }
    return selectedWorkflow;
  }, [initialWorkflowId, workflows, selectedWorkflow]);

  // View Mode: 'builder' (Focused 5-zone Canvas) vs 'catalog' (Balanced List & Templates) vs 'run_detail'
  const [viewMode, setViewMode] = useState<'builder' | 'catalog' | 'run_detail'>(
    initialRunId ? 'run_detail' : 'builder'
  );

  // Selected Node in Canvas
  const [selectedNodeId, setSelectedNodeId] = useState<string>(
    currentWorkflow.nodes[0]?.id ?? 'nd-1'
  );

  // Draft Nodes added interactively by user on top of currentWorkflow.nodes
  const [draftNodesByWf, setDraftNodesByWf] = useState<Record<string, WorkflowNodeSpec[]>>({});
  const [removedNodeIdsByWf, setRemovedNodeIdsByWf] = useState<Record<string, string[]>>({});
  const [draftVersionBumpByWf, setDraftVersionBumpByWf] = useState<Record<string, string>>({});

  // Canvas Zoom & Simulation state
  const [zoomPercent, setZoomPercent] = useState<number>(100);
  const [simulatingStepIndex, setSimulatingStepIndex] = useState<number | null>(null);
  const [simulationCompleted, setSimulationCompleted] = useState<boolean>(false);
  const [preflightPassed, setPreflightPassed] = useState<boolean>(true);
  const [preflightRunning, setPreflightRunning] = useState<boolean>(false);
  const [simulating, setSimulating] = useState<boolean>(false);
  const [realExecRunning, setRealExecRunning] = useState<boolean>(false);
  const simTimersRef = React.useRef<number[]>([]);
  // Local dry-run simulation history (demo-labelled, NOT a backend run)
  interface LocalSimRecord {
    id: string;
    at: string;
    workflowId: string;
    version: string;
    steps: number;
    result: string;
  }
  const [localSimHistory, setLocalSimHistory] = useState<LocalSimRecord[]>([]);

  // Clear simulation timers on unmount (avoid setState after unmounts / leaks)
  React.useEffect(() => {
    return () => {
      simTimersRef.current.forEach((t) => window.clearTimeout(t));
      simTimersRef.current = [];
    };
  }, []);

  // Bottom 4-Tab Panel state
  const [bottomTab, setBottomTab] = useState<
    'preflight' | 'simulation' | 'runs' | 'candidates'
  >(initialRunId ? 'runs' : 'preflight');

  // UX-D progressive disclosure: canvas là vùng chính; library/inspector/ledger ẩn/mở khi cần
  const [showLibrary, setShowLibrary] = useState<boolean>(false);
  const [showInspector, setShowInspector] = useState<boolean>(false);
  const [showLedger, setShowLedger] = useState<boolean>(false);

  // Search & Filter for Catalog / Node Library
  const [nodeSearch, setNodeSearch] = useState<string>('');
  const [wfSearch, setWfSearch] = useState<string>('');
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(initialCreateNew);
  const [newWfTitle, setNewWfTitle] = useState<string>(
    'Quy trình Kiểm chứng & Xuất bản Video KANS 377 (Bản sao v1.0)'
  );
  const [newWfBase, setNewWfBase] = useState<string>('wf-kans-daily-radar');

  // Compute active nodes for currentWorkflow (combining base nodes - removed + draft added)
  const activeNodes = useMemo(() => {
    const removed = removedNodeIdsByWf[currentWorkflow.id] ?? [];
    const drafts = draftNodesByWf[currentWorkflow.id] ?? [];
    const base = currentWorkflow.nodes.filter((n) => !removed.includes(n.id));
    return [...base, ...drafts].map((n, idx) => ({
      ...n,
      stepNumber: idx + 1,
    }));
  }, [currentWorkflow, draftNodesByWf, removedNodeIdsByWf]);

  const activeSelectedNode = useMemo(() => {
    return activeNodes.find((n) => n.id === selectedNodeId) ?? activeNodes[0];
  }, [activeNodes, selectedNodeId]);

  const activeVersionLabel =
    draftVersionBumpByWf[currentWorkflow.id] ?? currentWorkflow.version;

  const activeRunDetail = useMemo(() => {
    if (!initialRunId) return currentWorkflow.runs[0] ?? null;
    for (const wf of workflows) {
      const r = wf.runs.find((item) => item.id === initialRunId);
      if (r) return r;
    }
    return currentWorkflow.runs[0] ?? null;
  }, [initialRunId, currentWorkflow, workflows]);

  // Handlers
  const handleSelectWorkflow = (wfId: string) => {
    setSelectedWorkflowId(wfId);
    const wf = workflows.find((w) => w.id === wfId);
    if (wf && wf.nodes[0]) {
      setSelectedNodeId(wf.nodes[0].id);
    }
    setSimulationCompleted(false);
    setSimulatingStepIndex(null);
  };

  const handleAddNodeFromLibrary = (tpl: NodeLibraryTemplate) => {
    const wfId = currentWorkflow.id;
    const newNodeId = `nd-draft-${Date.now().toString().slice(-4)}`;
    const nextStepNum = activeNodes.length + 1;
    const newNode: WorkflowNodeSpec = {
      id: newNodeId,
      stepNumber: nextStepNum,
      title: `${nextStepNum}. ${tpl.defaultTitle}`,
      kind: tpl.kind,
      inputSchema: tpl.inputSchema,
      outputSchema: tpl.outputSchema,
      status: 'valid',
      adapterName: tpl.adapterName,
    };

    setDraftNodesByWf((prev) => ({
      ...prev,
      [wfId]: [...(prev[wfId] ?? []), newNode],
    }));

    // Immutable Version Principle: Editing a workflow creates a new draft version so old runs remain untouched!
    const baseVer = currentWorkflow.version.split(' ')[0];
    const nextVer = `${baseVer}-draft.${(draftNodesByWf[wfId]?.length ?? 0) + 1}`;
    setDraftVersionBumpByWf((prev) => ({
      ...prev,
      [wfId]: nextVer,
    }));

    setSelectedNodeId(newNodeId);
    toast.success(`Đã thêm Node "${tpl.defaultTitle}" vào Canvas`, {
      description: `Tự động tách thành phiên bản nháp ${nextVer} để bảo toàn lịch sử các Workflow Run cũ.`,
    });
  };

  const handleRemoveNode = (nodeId: string) => {
    if (activeNodes.length <= 2) {
      toast.warning('Quy trình cần tối thiểu 2 bước thực thi.');
      return;
    }
    const wfId = currentWorkflow.id;
    const isDraft = (draftNodesByWf[wfId] ?? []).some((n) => n.id === nodeId);
    if (isDraft) {
      setDraftNodesByWf((prev) => ({
        ...prev,
        [wfId]: (prev[wfId] ?? []).filter((n) => n.id !== nodeId),
      }));
    } else {
      setRemovedNodeIdsByWf((prev) => ({
        ...prev,
        [wfId]: [...(prev[wfId] ?? []), nodeId],
      }));
    }
    const baseVer = currentWorkflow.version.split(' ')[0];
    const nextVer = `${baseVer}-draft.mod`;
    setDraftVersionBumpByWf((prev) => ({
      ...prev,
      [wfId]: nextVer,
    }));
    toast.info('Đã gỡ Node khỏi phiên bản nháp hiện tại.');
  };

  const handleRunPreflight = () => {
    if (preflightRunning) return; // double-click guard
    setPreflightRunning(true);
    toast.info('Đang chạy Preflight Validate 4 cổng...', {
      description: 'Dry-run kiểm tra, không ghi backend.',
    });
    const t = window.setTimeout(() => {
      setPreflightRunning(false);
      setPreflightPassed(true);
      setBottomTab('preflight');
      toast.success('[demo] Preflight Validate: ĐẠT 4/4 Cổng kiểm tra', {
        description: 'Required Fields, Capability Readiness, Write Gate & Dependency Check hợp lệ (dry-run local).',
      });
    }, 700);
    simTimersRef.current.push(t);
  };

  const handleRunSimulation = () => {
    if (simulating) return; // double-click guard: simulation already running
    simTimersRef.current.forEach((t) => window.clearTimeout(t));
    simTimersRef.current = [];
    setBottomTab('simulation');
    setSimulationCompleted(false);
    setSimulatingStepIndex(0);
    setSimulating(true);
    toast.info('[demo] Đang chạy giả lập (Dry-run Simulation) từng bước trên Canvas...', {
      description: 'Chế độ Dry-run local — không tạo tác động ghi ra nền tảng, không ghi backend run.',
    });

    // Step through nodes quickly for visual feedback
    activeNodes.forEach((_, idx) => {
      const t = window.setTimeout(() => {
        setSimulatingStepIndex(idx);
        if (idx === activeNodes.length - 1) {
          const done = window.setTimeout(() => {
            setSimulatingStepIndex(null);
            setSimulationCompleted(true);
            setSimulating(false);
            // Record into LOCAL dry-run history (demo-labelled, never claims backend success)
            setLocalSimHistory((prev) =>
              [
                {
                  id: `sim-local-${Date.now().toString().slice(-5)}`,
                  at: new Date().toLocaleString('vi-VN'),
                  workflowId: currentWorkflow.id,
                  version: activeVersionLabel,
                  steps: activeNodes.length,
                  result: 'Dry-run OK (local demo)',
                },
                ...prev,
              ].slice(0, 20)
            );
            toast.success('[demo] Hoàn tất Simulation (Dry-run local) 100% các bước!', {
              description: 'Typed I/O Schema khớp; Write Gate fail-closed. Kết quả đã ghi vào lịch sử dry-run local (demo).',
            });
          }, 450);
          simTimersRef.current.push(done);
        }
      }, idx * 350);
      simTimersRef.current.push(t);
    });
  };

  const handleTriggerRealExecution = () => {
    if (realExecRunning) return; // double-click guard
    setRealExecRunning(true);
    const t = window.setTimeout(() => {
      setRealExecRunning(false);
      const unknownPub = publications.find((p) => p.status === 'UNKNOWN');
      if (unknownPub && currentWorkflow.id === 'wf-kans-daily-radar') {
        toast.warning('Phát hiện cổng an toàn Write Gate & bài UNKNOWN chờ đối soát', {
          description:
            'Workflow Run sẽ chạy tới Node #5 (Approval Gate) và dừng chờ duyệt hoặc yêu cầu Reconcile bài Threads #377901 trước.',
        });
      } else {
        toast.success(`[demo] Đã xếp hàng thực thi cho ${currentWorkflow.id} (${activeVersionLabel})`, {
          description: 'Dry-run local: chưa tạo backend run thật — Run mới chỉ được tạo khi Operator duyệt Write Gate.',
        });
      }
      setBottomTab('runs');
    }, 800);
    simTimersRef.current.push(t);
  };

  const handlePromoteCandidate = (wfId: string) => {
    promoteCandidateWorkflow(wfId);
    toast.success('Đã phê duyệt & nâng cấp Candidate Workflow lên Validated (v1.0)!', {
      description: 'Quy trình hiện đã sẵn sàng đặt lịch chạy định kỳ hoặc gọi từ AI Workspace.',
    });
  };

  const filteredNodeGroups = useMemo(() => {
    if (!nodeSearch.trim()) return NODE_LIBRARY_12_GROUPS;
    const q = nodeSearch.toLowerCase();
    return NODE_LIBRARY_12_GROUPS.filter(
      (g) =>
        g.groupName.toLowerCase().includes(q) ||
        g.viGroupName.toLowerCase().includes(q) ||
        g.defaultTitle.toLowerCase().includes(q) ||
        g.adapterName.toLowerCase().includes(q)
    );
  }, [nodeSearch]);

  const inspectorSpec = useMemo(
    () => (activeSelectedNode ? getNodeInspectorSpec(activeSelectedNode) : null),
    [activeSelectedNode]
  );

  return (
    <div className="p-4 lg:p-5 space-y-4 max-w-[1640px] mx-auto">
      {/* 1. Project Context & 11-Step Journey Bar */}
      <ProjectContextBar />

      {/* 2. Four-Dimensional State Bar */}
      <FourDimStateBar
        screenTitle="Screen Group F · Workflow Studio & DAG Builder"
        maturity="Verified"
        track="Track A"
        customDomainLabel={`${currentWorkflow.id} · ${activeVersionLabel}`}
        customEvidenceLabel={`${activeNodes.length} Nodes · Typed I/O Verified`}
      />

      {/* 3. Page Header Banner (Apricot Ramp for Workflows & Orchestration) */}
      <TactilePageHeader
        topic="workflow"
        moduleColor="apricot"
        title="Xưởng Quy trình & Tự động hóa có Kiểm chứng (Workflow Studio)."
        subtitle="Thiết kế luồng DAG có kiểm kiểu I/O, đóng băng phiên bản (Immutable Version per Run), cổng duyệt Write Gate và trích xuất quy trình từ lịch sử C04 / thao tác mẫu C05."
        pills={[
          {
            id: 'pill-builder',
            label: '1. Interactive Workflow Builder (Focused Canvas)',
            icon: <GitBranch className="size-3.5" />,
            active: viewMode === 'builder',
            onClick: () => setViewMode('builder'),
          },
          {
            id: 'pill-catalog',
            label: `2. Danh mục Workflow & Candidate (${workflows.length})`,
            icon: <Layers className="size-3.5" />,
            active: viewMode === 'catalog',
            onClick: () => setViewMode('catalog'),
          },
          {
            id: 'pill-runs',
            label: `3. Lịch sử Thực thi & Version Snapshot (${currentWorkflow.runs.length})`,
            icon: <History className="size-3.5" />,
            active: viewMode === 'run_detail',
            onClick: () => setViewMode('run_detail'),
          },
        ]}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <TactileButton
              variant="tactile-pill"
              size="sm"
              icon={<Clock className="size-4" />}
              onClick={() => navigate('/schedules')}
            >
              Mở Lịch & Day-plan
            </TactileButton>
            <TactileButton
              variant="primary-ink"
              size="sm"
              icon={<Plus className="size-4" />}
              onClick={() => setCreateModalOpen(true)}
            >
              + Tạo Workflow mới
            </TactileButton>
          </div>
        }
      />

      {/* 4. CORE ENTITY DISTINCTION STRIP (4 Thực thể bắt buộc theo content2.md & content3.md §10) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <div className="ds-tactile-card p-3.5 bg-[#FEFDFA] space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#C86728]">
              1. Workflow Definition
            </span>
            <TactileMetaChip label="ID" value={currentWorkflow.id} highlight />
          </div>
          <p className="text-[14px] font-extrabold text-[#1D1C27] truncate">
            {currentWorkflow.title}
          </p>
          <p className="text-[12px] text-[#4E4A40]">
            Định nghĩa quy trình nghiệp vụ gắn với dự án <strong className="font-mono">{activeProject.code}</strong>.
          </p>
        </div>

        <div className="ds-tactile-card p-3.5 bg-[#FEFDFA] space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#6E582C]">
              2. Workflow Version (Immutable)
            </span>
            <TactileSemanticBadge
              tone={currentWorkflow.maturity === 'Validated' ? 'success' : 'approval'}
            >
              {activeVersionLabel}
            </TactileSemanticBadge>
          </div>
          <p className="text-[14px] font-extrabold text-[#1D1C27]">
            Sửa Node → Sinh Version Mới
          </p>
          <p className="text-[12px] text-[#4E4A40]">
            Tuyệt đối không ghi đè làm sai lệch lịch sử của các lần chạy (`v2.0`, `v2.1`) trước đó.
          </p>
        </div>

        <div className="ds-tactile-card p-3.5 bg-[#FEFDFA] space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#1E4E79]">
              3. Workflow Run (Version-Bound)
            </span>
            <TactileMetaChip
              label="Runs"
              value={`${currentWorkflow.runs.length} phiên`}
            />
          </div>
          <p className="text-[14px] font-extrabold text-[#1D1C27]">
            {currentWorkflow.runs[0]
              ? `Run mới nhất: ${currentWorkflow.runs[0].id} (${currentWorkflow.runs[0].version})`
              : 'Chưa có Run thật (Chỉ mới Simulation)'}
          </p>
          <p className="text-[12px] text-[#4E4A40]">
            Mỗi lần kích hoạt khóa cứng vào một `Workflow Version` và `RunLeaseToken`.
          </p>
        </div>

        <div className="ds-tactile-card p-3.5 bg-[#FEFDFA] space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#185C37]">
              4. Execution Step (Typed Node)
            </span>
            <TactileMetaChip
              label="Đang chọn"
              value={`Bước #${activeSelectedNode?.stepNumber ?? 1}/${activeNodes.length}`}
              highlight
            />
          </div>
          <p className="text-[14px] font-extrabold text-[#1D1C27] truncate">
            {activeSelectedNode?.title ?? 'Chọn 1 Node trên Canvas'}
          </p>
          <p className="text-[12px] text-[#4E4A40] truncate">
            Adapter: <code className="font-mono font-bold">{activeSelectedNode?.adapterName}</code>
          </p>
        </div>
      </div>

      {/* ======================================================================
         MODE A: CATALOG & TEMPLATES VIEW (BALANCED EXPRESSION)
         ====================================================================== */}
      {viewMode === 'catalog' && (
        <div className="ds-section-tray p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[20px] font-extrabold text-[#1D1C27]">
                Danh mục Quy trình Chuẩn & Quy trình Ứng viên (Candidate Workflows).
              </h2>
              <p className="text-[13px] text-[#4E4A40]">
                Phân biệt rõ quy trình đã kiểm chứng (`Validated`) với quy trình ứng viên trích xuất từ lịch sử tác vụ (`C04`) hoặc thao tác mẫu (`C05`).
              </p>
            </div>
            <div className="w-full sm:w-80">
              <TactileInput
                value={wfSearch}
                onChange={(e) => setWfSearch(e.target.value)}
                clearable
                onClear={() => setWfSearch('')}
                icon={<Search className="size-4" />}
                placeholder="Tìm quy trình theo tên, ID, phiên bản..."
              />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {workflows
              .filter(
                (w) =>
                  !wfSearch.trim() ||
                  w.title.toLowerCase().includes(wfSearch.toLowerCase()) ||
                  w.id.toLowerCase().includes(wfSearch.toLowerCase())
              )
              .map((wf) => {
                const isSelected = wf.id === currentWorkflow.id;
                const isCandidate = wf.maturity !== 'Validated';
                return (
                  <div
                    key={wf.id}
                    className={`rounded-[18px] p-4 border-[1.5px] transition-all space-y-3 ${
                      isSelected
                        ? 'bg-[#FEFDFA] border-[#C86728] shadow-[0_3px_0_#C86728]'
                        : 'bg-[#FAF5EC] border-[#CFC4B0] hover:bg-[#FEFDFA]'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[12px] font-extrabold text-[#C86728] px-2 py-0.5 rounded bg-[#F4D7C3] border border-[#DF9B6C]">
                            {wf.id}
                          </span>
                          <TactileMetaChip label="Version" value={wf.version} highlight />
                          <TactileSemanticBadge
                            tone={wf.maturity === 'Validated' ? 'success' : 'approval'}
                          >
                            {wf.maturity}
                          </TactileSemanticBadge>
                        </div>
                        <h3 className="text-[16px] font-extrabold text-[#1D1C27]">{wf.title}</h3>
                      </div>
                    </div>

                    <p className="text-[13px] text-[#4E4A40] leading-relaxed">{wf.description}</p>

                    <div className="rounded-xl bg-[#F2EDE1] border border-[#DED6C6] p-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                      <div className="flex flex-wrap items-center gap-2">
                        <TactileMetaChip label="Số bước" value={`${wf.nodes.length} Nodes`} />
                        <TactileMetaChip label="Lịch sử Run" value={`${wf.runs.length} Runs`} />
                        {wf.scheduleCron && (
                          <span className="font-mono text-[11.5px] text-[#6E582C] font-bold">
                            ⏰ {wf.scheduleCron}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex items-center gap-2">
                        <TactileButton
                          variant="primary-ink"
                          size="sm"
                          icon={<GitBranch className="size-3.5" />}
                          onClick={() => {
                            handleSelectWorkflow(wf.id);
                            setViewMode('builder');
                            navigate(`/workflows/${wf.id}`);
                          }}
                        >
                          Mở trong Canvas Builder
                        </TactileButton>
                        {wf.runs.length > 0 && (
                          <TactileButton
                            variant="tactile-pill"
                            size="sm"
                            icon={<History className="size-3.5" />}
                            onClick={() => {
                              handleSelectWorkflow(wf.id);
                              setViewMode('run_detail');
                              navigate(`/workflows/${wf.id}/runs/${wf.runs[0].id}`);
                            }}
                          >
                            Xem Run Snapshot
                          </TactileButton>
                        )}
                      </div>

                      {isCandidate && (
                        <TactileButton
                          variant="warm-bronze"
                          size="sm"
                          icon={<ShieldCheck className="size-3.5" />}
                          onClick={() => handlePromoteCandidate(wf.id)}
                        >
                          Phê duyệt Candidate Workflow
                        </TactileButton>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ======================================================================
         MODE B: RUN SNAPSHOT DETAIL VIEW (/workflows/[workflowId]/runs/[runId])
         ====================================================================== */}
      {viewMode === 'run_detail' && (
        <div className="ds-section-tray p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-[#1D1C27] text-[#FEFDFA] font-mono text-[11.5px] font-extrabold">
                  WORKFLOW RUN SNAPSHOT
                </span>
                <TactileMetaChip
                  label="Workflow"
                  value={currentWorkflow.id}
                  highlight
                />
                <TactileMetaChip
                  label="Locked Version"
                  value={activeRunDetail?.version ?? currentWorkflow.version}
                />
              </div>
              <h2 className="mt-1 text-[20px] font-extrabold text-[#1D1C27]">
                Chi tiết Phiên thực thi: {activeRunDetail?.id ?? 'wfr-03'} — Khóa cứng theo phiên bản {activeRunDetail?.version ?? 'v2.1'}.
              </h2>
              <p className="text-[13px] text-[#4E4A40]">
                {activeRunDetail?.summary ??
                  'Mọi bước thực thi (Execution Steps) dưới đây được đóng băng theo đúng cấu trúc DAG tại thời điểm khởi chạy.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <TactileButton
                variant="tactile-pill"
                size="sm"
                onClick={() => {
                  setViewMode('builder');
                  navigate(`/workflows/${currentWorkflow.id}`);
                }}
              >
                ← Quay lại Workflow Canvas
              </TactileButton>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                icon={<Eye className="size-3.5" />}
                onClick={() => setEvidenceInspectorOpen(true)}
              >
                Mở Bằng chứng REA
              </TactileButton>
            </div>
          </div>

          {/* Selector between runs */}
          <div className="flex flex-wrap items-center gap-2">
            {currentWorkflow.runs.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => navigate(`/workflows/${currentWorkflow.id}/runs/${r.id}`)}
                className={`px-3.5 py-1.5 rounded-xl border-[1.5px] text-[12.5px] font-bold flex items-center gap-2 cursor-pointer ${
                  activeRunDetail?.id === r.id
                    ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27]'
                    : 'bg-[#FEFDFA] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                }`}
              >
                <span className="font-mono font-extrabold">{r.id}</span>
                <span>· {r.version}</span>
                <span>· {r.startedAt}</span>
                <TactileSemanticBadge
                  tone={
                    r.status === 'completed'
                      ? 'success'
                      : r.status === 'unknown'
                      ? 'unknown'
                      : 'warning'
                  }
                >
                  {r.status.toUpperCase()}
                </TactileSemanticBadge>
              </button>
            ))}
          </div>

          {/* Execution Steps Breakdown for this Run */}
          <div className="space-y-2.5">
            {currentWorkflow.nodes.map((node) => {
              const spec = getNodeInspectorSpec(node);
              const isUnknownStep =
                activeRunDetail?.id === 'wfr-02' &&
                (node.kind === 'adapter_write' || node.kind === 'reconcile');
              const isPausedGate =
                activeRunDetail?.id === 'wfr-03' && node.kind === 'approval_gate';

              const stepTone: SemanticBadgeTone = isUnknownStep
                ? 'unknown'
                : isPausedGate
                ? 'approval'
                : node.status === 'warning'
                ? 'warning'
                : 'success';

              const stepStatusLabel = isUnknownStep
                ? 'UNKNOWN · Khóa Replay'
                : isPausedGate
                ? 'Awaiting Approval (appr-kans-tiktok-01)'
                : node.status === 'warning'
                ? 'PARTIAL (2/5 Full · 3 Audio-only)'
                : 'COMPLETED · Verified';

              return (
                <div
                  key={node.id}
                  className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-3.5 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-7 h-7 rounded-lg bg-[#F4D7C3] border border-[#DF9B6C] text-[#5A2B0E] font-extrabold text-[12px] flex items-center justify-center">
                        #{node.stepNumber}
                      </span>
                      <div>
                        <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">
                          {node.title}
                        </h4>
                        <p className="text-[11.5px] font-mono text-[#7C7465]">
                          Adapter: <strong className="text-[#1D1C27]">{node.adapterName}</strong> · I/O:{' '}
                          {node.inputSchema} → {node.outputSchema}
                        </p>
                      </div>
                    </div>
                    <TactileSemanticBadge tone={stepTone}>
                      {stepStatusLabel}
                    </TactileSemanticBadge>
                  </div>

                  <div className="rounded-xl bg-[#FAF5EC] border border-[#DED6C6] p-2.5 text-[12px] font-mono text-[#4E4A40] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <span>Output Snapshot: {spec.sampleOutput}</span>
                    {isUnknownStep && (
                      <TactileButton
                        variant="warm-bronze"
                        size="xs"
                        onClick={() => navigate('/publishing/pub-kans-threads-01')}
                      >
                        Mở Đối soát Threads #377901 →
                      </TactileButton>
                    )}
                    {isPausedGate && (
                      <TactileButton
                        variant="warm-bronze"
                        size="xs"
                        onClick={() => navigate('/approvals')}
                      >
                        Mở Cổng Duyệt Write Gate →
                      </TactileButton>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================================
         MODE C: 5-ZONE INTERACTIVE WORKFLOW BUILDER & CANVAS (FOCUSED MODE)
         ====================================================================== */}
      {viewMode === 'builder' && (
        <div className="space-y-4">
          {/* ------------------------------------------------------------------
             ZONE 1: TOP WORKFLOW TOOLBAR
             ------------------------------------------------------------------ */}
          <div className="ds-tactile-card p-3.5 bg-[#FEFDFA] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            {/* Left: Workflow Selector + Version & Maturity Badges */}
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-[11.5px] font-extrabold uppercase tracking-wider text-[#5A2B0E] px-2.5 py-1 rounded-xl bg-[#F4D7C3] border border-[#DF9B6C]">
                Zone 1 · Top Toolbar
              </span>

              {/* Selector chuyen doi giua cac workflows */}
              <div className="flex flex-wrap items-center gap-1.5">
                {workflows.map((wf) => {
                  const active = wf.id === currentWorkflow.id;
                  return (
                    <button
                      key={wf.id}
                      type="button"
                      onClick={() => handleSelectWorkflow(wf.id)}
                      className={`px-3 py-1.5 rounded-full text-[12.5px] font-extrabold border-[1.5px] transition-all cursor-pointer ${
                        active
                          ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27] shadow-[0_2px_0_#0B0A10]'
                          : 'bg-[#FAF5EC] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#EFE6D1]'
                      }`}
                    >
                      {wf.id}
                    </button>
                  );
                })}
              </div>

              <TactileMetaChip
                label="Version"
                value={activeVersionLabel}
                highlight
              />

              <TactileSemanticBadge
                tone={
                  currentWorkflow.maturity === 'Validated'
                    ? 'success'
                    : 'approval'
                }
              >
                Maturity: {currentWorkflow.maturity}
              </TactileSemanticBadge>
            </div>

            {/* Right: Action Buttons (Preflight Validate, Simulation vs Real Execution, Promote Candidate) */}
            <div className="flex flex-wrap items-center gap-2">
              <TactileButton
                variant={showLibrary ? 'primary-ink' : 'tactile-pill'}
                size="sm"
                icon={<Layers className="size-4" />}
                onClick={() => setShowLibrary((v) => !v)}
              >
                {showLibrary ? 'Ẩn Node Library' : 'Node Library'}
              </TactileButton>
              <TactileButton
                variant={showInspector ? 'primary-ink' : 'tactile-pill'}
                size="sm"
                icon={<Eye className="size-4" />}
                onClick={() => setShowInspector((v) => !v)}
              >
                {showInspector ? 'Ẩn Inspector' : `Inspector${activeSelectedNode ? ` · #${activeSelectedNode.stepNumber}` : ''}`}
              </TactileButton>
              <TactileButton
                variant={showLedger ? 'primary-ink' : 'tactile-pill'}
                size="sm"
                icon={<History className="size-4" />}
                onClick={() => setShowLedger((v) => !v)}
              >
                {showLedger ? 'Ẩn Run history / Validation' : 'Run history / Validation'}
              </TactileButton>
              <TactileButton
                variant="tactile-pill"
                size="sm"
                icon={<ShieldCheck className="size-4 text-[#185C37]" />}
                loading={preflightRunning}
                disabled={preflightRunning || simulating || realExecRunning}
                onClick={handleRunPreflight}
              >
                {preflightRunning ? 'Đang validate…' : 'Preflight Validate (4/4) (demo)'}
              </TactileButton>

              <TactileButton
                variant="tactile-pill"
                size="sm"
                loading={simulating}
                disabled={simulating || preflightRunning || realExecRunning}
                icon={<Play className="size-4 text-[#1E4E79]" />}
                onClick={handleRunSimulation}
              >
                {simulating ? 'Đang giả lập…' : 'Chạy giả lập (Simulation / Dry-run) (demo)'}
              </TactileButton>

              <TactileButton
                variant="primary-ink"
                size="sm"
                icon={<Sparkles className="size-4 text-[#F6D365]" />}
                loading={realExecRunning}
                disabled={realExecRunning || simulating || preflightRunning}
                onClick={handleTriggerRealExecution}
              >
                {realExecRunning ? 'Đang xếp hàng…' : 'Kích hoạt Thực thi (Real Execution)'}
              </TactileButton>

              {currentWorkflow.maturity !== 'Validated' && (
                <TactileButton
                  variant="warm-bronze"
                  size="sm"
                  icon={<CheckCircle2 className="size-4" />}
                  onClick={() => handlePromoteCandidate(currentWorkflow.id)}
                >
                  Phê duyệt Candidate Workflow
                </TactileButton>
              )}
            </div>
          </div>

          {/* ------------------------------------------------------------------
             MIDDLE 3 ZONES: LEFT LIBRARY (2) + CENTER CANVAS (3) + RIGHT INSPECTOR (4)
             ------------------------------------------------------------------ */}
          <div className={showLibrary || showInspector ? "grid grid-cols-1 lg:grid-cols-12 gap-4 items-start" : "grid grid-cols-1 gap-4 items-start"}>
            {/* ZONE 2: LEFT NODE LIBRARY (panel an/mo khi can) */}
            <div className={showLibrary ? "lg:col-span-3 ds-tactile-card p-3.5 bg-[#FEFDFA] space-y-3" : "hidden"}>
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E582C]">
                    Zone 2 · Node Library
                  </span>
                  <h3 className="text-[15.5px] font-extrabold text-[#1D1C27]">
                    12 Nhóm Node Chuẩn.
                  </h3>
                </div>
                <TactileMetaChip value="12 Nhóm" highlight />
              </div>

              <TactileInput
                value={nodeSearch}
                onChange={(e) => setNodeSearch(e.target.value)}
                clearable
                onClear={() => setNodeSearch('')}
                icon={<Search className="size-3.5" />}
                placeholder="Tìm trong 12 nhóm node..."
              />

              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {filteredNodeGroups.map((tpl) => (
                  <div
                    key={tpl.groupId}
                    className="rounded-[14px] p-2.5 bg-[#FAF5EC] border border-[#CFC4B0] hover:border-[#8B713E] transition-all space-y-1.5"
                  >
                    <div className="flex items-start justify-between gap-1.5">
                      <div>
                        <span className="text-[11px] font-extrabold text-[#C86728] block">
                          {tpl.groupName}
                        </span>
                        <h4 className="text-[13px] font-extrabold text-[#1D1C27] leading-snug">
                          {tpl.viGroupName}
                        </h4>
                      </div>
                      {tpl.requiresWriteGate && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-extrabold bg-[#F7ECD5] text-[#6B4D12] border border-[#D4B26A]">
                          Write Gate
                        </span>
                      )}
                    </div>

                    <p className="text-[11.5px] text-[#4E4A40] leading-snug">
                      {tpl.description}
                    </p>

                    <div className="text-[10.5px] font-mono text-[#7C7465] truncate">
                      Adapter: <strong className="text-[#1D1C27]">{tpl.adapterName}</strong>
                    </div>

                    <div className="pt-1">
                      <TactileButton
                        variant="tactile-pill"
                        size="xs"
                        className="w-full"
                        icon={<Plus className="size-3.5" />}
                        onClick={() => handleAddNodeFromLibrary(tpl)}
                      >
                        + Thêm Node vào Canvas
                      </TactileButton>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* ================================================================
               ZONE 3: CENTER INTERACTIVE WORKFLOW CANVAS — 5 cols
               ================================================================ */}
            <div className={(showLibrary && showInspector ? "lg:col-span-5 " : showLibrary || showInspector ? "lg:col-span-8 " : "") + "ds-tactile-card overflow-hidden bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] flex flex-col"}>
              {/* Canvas Header Bar */}
              <div className="px-3.5 py-2.5 bg-[#EAE1CE] border-b border-[#CFC4B0] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#5A2B0E] px-2 py-0.5 rounded bg-[#F4D7C3] border border-[#DF9B6C]">
                    Zone 3 · DAG Canvas
                  </span>
                  <span className="text-[13px] font-extrabold text-[#1D1C27]">
                    {currentWorkflow.id} ({activeNodes.length} Nodes)
                  </span>
                </div>

                {/* Zoom In / Out / Fit View Controls */}
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setZoomPercent((z) => Math.max(75, z - 10))}
                    title="Thu nhỏ Canvas (Zoom Out)"
                    className="p-1.5 rounded-lg bg-[#FEFDFA] border border-[#CFC4B0] text-[#1D1C27] hover:bg-[#EFE6D1] cursor-pointer"
                  >
                    <ZoomOut className="size-3.5" />
                  </button>
                  <span className="px-2 py-0.5 text-[11.5px] font-mono font-extrabold text-[#1D1C27]">
                    {zoomPercent}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomPercent((z) => Math.min(130, z + 10))}
                    title="Phóng to Canvas (Zoom In)"
                    className="p-1.5 rounded-lg bg-[#FEFDFA] border border-[#CFC4B0] text-[#1D1C27] hover:bg-[#EFE6D1] cursor-pointer"
                  >
                    <ZoomIn className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setZoomPercent(100)}
                    title="Khớp khung nhìn (Fit View)"
                    className="px-2 py-1 rounded-lg bg-[#FEFDFA] border border-[#CFC4B0] text-[11px] font-bold text-[#1D1C27] hover:bg-[#EFE6D1] cursor-pointer flex items-center gap-1"
                  >
                    <Maximize2 className="size-3" />
                    <span>Fit View</span>
                  </button>
                </div>
              </div>

              {/* Technical Graph Paper Canvas Surface (.ds-texture-graph per DESIGN_SYSTEM.md §2.1 FOCUSED) */}
              <div
                className="p-4 ds-texture-graph flex-1 min-h-[540px] max-h-[600px] overflow-y-auto space-y-2"
                style={{
                  transform: `scale(${zoomPercent / 100})`,
                  transformOrigin: 'top center',
                }}
              >
                {activeNodes.map((node, idx) => {
                  const isSelected = node.id === activeSelectedNode?.id;
                  const isSimulatingThis = simulatingStepIndex === idx;
                  const isSimulatedDone =
                    (simulatingStepIndex !== null && idx < simulatingStepIndex) ||
                    simulationCompleted;

                  const kindBadgeMap: Record<
                    WorkflowNodeSpec['kind'],
                    { label: string; bg: string; border: string; fg: string }
                  > = {
                    trigger: {
                      label: 'TRIGGER',
                      bg: '#EFE6D1',
                      border: '#C2AA78',
                      fg: '#473614',
                    },
                    rea_eye_read: {
                      label: 'REA-MẮT EYE READ',
                      bg: '#CCDFED',
                      border: '#82B1D8',
                      fg: '#1B3F60',
                    },
                    media_intel: {
                      label: 'REA-MEDIA INTEL',
                      bg: '#F1D1DB',
                      border: '#D686A1',
                      fg: '#571A30',
                    },
                    llm_synthesis: {
                      label: 'AI SYNTHESIS',
                      bg: '#DDD2ED',
                      border: '#9E85D1',
                      fg: '#2E1D52',
                    },
                    approval_gate: {
                      label: 'WRITE APPROVAL GATE',
                      bg: '#F7ECD5',
                      border: '#D4B26A',
                      fg: '#6B4D12',
                    },
                    adapter_write: {
                      label: 'ADAPTER WRITE (POST)',
                      bg: '#F4D7C3',
                      border: '#DF9B6C',
                      fg: '#5A2B0E',
                    },
                    reconcile: {
                      label: 'RECONCILE READ-ONLY',
                      bg: '#CBE3D3',
                      border: '#7AB893',
                      fg: '#164228',
                    },
                  };

                  const kStyle = kindBadgeMap[node.kind];

                  return (
                    <React.Fragment key={node.id}>
                      {/* Node Card */}
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => setSelectedNodeId(node.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedNodeId(node.id);
                          }
                        }}
                        className={`rounded-[16px] p-3.5 border-[2px] transition-all cursor-pointer select-none space-y-2 ${
                          isSimulatingThis
                            ? 'bg-[#FEFDFA] border-[#1E4E79] shadow-[0_0_0_3px_rgba(30,78,121,0.22)]'
                            : isSelected
                            ? 'bg-[#FEFDFA] border-[#6E582C] shadow-[0_3.5px_0_#6E582C]'
                            : 'bg-[#FEFDFA]/95 border-[#CFC4B0] hover:border-[#8B713E]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              style={{
                                backgroundColor: kStyle.bg,
                                borderColor: kStyle.border,
                                color: kStyle.fg,
                              }}
                              className="px-2 py-0.5 rounded-md text-[10.5px] font-extrabold border"
                            >
                              {kStyle.label}
                            </span>
                            <span className="font-mono text-[11px] font-bold text-[#7C7465]">
                              {node.id}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {isSimulatingThis ? (
                              <TactileSemanticBadge tone="info">
                                Simulating...
                              </TactileSemanticBadge>
                            ) : isSimulatedDone ? (
                              <TactileSemanticBadge tone="success">
                                Dry-run OK ✓
                              </TactileSemanticBadge>
                            ) : node.status === 'warning' ? (
                              <TactileSemanticBadge tone="warning">
                                PARTIAL (STT Gate)
                              </TactileSemanticBadge>
                            ) : (
                              <TactileSemanticBadge tone="success">
                                Schema Valid
                              </TactileSemanticBadge>
                            )}

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (
                                  !window.confirm(
                                    `Xóa Node "${node.title}" khỏi bản nháp ${activeVersionLabel}? Hành động này tạo version nháp mới, không ảnh hưởng runs cũ.`
                                  )
                                )
                                  return;
                                handleRemoveNode(node.id);
                              }}
                              title="Xóa Node này khỏi bản nháp (cần xác nhận)"
                              className="p-1 rounded-lg text-[#8A1C1C] hover:bg-[#FCE6E6] cursor-pointer"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-[14px] font-extrabold text-[#1D1C27]">
                            {node.title}
                          </h4>
                          <code className="text-[11px] font-mono font-bold text-[#6E582C] bg-[#FAF5EC] px-2 py-0.5 rounded border border-[#DED6C6]">
                            {node.adapterName}
                          </code>
                        </div>

                        {/* Typed I/O Ports (inputSchema -> outputSchema) */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px] font-mono">
                          <div className="rounded-lg bg-[#FAF5EC] border border-[#DED6C6] px-2.5 py-1 flex items-center justify-between">
                            <span className="text-[#7C7465] font-sans font-bold">IN:</span>
                            <span className="text-[#1D1C27] font-bold truncate ml-1">
                              {node.inputSchema}
                            </span>
                          </div>
                          <div className="rounded-lg bg-[#EEF7F1] border border-[#8EC9A3] px-2.5 py-1 flex items-center justify-between">
                            <span className="text-[#185C37] font-sans font-bold">OUT:</span>
                            <span className="text-[#164228] font-bold truncate ml-1">
                              {node.outputSchema}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Directed Edge Connector between Nodes with Typed Data Flow */}
                      {idx < activeNodes.length - 1 && (
                        <div className="flex flex-col items-center justify-center py-0.5">
                          <div className="h-3 w-[2px] bg-[#8B713E]" />
                          <div className="px-2.5 py-0.5 rounded-full bg-[#EFE6D1] border border-[#C2AA78] text-[10.5px] font-mono font-bold text-[#473614] flex items-center gap-1 shadow-2xs">
                            <span>{node.outputSchema}</span>
                            <ArrowRight className="size-3 text-[#6E582C]" />
                            <span>{activeNodes[idx + 1].inputSchema}</span>
                          </div>
                          <div className="h-3 w-[2px] bg-[#8B713E]" />
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            {/* ZONE 4: RIGHT NODE INSPECTOR (panel an/mo khi can) */}
            <div className={showInspector ? "lg:col-span-4 ds-tactile-card p-4 bg-[#FEFDFA] space-y-3.5" : "hidden"}>
              <div className="flex items-center justify-between gap-2 border-b border-[#DED6C6] pb-2.5">
                <div>
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#6E582C]">
                    Zone 4 · Node & Parameter Inspector
                  </span>
                  <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                    {activeSelectedNode?.title ?? 'Chọn Node để thanh tra.'}
                  </h3>
                </div>
                <TactileMetaChip
                  label="Step"
                  value={`#${activeSelectedNode?.stepNumber ?? 1}`}
                  highlight
                />
              </div>

              {activeSelectedNode && inspectorSpec && (
                <div className="space-y-3 text-[12.5px]">
                  {/* 1. Adapter / Capability */}
                  <div className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                    <span className="text-[11px] font-extrabold uppercase text-[#7C7465] block">
                      1. Adapter / Capability Binding
                    </span>
                    <div className="flex items-center justify-between">
                      <code className="font-mono text-[13px] font-extrabold text-[#1D1C27]">
                        {activeSelectedNode.adapterName}
                      </code>
                      <TactileSemanticBadge
                        tone={activeSelectedNode.status === 'warning' ? 'warning' : 'success'}
                      >
                        {activeSelectedNode.status === 'warning'
                          ? 'Conditional (Sherpa STT)'
                          : 'Capability Ready'}
                      </TactileSemanticBadge>
                    </div>
                  </div>

                  {/* 2. Typed Input & Output Schema */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="rounded-[12px] bg-[#FAF5EC] border border-[#DED6C6] p-2.5 space-y-1">
                      <span className="text-[11px] font-extrabold uppercase text-[#7C7465] block">
                        Input Schema
                      </span>
                      <code className="font-mono text-[12px] font-bold text-[#1D1C27] block">
                        {activeSelectedNode.inputSchema}
                      </code>
                    </div>
                    <div className="rounded-[12px] bg-[#EEF7F1] border border-[#8EC9A3] p-2.5 space-y-1">
                      <span className="text-[11px] font-extrabold uppercase text-[#185C37] block">
                        Output Schema
                      </span>
                      <code className="font-mono text-[12px] font-bold text-[#164228] block">
                        {activeSelectedNode.outputSchema}
                      </code>
                    </div>
                  </div>

                  {/* 3. Parameter Mapping & Variable References */}
                  <div className="rounded-[12px] bg-[#1D1C27] text-[#F1ECE0] p-3 space-y-2 border border-[#6E582C]">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#F6D365]">
                        3. Parameter Mapping & Variable References
                      </span>
                      <Code2 className="size-4 text-[#E8DBBE]" />
                    </div>
                    <div className="space-y-1.5 font-mono text-[11.5px]">
                      <div className="bg-[#2B2938] px-2.5 py-1.5 rounded-lg border border-[#4E4A40]">
                        <span className="text-[#9E9585] block text-[10px]">SOURCE EXPRESSION:</span>
                        <span className="text-[#90B8DF] break-all">
                          {inspectorSpec.mappingFrom}
                        </span>
                      </div>
                      <div className="bg-[#2B2938] px-2.5 py-1.5 rounded-lg border border-[#4E4A40]">
                        <span className="text-[#9E9585] block text-[10px]">TARGET BINDING:</span>
                        <span className="text-[#8EC9A3] break-all">
                          {inspectorSpec.mappingTo}
                        </span>
                      </div>
                      <div className="bg-[#2B2938] px-2.5 py-1.5 rounded-lg border border-[#4E4A40]">
                        <span className="text-[#9E9585] block text-[10px]">CANONICAL PIPELINE BINDING:</span>
                        <span className="text-[#F6D365] break-all">
                          {'{{steps.rea_eye_read.output.eyeRecords}} → {{steps.media_intel.input.videoUrls}}'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 4. Permission & Approval Requirement */}
                  <div className="rounded-[12px] bg-[#F7ECD5] border border-[#D4B26A] p-3 space-y-1">
                    <div className="flex items-center gap-1.5 font-extrabold text-[#6B4D12]">
                      <ShieldAlert className="size-4 shrink-0" />
                      <span>4. Permission & Approval Requirement</span>
                    </div>
                    <p className="text-[#4E4A40] leading-snug">
                      {inspectorSpec.permissionGate}
                    </p>
                  </div>

                  {/* 5. Failure & Recovery Policy (Strict adapter_write rule!) */}
                  <div className="rounded-[12px] bg-[#FCE6E6] border border-[#E09494] p-3 space-y-1">
                    <div className="flex items-center gap-1.5 font-extrabold text-[#8A1C1C]">
                      <AlertTriangle className="size-4 shrink-0" />
                      <span>5. Failure & Recovery Policy (Fail-Closed)</span>
                    </div>
                    <p className="text-[#5C1414] leading-snug font-medium">
                      {inspectorSpec.failurePolicy}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* ------------------------------------------------------------------
             ZONE 5: BOTTOM VALIDATION, VERSION HISTORY & RUN SNAPSHOT PANEL (4 TABS)
             ------------------------------------------------------------------ */}
          <div className={showLedger ? "ds-section-tray p-4 space-y-3.5" : "hidden"}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFC4B0] pb-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#5A2B0E] px-2.5 py-1 rounded-lg bg-[#F4D7C3] border border-[#DF9B6C]">
                  Zone 5 · Validation & Run Ledger
                </span>
                {(
                  [
                    {
                      id: 'preflight',
                      label: '1. Preflight Validation (4 Cổng)',
                    },
                    {
                      id: 'simulation',
                      label: '2. Simulation vs Real Run Output',
                    },
                    {
                      id: 'runs',
                      label: `3. Workflow Runs History (${currentWorkflow.runs.length})`,
                    },
                    {
                      id: 'candidates',
                      label: '4. Candidate Extraction (C04 & C05)',
                    },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setBottomTab(t.id)}
                    className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-extrabold border transition-all cursor-pointer ${
                      bottomTab === t.id
                        ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#1D1C27] shadow-[0_2px_0_#0B0A10]'
                        : 'bg-[#FEFDFA] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {preflightPassed && (
                <TactileSemanticBadge tone="success">
                  4/4 Preflight Gates Passed
                </TactileSemanticBadge>
              )}
            </div>

            {/* TAB 1: PREFLIGHT VALIDATION (4 CỔNG) */}
            {bottomTab === 'preflight' && (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
                {[
                  {
                    gate: 'Cổng 1: Required Fields Check',
                    status: 'PASS',
                    tone: 'success' as SemanticBadgeTone,
                    detail:
                      'Đầy đủ ProjectContext (KANS-377), Actor (@kemkhongta / @haodaojrk5), Tag 6 số và I/O Schema giữa toàn bộ các Node.',
                  },
                  {
                    gate: 'Cổng 2: Capability Readiness Check',
                    status: 'PASS (1 Conditional)',
                    tone: 'warning' as SemanticBadgeTone,
                    detail:
                      'REA-MẮT Gateway (18767) & FFmpeg Render ONLINE. Lưu ý: miro/media_intel đang thiếu Sherpa STT local → giữ nhãn PARTIAL cho 3 video phụ.',
                  },
                  {
                    gate: 'Cổng 3: Permission & Write Gate Check',
                    status: 'ENFORCED',
                    tone: 'approval' as SemanticBadgeTone,
                    detail:
                      'Node #5 (Write Gate) chặn trước Node #6 (adapter_write). Khóa cứng Fingerprint sha256:8f9a…21c & Revision rev-4.',
                  },
                  {
                    gate: 'Cổng 4: Dependency & Duplicate Check',
                    status: 'PASS',
                    tone: 'success' as SemanticBadgeTone,
                    detail:
                      'Không có chu trình lặp (DAG hợp lệ). Guard chống trùng Publication & Attempt Journal đang bật (cấm replay UNKNOWN).',
                  },
                ].map((g) => (
                  <div
                    key={g.gate}
                    className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-[13.5px] font-extrabold text-[#1D1C27]">
                        {g.gate}
                      </h4>
                      <TactileSemanticBadge tone={g.tone}>
                        {g.status}
                      </TactileSemanticBadge>
                    </div>
                    <p className="text-[12px] text-[#4E4A40] leading-relaxed">
                      {g.detail}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {/* TAB 2: SIMULATION VS REAL RUN OUTPUT */}
            {bottomTab === 'simulation' && (
              <div className="space-y-3.5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">
                      Chế độ Chạy Giả lập (Simulation / Dry-run Test)
                    </h4>
                    <TactileSemanticBadge tone="info">
                      Zero External Side-Effect
                    </TactileSemanticBadge>
                  </div>
                  <p className="text-[12.5px] text-[#4E4A40]">
                    Kiểm tra luồng truyền tham số (`Parameter Mapping`) trên dữ liệu mẫu KANS 377 mà không bấm nút Post thật trên trình duyệt.
                  </p>
                  <div className="rounded-xl bg-[#1D1C27] text-[#F1ECE0] p-3 font-mono text-[11.5px] space-y-1">
                    <p className="text-[#8EC9A3]">
                      [DRY-RUN] Step 1..4: Typed I/O schemas validated (19 shots mapped → rev-4).
                    </p>
                    <p className="text-[#F6D365]">
                      [DRY-RUN] Step 5 (Write Gate): Simulated token bound to sha256:8f9a4c21...9021.
                    </p>
                    <p className="text-[#90B8DF]">
                      [DRY-RUN] Step 6 (adapter_write): Skipped external click (dry_run=true).
                    </p>
                  </div>
                </div>

                <div className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">
                      Chế độ Thực thi Thật (Real Execution Output)
                    </h4>
                    <TactileSemanticBadge tone="approval">
                      Requires Bound Approval & Fresh Eye
                    </TactileSemanticBadge>
                  </div>
                  <p className="text-[12.5px] text-[#4E4A40]">
                    Gắn với Lease thật của Profile 20 (`#13029`), ghi Attempt Journal trước khi chạm nút Post và đọc lại biên nhận qua `read_via_eye`.
                  </p>
                  <div className="rounded-xl bg-[#FAF5EC] border border-[#DED6C6] p-3 font-mono text-[11.5px] text-[#1D1C27] space-y-1">
                    <p>
                      • Run <strong className="text-[#C86728]">wfr-03 (v2.1)</strong>: Đang dừng ở Node #5 chờ Operator duyệt <code className="font-bold">appr-kans-tiktok-01</code>.
                    </p>
                    <p>
                      • Run <strong className="text-[#8A1C1C]">wfr-02 (v2.1)</strong>: Node #7 ghi nhận <code className="font-bold">UNKNOWN</code> trên Threads @kemkhongta → Đã khóa replay.
                    </p>
                  </div>
                </div>
              </div>
              <div className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">
                    Lịch sử Dry-run local (demo — phiên này)
                  </h4>
                  <TactileSemanticBadge tone="info">
                    {localSimHistory.length} lượt · không phải backend run
                  </TactileSemanticBadge>
                </div>
                {localSimHistory.length === 0 ? (
                  <p className="text-[12.5px] text-[#4E4A40]">
                    Chưa có lượt giả lập nào trong phiên này. Bấm &ldquo;Chạy giả lập&rdquo; để ghi 1 bản demo vào đây.
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {localSimHistory.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl bg-[#FAF5EC] border border-[#DED6C6] px-3 py-2 flex flex-wrap items-center justify-between gap-2 font-mono text-[11.5px] text-[#4E4A40]"
                      >
                        <span>
                          <strong className="text-[#1D1C27]">{r.id}</strong> · {r.workflowId} ({r.version}) · {r.steps} steps
                        </span>
                        <span>
                          {r.at} · <strong className="text-[#1E4E79]">{r.result}</strong>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              </div>
            )}

            {/* TAB 3: WORKFLOW RUNS HISTORY */}
            {bottomTab === 'runs' && (
              <div className="space-y-2.5">
                {/* M1: BE That Ops — tao workflow + start manual run + run history that. */}
                <BeWorkflowOpsPanel />
                {currentWorkflow.runs.length === 0 ? (
                  <div className="rounded-[16px] bg-[#FEFDFA] border border-[#CFC4B0] p-6 text-center space-y-2">
                    <p className="text-[14px] font-extrabold text-[#1D1C27]">
                      Candidate Workflow này chưa có phiên chạy thực tế (Real Run).
                    </p>
                    <p className="text-[12.5px] text-[#4E4A40]">
                      Hãy bấm &ldquo;Chạy giả lập (Simulation)&rdquo; hoặc &ldquo;Phê duyệt Candidate Workflow&rdquo; trên thanh công cụ để kích hoạt.
                    </p>
                  </div>
                ) : (
                  currentWorkflow.runs.map((run) => (
                    <div
                      key={run.id}
                      className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[13px] font-extrabold text-[#1D1C27]">
                            {run.id}
                          </span>
                          <TactileMetaChip
                            label="Version Snapshot"
                            value={run.version}
                            highlight
                          />
                          <TactileMetaChip label="Khởi chạy" value={run.startedAt} />
                          <TactileMetaChip label="Thời lượng" value={run.duration} />
                          <TactileSemanticBadge
                            tone={
                              run.status === 'completed'
                                ? 'success'
                                : run.status === 'unknown'
                                ? 'unknown'
                                : 'warning'
                            }
                          >
                            {run.status === 'completed'
                              ? 'COMPLETED (Verified)'
                              : run.status === 'unknown'
                              ? 'UNKNOWN (Needs Reconcile)'
                              : 'PAUSED AT WRITE GATE'}
                          </TactileSemanticBadge>
                        </div>
                        <p className="text-[13px] text-[#4E4A40]">{run.summary}</p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <TactileButton
                          variant="primary-ink"
                          size="xs"
                          icon={<Eye className="size-3.5" />}
                          onClick={() => {
                            setViewMode('run_detail');
                            navigate(`/workflows/${currentWorkflow.id}/runs/${run.id}`);
                          }}
                        >
                          Xem Snapshot ({run.version})
                        </TactileButton>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* TAB 4: CANDIDATE EXTRACTION (C04 & C05) */}
            {bottomTab === 'candidates' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* C04: Task History Extraction */}
                <div className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#DDD2ED] border border-[#9E85D1] text-[#2E1D52] text-[11px] font-extrabold">
                      C04 · Task History Extraction
                    </span>
                    <TactileSemanticBadge tone="info">
                      Provenance: task-kans-analyze-03
                    </TactileSemanticBadge>
                  </div>
                  <h4 className="text-[15px] font-extrabold text-[#1D1C27]">
                    Trích xuất từ Lịch sử Thực thi Tác vụ (`task-kans-analyze-03`)
                  </h4>
                  <p className="text-[12.5px] text-[#4E4A40] leading-relaxed">
                    Miro phân tích chuỗi 6 bước thực thi thành công của tác vụ phân tích 19 shots KANS 377 & đối soát biên nhận để đề xuất thành quy trình chuẩn có tham số hóa.
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-[11.5px] text-[#7C7465]">
                      Target: wf-candidate-threads (v0.3-candidate)
                    </span>
                    <TactileButton
                      variant="tactile-pill"
                      size="xs"
                      onClick={() => handleSelectWorkflow('wf-candidate-threads')}
                    >
                      Nạp Candidate vào Canvas
                    </TactileButton>
                  </div>
                </div>

                {/* C05: User Demonstration Extraction */}
                <div className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#CCDFED] border border-[#82B1D8] text-[#1B3F60] text-[11px] font-extrabold">
                      C05 · Human Demonstration Capture
                    </span>
                    <TactileSemanticBadge tone="success">
                      Confidence: {demonstrations[0]?.confidence ?? '94%'}
                    </TactileSemanticBadge>
                  </div>
                  <h4 className="text-[15px] font-extrabold text-[#1D1C27]">
                    {demonstrations[0]?.title ??
                      'Thao tác mẫu: Đối soát tag 6 số trên Threads & Xuất file CapCut 1080p'}
                  </h4>
                  <p className="text-[12.5px] text-[#4E4A40] leading-relaxed">
                    {demonstrations[0]?.summary}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-[11.5px] text-[#7C7465]">
                      Source ID: {demonstrations[0]?.id ?? 'demo-kans-export'} ({demonstrations[0]?.stepCount ?? 9} bước)
                    </span>
                    <TactileButton
                      variant="warm-bronze"
                      size="xs"
                      icon={<CheckCircle2 className="size-3.5" />}
                      onClick={() => handlePromoteCandidate('wf-candidate-threads')}
                    >
                      Phê duyệt Candidate Workflow
                    </TactileButton>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ======================================================================
         CREATE / CLONE WORKFLOW MODAL (Single Scroll max-h-[85vh])
         ====================================================================== */}
      <TactileModal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Khởi tạo Workflow Mới / Trích xuất từ C04 & C05."
        quotaBadge="Immutable Version v1.0"
        size="md"
        footer={
          <>
            <span className="text-[12px] text-[#4E4A40]">
              Mọi Workflow mới mặc định chạy ở chế độ <strong>Dry-run Simulation</strong> trước khi cấp quyền Ghi.
            </span>
            <div className="flex items-center gap-2">
              <TactileButton
                variant="ghost"
                size="sm"
                onClick={() => setCreateModalOpen(false)}
              >
                Hủy
              </TactileButton>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                onClick={() => {
                  handleSelectWorkflow(newWfBase);
                  setCreateModalOpen(false);
                  setViewMode('builder');
                  toast.success(`Đã khởi tạo bản nháp từ ${newWfBase}`, {
                    description: newWfTitle,
                  });
                }}
              >
                Mở trên Canvas Builder
              </TactileButton>
            </div>
          </>
        }
      >
        <div className="space-y-4">
          <TactileFormField
            label="Tên Workflow Definition mới"
            required
            hint="Đặt tên rõ mục tiêu nghiệp vụ và nền tảng đích (Threads / TikTok / Facebook)."
          >
            <TactileInput
              value={newWfTitle}
              onChange={(e) => setNewWfTitle(e.target.value)}
              clearable
              onClear={() => setNewWfTitle('')}
            />
          </TactileFormField>

          <div className="space-y-2">
            <label className="block text-[13px] font-bold text-[#1D1C27]">
              Chọn nguồn khởi tạo (Template / C04 History / C05 Demonstration)
            </label>
            <div className="space-y-2">
              {[
                {
                  id: 'wf-kans-daily-radar',
                  title: '1. Nhân bản từ Validated Workflow: wf-kans-daily-radar (7 Nodes)',
                  desc: 'Đầy đủ REA-MẮT Read → Media Intel → AI Synthesis → Write Gate → Adapter Post → Reconcile.',
                },
                {
                  id: 'wf-candidate-threads',
                  title: '2. Trích xuất từ C04 Task History & C05 Demo: wf-candidate-threads (3 Nodes)',
                  desc: 'Chuyên biệt cho đối soát bài đăng Threads UNKNOWN bằng tag 6 số (#377901) không gây đăng trùng.',
                },
              ].map((opt) => (
                <div
                  key={opt.id}
                  onClick={() => setNewWfBase(opt.id)}
                  className={`rounded-[14px] p-3 border-[1.5px] cursor-pointer transition-all ${
                    newWfBase === opt.id
                      ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_2px_0_#6E582C]'
                      : 'bg-[#FEFDFA] border-[#CFC4B0] hover:bg-[#FAF5EC]'
                  }`}
                >
                  <p className="text-[13.5px] font-extrabold text-[#1D1C27]">{opt.title}</p>
                  <p className="text-[12px] text-[#4E4A40] mt-0.5">{opt.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </TactileModal>
    </div>
  );
}
