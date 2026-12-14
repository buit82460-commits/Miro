"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Eye,
  FileCheck2,
  GitBranch,
  History,
  Layers,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMiroScenario, isScenarioDemoEnabled, type ScenarioSkillOrKnowledge } from '@/lib/scenario/kans377-scenario';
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

export type KnowledgeSubTab =
  | 'knowledge'
  | 'evidence'
  | 'experience'
  | 'skills'
  | 'validation';

export interface KnowledgePageProps {
  initialTab?: KnowledgeSubTab;
  initialItemId?: string;
}

const MATURITY_5_TIERS = [
  {
    tier: 1,
    title: '1. Raw History',
    viDesc: 'Nhật ký thực thi thô & попытки (Task Attempts / Journal)',
    count: '18 runs',
    route: '/activity',
  },
  {
    tier: 2,
    title: '2. Evidence',
    viDesc: 'Bằng chứng REA-MẮT & REA-MEDIA có mã băm SHA-256',
    count: '15 records',
    route: '/knowledge/evidence',
  },
  {
    tier: 3,
    title: '3. Experience',
    viDesc: 'Bài học kinh nghiệm (What worked / failed / conditions)',
    count: '6 lessons',
    route: '/knowledge/experience',
  },
  {
    tier: 4,
    title: '4. Candidate Skill',
    viDesc: 'Kỹ năng ứng viên đang kiểm thử trong Sandbox',
    count: '3 candidates',
    route: '/skills/candidates',
  },
  {
    tier: 5,
    title: '5. Validated Capability',
    viDesc: 'Năng lực & Kỹ năng đã kiểm chứng trong phạm vi dự án',
    count: '12 skills',
    route: '/skills',
  },
];

const EXPERIENCE_LESSONS = [
  {
    id: 'exp-kans-01',
    title: 'Xử lý mất kết nối ở giây thứ 4 sau khi bấm Post trên Threads @kemkhongta',
    epoch: 'epoch-20261128-02 · task-threads-post-04',
    whatWorked:
      'Giữ nguyên trạng thái UNKNOWN trong Journal, tự động hoãn slot kế tiếp của cùng tài khoản (@kemkhongta) và gọi read_via_eye tìm mã tag 6 số (#377901) trên trang cá nhân.',
    whatFailed:
      'Cơ chế retry tự động truyền thống (3 lần) gây nguy cơ đăng trùng 2–3 bài giống hệt nhau vì 80% trường hợp server Threads đã nhận request.',
    conditions:
      'Áp dụng khi HTTP/WebSocket bridge timeout sau khi adapter đã phát lệnh click nút Post.',
    reuseConsiderations:
      'Đã đóng gói thành quy tắc cứng trong Eye Gate v3 và workflow đối soát read-only cho mọi nền tảng.',
  },
  {
    id: 'exp-kans-02',
    title: 'Cấu trúc Hook 3 giây đầu cho dòng Dược mỹ phẩm KANS 377 (377 + Niacinamide + Tranexamic Acid)',
    epoch: 'epoch-20261128-01 · res-kans-kol (15 video KOL)',
    whatWorked:
      'Mở đầu bằng cận cảnh giọt serum trên nền da thật kèm phụ đề nêu rõ bộ 3 hoạt chất 377 + Niacinamide + Tranexamic Acid giúp tỷ lệ giữ chân 3 giây đầu cao hơn 41%.',
    whatFailed:
      'Mở đầu bằng cảnh unbox hộp giấy dài quá 5 giây hoặc dùng lời quảng cáo chung chung ("trắng thần tốc") làm giảm độ tin cậy và dễ vi phạm chính sách nền tảng.',
    conditions:
      'Dành cho video review ngắn 45s–60s tỷ lệ 9:16 có bằng chứng OCR bảng thành phần.',
    reuseConsiderations:
      'Trích xuất thành Candidate Skill sk-tier4-kans-hook để tái sử dụng cho các lô sản xuất Studio tiếp theo.',
  },
];

export function KnowledgePage({
  initialTab = 'knowledge',
  initialItemId,
}: KnowledgePageProps) {
  const navigate = useNavigate();
  const demoOn = isScenarioDemoEnabled();
  const {
    knowledgeItems,
    promoteCandidateSkill,
    setEvidenceInspectorOpen,
    mediaAnalyses,
    browserProfiles,
  } = useMiroScenario();

  const [activeTab, setActiveTab] = useState<KnowledgeSubTab>(initialTab);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string>(
    initialItemId && knowledgeItems.some((k) => k.id === initialItemId)
      ? initialItemId
      : knowledgeItems[0]?.id ?? 'kn-tier5-eye-gate'
  );
  const [selectedSkillId, setSelectedSkillId] = useState<string | null>(null);
  const [selectedValidationId, setSelectedValidationId] = useState<string | null>(null);
  const [showDiagnostics, setShowDiagnostics] = useState(false);
  const [rollbackVersions, setRollbackVersions] = useState<Record<string, string>>({});

  const filteredItems = useMemo(() => {
    if (!searchQuery.trim()) return knowledgeItems;
    const q = searchQuery.toLowerCase();
    return knowledgeItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.scope.toLowerCase().includes(q) ||
        item.provenance.toLowerCase().includes(q)
    );
  }, [knowledgeItems, searchQuery]);

  const activeItem: ScenarioSkillOrKnowledge | undefined = useMemo(
    () =>
      knowledgeItems.find((k) => k.id === selectedId) ??
      filteredItems[0] ??
      knowledgeItems[0],
    [knowledgeItems, filteredItems, selectedId]
  );

  const stalenessTone = (s: ScenarioSkillOrKnowledge['staleness'] | undefined): SemanticBadgeTone => {
    if (!s) return 'neutral';
    if (s.includes('Fresh')) return 'success';
    if (s.includes('Review')) return 'warning';
    return 'error';
  };

  const handleRollback = (item: ScenarioSkillOrKnowledge) => {
    setRollbackVersions((prev) => ({
      ...prev,
      [item.id]: item.rollbackVersion,
    }));
    toast.success(
      `Đã rollback "${item.title}" từ ${item.version} về phiên bản an toàn ${item.rollbackVersion}.`
    );
  };

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-[1440px] mx-auto">
      <ProjectContextBar />

      <FourDimStateBar
        screenTitle="Group P & Q — Knowledge, Evidence, Experience & Skill Validation (C11)"
        maturity="Prototype Interactive"
        track="Track B"
      />

      {!demoOn && (
        <p className="rounded-[12px] bg-[#FDF6E3] border border-[#C9A227] px-3 py-2 text-[12px] font-semibold text-[#6E582C]">
          Chưa có nguồn BE: BE chưa có router knowledge/skills nên trang trống trung thực khi demo tắt — không phát minh endpoint. Bật Demo (?demo=1) để xem dữ liệu mẫu cũ.
        </p>
      )}

      <TactilePageHeader
        topic="knowledge"
        moduleColor="lavender"
        title="Tri thức, Bằng chứng & Thư viện Kỹ năng (5-Level Maturity Loop)."
        subtitle="Demo local — G-KNOW-01: BE chưa có Knowledge/Skill API, promote/rollback chỉ setState, chưa persist production."
        pills={[
          {
            id: 'knowledge',
            label: '1. Knowledge Base (/knowledge)',
            icon: <BookOpen className="size-3.5" />,
            active: activeTab === 'knowledge',
            onClick: () => {
              setActiveTab('knowledge');
              navigate('/knowledge');
            },
          },
          {
            id: 'evidence',
            label: '2. Evidence Library (/knowledge/evidence)',
            icon: <Eye className="size-3.5" />,
            active: activeTab === 'evidence',
            onClick: () => {
              setActiveTab('evidence');
              navigate('/knowledge/evidence');
            },
          },
          {
            id: 'experience',
            label: '3. Experience Memory (/knowledge/experience)',
            icon: <History className="size-3.5" />,
            active: activeTab === 'experience',
            onClick: () => {
              setActiveTab('experience');
              navigate('/knowledge/experience');
            },
          },
          {
            id: 'skills',
            label: '4. Skill Library (/skills)',
            icon: <Award className="size-3.5" />,
            active: activeTab === 'skills',
            onClick: () => {
              setActiveTab('skills');
              navigate('/skills');
            },
          },
          {
            id: 'validation',
            label: '5. Validation Workspace (/skills/candidates)',
            icon: <FileCheck2 className="size-3.5" />,
            active: activeTab === 'validation',
            onClick: () => {
              setActiveTab('validation');
              navigate('/skills/candidates');
            },
          },
        ]}
        action={
          <TactileButton
            variant="tactile-pill"
            size="sm"
            icon={<Eye className="size-4" />}
            onClick={() => setEvidenceInspectorOpen(true)}
          >
            Mở Evidence Inspector
          </TactileButton>
        }
      />

      {/* 5-Level Maturity Loop Stepper */}
      <div className="ds-tactile-card p-4 bg-[#FEFDFA] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-[#6E4CB0]" />
            <span className="text-[13px] font-extrabold uppercase tracking-wider text-[#2E1D52]">
              Vòng Tiến Hóa Tri Thức 5 Cấp (5-Level Maturity Loop · Composite Capability C11)
            </span>
          </div>
          <TactileMetaChip
            label="Governance"
            value="13 Thuộc tính Quản trị & 8 Câu hỏi Kiểm chứng Skill"
            highlight
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {MATURITY_5_TIERS.map((t) => {
            const isActiveTier = activeItem?.maturityTier === t.tier;
            return (
              <div
                key={t.tier}
                onClick={() => navigate(t.route)}
                className={`rounded-[14px] p-3 border-[1.5px] cursor-pointer transition-all space-y-1 ${
                  isActiveTier
                    ? 'bg-[#DDD2ED] border-[#8568C0] shadow-[0_2.5px_0_#8568C0]'
                    : 'bg-[#FAF5EC] border-[#CFC4B0] hover:bg-[#EFE6D1]'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[12.5px] font-extrabold text-[#1D1C27]">{t.title}</span>
                  <TactileMetaChip value={t.count} highlight={isActiveTier} />
                </div>
                <p className="text-[11.5px] text-[#4E4A40] leading-snug">{t.viDesc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* SECTION 1: KNOWLEDGE BASE (13 GOVERNANCE ATTRIBUTES) */}
      {activeTab === 'knowledge' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left 5 cols: Filterable Knowledge & Skill Items */}
          <div className="lg:col-span-5 ds-tactile-card p-4 bg-[#FEFDFA] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[17px] font-extrabold text-[#1D1C27]">
                Danh mục Tri thức KANS 377 ({filteredItems.length}).
              </h2>
            </div>

            <TactileInput
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              clearable
              onClear={() => setSearchQuery('')}
              icon={<Search className="size-4" />}
              placeholder="Tìm theo tên tri thức, provenance, phạm vi..."
            />

            <div className="space-y-2.5">
              {filteredItems.map((item) => {
                const isSelected = item.id === activeItem?.id;
                const currentVer = rollbackVersions[item.id] ?? item.version;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setSelectedId(item.id);
                      navigate(`/knowledge/${item.id}`);
                    }}
                    className={`rounded-[16px] p-3.5 border-[1.5px] cursor-pointer transition-all space-y-2 ${
                      isSelected
                        ? 'bg-[#EFE5D0] border-[#6E582C] shadow-[0_2.5px_0_#6E582C]'
                        : 'bg-[#FAF5EC] border-[#CFC4B0] hover:bg-[#EFE6D1]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <TactileMetaChip
                        label={`Tier ${item.maturityTier}`}
                        value={item.kind}
                        highlight={item.maturityTier >= 4}
                      />
                      <TactileSemanticBadge tone={stalenessTone(item.staleness)}>
                        {item.staleness}
                      </TactileSemanticBadge>
                    </div>
                    <h3 className="text-[14.5px] font-extrabold text-[#1D1C27] leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[12px] text-[#4E4A40] line-clamp-2">{item.summary}</p>
                    <div className="flex items-center justify-between text-[11.5px] font-mono text-[#7C7465]">
                      <span>ID: {item.id}</span>
                      <span>
                        Ver: <strong className="text-[#1D1C27]">{currentVer}</strong> (Rollback:{' '}
                        {item.rollbackVersion})
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right 7 cols: Full 13 Governance Attributes Inspector */}
          {/* Batch 00.1 — Data Honesty: trống → empty state, không bịa tri thức. */}
          {!activeItem ? (
            <div className="lg:col-span-7 ds-tactile-card p-8 text-center space-y-2">
              <h2 className="text-[17px] font-extrabold text-[#1D1C27]">Chưa có tri thức</h2>
              <p className="text-[13px] text-[#4E4A40]">Kho tri thức trống — bật Demo Mode (?demo=1) để xem dữ liệu mẫu, hoặc chờ Batch Knowledge ghép BE thật.</p>
            </div>
          ) : null}
          {activeItem ? (
          <div className="lg:col-span-7 ds-tactile-card p-5 bg-[#FEFDFA] space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#DED6C6] pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <TactileMetaChip
                    label={`Maturity Tier ${activeItem.maturityTier}`}
                    value={activeItem.kind}
                    highlight
                  />
                  <TactileSemanticBadge tone={stalenessTone(activeItem?.staleness)}>
                    Staleness: {activeItem.staleness}
                  </TactileSemanticBadge>
                </div>
                <h2 className="mt-2 text-[19px] font-extrabold text-[#1D1C27]">
                  {activeItem.title}.
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <TactileButton
                  variant="tactile-pill"
                  size="xs"
                  icon={<RotateCcw className="size-3.5" />}
                  onClick={() => handleRollback(activeItem)}
                >
                  Rollback về {activeItem.rollbackVersion}
                </TactileButton>
                {activeItem.maturityTier === 4 && (
                  <TactileButton
                    variant="warm-bronze"
                    size="xs"
                    icon={<Sparkles className="size-3.5" />}
                    onClick={() => {
                      promoteCandidateSkill(activeItem.id);
                      toast.success(
                        `Đã phê duyệt & nâng cấp "${activeItem.title}" lên Tier 5 trong phạm vi dự án.`
                      );
                    }}
                  >
                    Promote lên Tier 5
                  </TactileButton>
                )}
              </div>
            </div>

            <p className="text-[13.5px] text-[#1D1C27] font-medium leading-relaxed bg-[#FAF5EC] p-3.5 rounded-[14px] border border-[#DED6C6]">
              {activeItem.summary}
            </p>

            <h3 className="text-[14px] font-extrabold uppercase tracking-wider text-[#6E582C]">
              Bảng 13 Thuộc tính Quản trị Tri thức (13 Governance Attributes)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12.5px]">
              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  1. Định danh & Phân loại (ID & Kind)
                </span>
                <p className="font-mono font-bold text-[#1D1C27]">
                  {activeItem.id} · {activeItem.kind}
                </p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  2. Cấp độ Trưởng thành (Maturity Tier)
                </span>
                <p className="font-bold text-[#1D1C27]">
                  Cấp {activeItem.maturityTier}/5 ({activeItem.kind})
                </p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  3. Nguồn gốc Truy xuất (Source Provenance)
                </span>
                <p className="font-medium text-[#1D1C27]">{activeItem.provenance}</p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  4. Bằng chứng Phản biện (Contradictory Evidence)
                </span>
                <p className="font-medium text-[#7A4B0A]">{activeItem.contradictoryEvidence}</p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  5. Độ tươi / Hạn kiểm tra (Staleness)
                </span>
                <p className="font-bold text-[#185C37]">{activeItem.staleness}</p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  6. Phạm vi Áp dụng (Scope)
                </span>
                <p className="font-medium text-[#1D1C27]">{activeItem.scope}</p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  7. Điều kiện Áp dụng (Applicability)
                </span>
                <p className="font-medium text-[#1D1C27]">{activeItem.applicability}</p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  8. Điều kiện Thất bại / Khóa (Failure Conditions)
                </span>
                <p className="font-medium text-[#8A1C1C]">{activeItem.failureConditions}</p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  9. Kết quả Kiểm chứng (Validation Cases)
                </span>
                <p className="font-mono font-bold text-[#185C37]">
                  {activeItem.validationCasesPassed}
                </p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  10. Phiên bản Hiện tại (Version)
                </span>
                <p className="font-mono font-bold text-[#1D1C27]">
                  {rollbackVersions[activeItem.id] ?? activeItem.version}
                </p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  11. Phiên bản Khôi phục (Rollback Version)
                </span>
                <p className="font-mono font-bold text-[#6E582C]">{activeItem.rollbackVersion}</p>
              </div>

              <div className="rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] p-3 space-y-1">
                <span className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                  12. Điều kiện Vô hiệu hóa (Invalidation Trigger)
                </span>
                <p className="font-medium text-[#4E4A40]">
                  Tự động hạ xuống Review Needed khi DOM selector hoặc quyền tài khoản thay đổi.
                </p>
              </div>
            </div>
          </div>
          ) : null}
        </div>
      )}

      {/* SECTION 2: EVIDENCE LIBRARY (/knowledge/evidence) */}
      {activeTab === 'evidence' && (
        <div className="space-y-4">
          <div className="ds-tactile-card p-5 bg-[#FEFDFA] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[18px] font-extrabold text-[#1D1C27]">
                  Kho Bằng chứng REA-MẮT & REA-MEDIA (Evidence Library).
                </h2>
                <p className="text-[12.5px] text-[#4E4A40]">
                  Mọi bằng chứng đều có nguồn gốc truy xuất rõ ràng (Tab ID / SHA-256 / Adapter). Kết quả{' '}
                  <code>media-analysis</code> chỉ dùng để hiểu nội dung, không thay thế{' '}
                  <code>verify_actor</code> của REA-MẮT khi đăng bài.
                </p>
              </div>
              <TactileButton
                variant="warm-bronze"
                size="sm"
                icon={<Eye className="size-4" />}
                onClick={() => setEvidenceInspectorOpen(true)}
              >
                Mở Thanh tra Bằng chứng (Evidence Inspector)
              </TactileButton>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mediaAnalyses.map((ana) => (
                <div
                  key={ana.id}
                  className="rounded-[16px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <TactileMetaChip label="Adapter" value={ana.adapterUsed} highlight />
                    <TactileSemanticBadge
                      tone={ana.status === 'verified' ? 'success' : 'warning'}
                    >
                      {ana.verificationLevel}
                    </TactileSemanticBadge>
                  </div>
                  <h3 className="text-[15.5px] font-extrabold text-[#1D1C27]">{ana.title}</h3>
                  <p className="text-[12.5px] text-[#4E4A40]">
                    Thời lượng: {ana.durationSec}s · Số cảnh: {ana.shotCount} shots · Tỷ lệ giọng nữ:{' '}
                    {ana.femaleVoiceRatio}
                  </p>
                  <div className="space-y-1 text-[12px] text-[#1D1C27] bg-[#FEFDFA] p-3 rounded-xl border border-[#DED6C6]">
                    <span className="font-extrabold text-[#185C37] block">
                      Observed Facts (Sự thật quan sát được):
                    </span>
                    {ana.observedFacts.map((fact, idx) => (
                      <p key={idx}>• {fact}</p>
                    ))}
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <TactileButton
                      variant="tactile-pill"
                      size="xs"
                      icon={<Eye className="size-3.5" />}
                      onClick={() => setEvidenceInspectorOpen(true, ana.id)}
                    >
                      Xem trong Evidence Inspector
                    </TactileButton>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION 3: EXPERIENCE MEMORY (/knowledge/experience — C07) */}
      {activeTab === 'experience' && (
        <div className="ds-tactile-card p-5 bg-[#FEFDFA] space-y-4">
          <div>
            <h2 className="text-[18px] font-extrabold text-[#1D1C27]">
              Bộ nhớ Kinh nghiệm Thực chiến (Experience Memory — Tier 3).
            </h2>
            <p className="text-[12.5px] text-[#4E4A40]">
              Phân tích cấu trúc 4 chiều từ thực tế chiến dịch KANS 377: <em>What worked</em> ·{' '}
              <em>What failed</em> · <em>Conditions</em> · <em>Reuse considerations</em>.
            </p>
          </div>

          <div className="space-y-4">
            {EXPERIENCE_LESSONS.map((les) => (
              <div
                key={les.id}
                className="rounded-[18px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-[16px] font-extrabold text-[#1D1C27]">{les.title}</h3>
                  <TactileMetaChip label="Provenance" value={les.epoch} highlight />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12.5px]">
                  <div className="rounded-xl bg-[#E3F3E8]/70 border border-[#8EC9A3] p-3 space-y-1">
                    <span className="font-extrabold uppercase text-[11px] text-[#185C37]">
                      1. What Worked (Điều phát huy hiệu quả)
                    </span>
                    <p className="text-[#1D1C27]">{les.whatWorked}</p>
                  </div>

                  <div className="rounded-xl bg-[#FCE6E6]/70 border border-[#E09494] p-3 space-y-1">
                    <span className="font-extrabold uppercase text-[11px] text-[#8A1C1C]">
                      2. What Failed (Điều thất bại cần tránh)
                    </span>
                    <p className="text-[#1D1C27]">{les.whatFailed}</p>
                  </div>

                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3 space-y-1">
                    <span className="font-extrabold uppercase text-[11px] text-[#6E582C]">
                      3. Conditions (Điều kiện ngữ cảnh)
                    </span>
                    <p className="text-[#1D1C27]">{les.conditions}</p>
                  </div>

                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3 space-y-1">
                    <span className="font-extrabold uppercase text-[11px] text-[#1E4E79]">
                      4. Reuse Considerations (Lưu ý khi tái sử dụng)
                    </span>
                    <p className="text-[#1D1C27]">{les.reuseConsiderations}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 4: SKILL LIBRARY (8 VERIFICATION QUESTIONS) */}
      {activeTab === 'skills' && (
        <div className="ds-tactile-card p-5 bg-[#FEFDFA] space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[18px] font-extrabold text-[#1D1C27]">
                Thư viện Kỹ năng & Khung 8 Câu hỏi Kiểm chứng (Skill Library).
              </h2>
              <p className="text-[12.5px] text-[#4E4A40]">
                Mỗi kỹ năng phải trả lời minh bạch 8 câu hỏi kiểm chứng trước và sau khi được thăng cấp lên Tier 5.
              </p>
            </div>
            <TactileButton
              variant="warm-bronze"
              size="sm"
              onClick={() => {
                setActiveTab('validation');
                navigate('/skills/candidates');
              }}
            >
              Mở Phòng Kiểm định Candidate Skills →
            </TactileButton>
          </div>

          <div className="space-y-4">
            {knowledgeItems
              .filter((k) => k.maturityTier >= 4)
              .map((sk) => {
                const currentVer = rollbackVersions[sk.id] ?? sk.version;
                return (
                  <div
                    key={sk.id}
                    className="rounded-[18px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <TactileMetaChip
                            label={`Tier ${sk.maturityTier}`}
                            value={sk.kind}
                            highlight
                          />
                          <TactileSemanticBadge
                            tone={sk.maturityTier === 5 ? 'success' : 'approval'}
                          >
                            {sk.validationCasesPassed}
                          </TactileSemanticBadge>
                        </div>
                        <h3 className="mt-1.5 text-[16.5px] font-extrabold text-[#1D1C27]">
                          {sk.title}
                        </h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <TactileButton
                          variant="tactile-pill"
                          size="xs"
                          icon={<RotateCcw className="size-3.5" />}
                          onClick={() => handleRollback(sk)}
                        >
                          Rollback ({sk.rollbackVersion})
                        </TactileButton>
                        <TactileButton
                          variant="primary-ink"
                          size="xs"
                          onClick={() => {
                            setSelectedId(sk.id);
                            setActiveTab('validation');
                            navigate(`/skills/${sk.id}/validation`);
                          }}
                        >
                          Workspace Kiểm định
                        </TactileButton>
                      </div>
                    </div>

                    {/* 8 Skill Verification Questions Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[12px]">
                      <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                        <span className="font-extrabold text-[#6E582C] block">
                          Q1. Điều kiện sử dụng?
                        </span>
                        <p className="text-[#1D1C27] mt-0.5">{sk.applicability}</p>
                      </div>
                      <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                        <span className="font-extrabold text-[#6E582C] block">
                          Q2. Khả năng áp dụng việc mới?
                        </span>
                        <p className="text-[#1D1C27] mt-0.5">{sk.scope}</p>
                      </div>
                      <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                        <span className="font-extrabold text-[#8A1C1C] block">
                          Q3. Trường hợp thất bại?
                        </span>
                        <p className="text-[#1D1C27] mt-0.5">{sk.failureConditions}</p>
                      </div>
                      <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                        <span className="font-extrabold text-[#6E582C] block">
                          Q4. Bằng chứng hỗ trợ?
                        </span>
                        <p className="text-[#1D1C27] mt-0.5">{sk.provenance}</p>
                      </div>
                      <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                        <span className="font-extrabold text-[#185C37] block">
                          Q5. Validation trên dữ liệu mới?
                        </span>
                        <p className="text-[#1D1C27] mt-0.5">{sk.validationCasesPassed}</p>
                      </div>
                      <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                        <span className="font-extrabold text-[#6E582C] block">
                          Q6. Phiên bản hiện tại?
                        </span>
                        <p className="font-mono font-bold text-[#1D1C27] mt-0.5">{currentVer}</p>
                      </div>
                      <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                        <span className="font-extrabold text-[#7A4B0A] block">
                          Q7. Điều kiện Invalidation?
                        </span>
                        <p className="text-[#1D1C27] mt-0.5">
                          Tự khóa khi dependency (Sherpa STT / Gateway Port) hoặc quyền thay đổi.
                        </p>
                      </div>
                      <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-2.5">
                        <span className="font-extrabold text-[#6E582C] block">
                          Q8. Khôi phục (Rollback)?
                        </span>
                        <p className="font-mono text-[#1D1C27] mt-0.5">
                          Sẵn sàng về {sk.rollbackVersion} (1-click)
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* SECTION 5: CANDIDATE SKILLS & VALIDATION WORKSPACE (/skills/candidates, /skills/[skillId]/validation) */}
      {activeTab === 'validation' && (
        <div className="ds-tactile-card p-5 bg-[#FEFDFA] space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <TactileMetaChip label="Sandbox Gate" value="Tier 4 → Tier 5 Promotion" highlight />
                <TactileSemanticBadge tone="info">
                  Không tự nâng quyền hệ thống · Không tự sửa source code
                </TactileSemanticBadge>
              </div>
              <h2 className="mt-1.5 text-[19px] font-extrabold text-[#1D1C27]">
                Phòng Kiểm định Candidate Skills & Validation Workspace.
              </h2>
              <p className="text-[12.5px] text-[#4E4A40]">
                Kiểm thử trên dữ liệu chưa từng thấy (Unseen Data) + các ca kiểm thử âm tính (Negative Test Cases) trước khi phê duyệt nâng cấp trong phạm vi dự án.
              </p>
            </div>
          </div>

          {knowledgeItems
            .filter((k) => k.id === 'sk-tier4-kans-hook' || k.maturityTier >= 4)
            .map((item) => (
              <div
                key={item.id}
                className="rounded-[18px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-4 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="font-mono text-[11.5px] font-bold text-[#6E582C]">
                      {item.id} · Version {item.version}
                    </span>
                    <h3 className="text-[16.5px] font-extrabold text-[#1D1C27]">{item.title}</h3>
                  </div>
                  <TactileSemanticBadge
                    tone={item.maturityTier === 5 ? 'success' : 'approval'}
                  >
                    {item.maturityTier === 5
                      ? 'Tier 5: Validated Capability'
                      : 'Tier 4: Candidate Skill (Chờ duyệt)'}
                  </TactileSemanticBadge>
                </div>

                {/* Unseen Data & Negative Test Cases Matrix */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[12.5px]">
                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3.5 space-y-2">
                    <span className="font-extrabold text-[#185C37] block">
                      A. Kiểm thử trên Dữ liệu Chưa từng thấy (Unseen Data Cases)
                    </span>
                    <ul className="space-y-1 text-[#1D1C27]">
                      <li>
                        ✓ <strong>Case U01:</strong> Video KOL Douyin mới (52s) — Tách đúng 4 cụm Hook khoa học + 16 shots.
                      </li>
                      <li>
                        ✓ <strong>Case U02:</strong> Video so sánh Serum 377 vs Vitamin C — Giữ đúng ranh giới Observation vs Hypothesis.
                      </li>
                    </ul>
                  </div>

                  <div className="rounded-xl bg-[#FEFDFA] border border-[#DED6C6] p-3.5 space-y-2">
                    <span className="font-extrabold text-[#8A1C1C] block">
                      B. Kiểm thử Âm tính & Chặn Rủi ro (Negative Test Cases)
                    </span>
                    <ul className="space-y-1 text-[#1D1C27]">
                      <li>
                        ✓ <strong>Case N01 (Audio-only Level 1):</strong> Tự động gắn nhãn{' '}
                        <code>PARTIAL</code>, từ chối bịa mô tả hình ảnh khi thiếu khung hình B-roll.
                      </li>
                      <li>
                        ✓ <strong>Case N02 (Tuyên bố y khoa quá đà):</strong> Chặn cụm từ "trị nám vĩnh viễn 100%" theo ràng buộc dự án KANS 377.
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#DED6C6] flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[12px] text-[#4E4A40]">
                    <strong>Cam kết An toàn:</strong> Thao tác nâng cấp chỉ kích hoạt kỹ năng trong phạm vi{' '}
                    <code>{item.scope}</code>, tuyệt đối không tự mở rộng quyền hệ thống hay tự ý sửa mã nguồn runtime.
                  </p>
                  <div className="flex items-center gap-2">
                    <TactileButton
                      variant="tactile-pill"
                      size="sm"
                      icon={<RotateCcw className="size-3.5" />}
                      onClick={() => handleRollback(item)}
                    >
                      Rollback ({item.rollbackVersion})
                    </TactileButton>
                    <TactileButton
                      variant="warm-bronze"
                      size="sm"
                      icon={<ShieldCheck className="size-4" />}
                      disabled={item.maturityTier === 5}
                      onClick={() => {
                        promoteCandidateSkill(item.id);
                        toast.success(
                          `Đã phê duyệt & nâng cấp "${item.title}" lên Validated Capability (Tier 5) trong phạm vi dự án!`
                        );
                      }}
                    >
                      {item.maturityTier === 5
                        ? 'Đã phê duyệt lên Tier 5 ✓'
                        : 'Phê duyệt & Nâng cấp trong phạm vi (Promote within Scope)'}
                    </TactileButton>
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}
    </div>
  );
}
