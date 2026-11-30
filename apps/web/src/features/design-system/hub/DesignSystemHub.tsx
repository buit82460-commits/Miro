"use client";

import React, { useState } from 'react';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  CircleCheck,
  CircleX,
  Clock,
  Columns3,
  Copy,
  Download,
  Eye,
  FileCode2,
  FileText,
  Filter,
  FlaskConical,
  FolderKanban,
  GitBranch,
  Hand,
  History,
  Info,
  Layers,
  LayoutDashboard,
  Link2,
  Loader2,
  Lock,
  Monitor,
  Palette,
  Paperclip,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCcw,
  RotateCcw,
  Save,
  Search,
  Send,
  Settings,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Square,
  Terminal,
  Trash2,
  Undo2,
  Unlock,
  Upload,
  UploadCloud,
  Wand2,
  X,
  XCircle,
} from 'lucide-react';
import '../styles/tactile-ds.css';
import {
  FONT_CANDIDATES,
  MODULE_COLOR_RAMPS,
  NEUTRAL_FOUNDATION_TOKENS,
  SEMANTIC_TOKENS,
  type ModuleColorId,
} from '../tokens/design-tokens';
import { LabTokenProvider, useLabTokens } from '../tokens/LabTokenContext';
import {
  MIRO_ILLUSTRATION_SPECS,
  MiroModuleIllustration,
  MiroSidebarModuleBadge,
  type MiroIllustrationTopic,
} from '../assets/MiroIllustrations';
import {
  TactileButton,
  TactileDropzone,
  TactileFormField,
  TactileInput,
  TactileMetaChip,
  TactileModal,
  TactileModuleCard,
  TactilePageHeader,
  TactileSemanticBadge,
  TactileToastCard,
} from '../components/TactileCommonComponents';
import {
  MiroApprovalGateCard,
  MiroEvidenceCard,
  MiroLiveTakeoverFrame,
  MiroPlanCardDemo,
} from '../components/MiroDomainComponents';
import { VisualFoundationLabView, type LabTabId } from '../labs/VisualFoundationLabView';
import { ReferenceScreensView, type ReferenceScreenId } from '../screens/ReferenceScreensView';

export type HubAreaId =
  | 'area-01' // 01 — Product Architecture
  | 'area-02' // 02 — Visual Identity
  | 'area-03' // 03 — Design Foundation
  | 'area-04' // 04 — Common Components
  | 'area-05' // 05 — Miro Components
  | 'area-06' // 06 — UI & Interaction Patterns
  | 'area-07' // 07 — Reference Screens
  | 'area-08' // 08 — Governance & Quality
  | 'visual-lab'; // Visual Foundation Lab (Deliverable #1)

interface HubNavSpec {
  id: HubAreaId;
  code: string;
  label: string;
  enLabel: string;
  topic: MiroIllustrationTopic;
  color: ModuleColorId;
  status: 'PROPOSED' | 'IMPLEMENTED';
}

const HUB_AREAS: HubNavSpec[] = [
  {
    id: 'visual-lab',
    code: 'LAB',
    label: 'Phòng thí nghiệm Thị giác',
    enLabel: 'Visual Foundation Lab (5 Labs)',
    topic: 'ai-workspace',
    color: 'lavender',
    status: 'IMPLEMENTED',
  },
  {
    id: 'area-01',
    code: '01',
    label: 'Kiến trúc Sản phẩm',
    enLabel: 'Product Architecture',
    topic: 'runtime',
    color: 'mint',
    status: 'PROPOSED',
  },
  {
    id: 'area-02',
    code: '02',
    label: 'Bản sắc Thị giác',
    enLabel: 'Visual Identity (AIO DNA)',
    topic: 'research',
    color: 'sand',
    status: 'PROPOSED',
  },
  {
    id: 'area-03',
    code: '03',
    label: 'Nền tảng Thiết kế',
    enLabel: 'Design Foundation & Tokens',
    topic: 'workflow',
    color: 'apricot',
    status: 'IMPLEMENTED',
  },
  {
    id: 'area-04',
    code: '04',
    label: 'Thành phần Dùng chung',
    enLabel: 'Common Components & Icons',
    topic: 'browser',
    color: 'blue',
    status: 'IMPLEMENTED',
  },
  {
    id: 'area-05',
    code: '05',
    label: 'Thành phần Nghiệp vụ Miro',
    enLabel: 'Miro Domain Components',
    topic: 'media-studio',
    color: 'pink',
    status: 'IMPLEMENTED',
  },
  {
    id: 'area-06',
    code: '06',
    label: 'Quy chuẩn Tương tác & UI',
    enLabel: 'UI & Interaction Patterns',
    topic: 'automation',
    color: 'apricot',
    status: 'IMPLEMENTED',
  },
  {
    id: 'area-07',
    code: '07',
    label: 'Màn hình Mẫu (A / B / C / D)',
    enLabel: 'Reference Screens',
    topic: 'desktop',
    color: 'blue',
    status: 'IMPLEMENTED',
  },
  {
    id: 'area-08',
    code: '08',
    label: 'Quản trị & Nghiệm thu',
    enLabel: 'Governance & Quality Checklist',
    topic: 'system-management',
    color: 'mint',
    status: 'IMPLEMENTED',
  },
];

const ACTION_ICON_MAPPING = [
  { action: 'Create / Thêm mới', iconName: 'Plus', category: 'Actions', Comp: Plus, usage: 'Tạo tác vụ, thêm bản ghi, tạo bộ sưu tập mới' },
  { action: 'Edit / Chỉnh sửa', iconName: 'Pencil', category: 'Actions', Comp: Pencil, usage: 'Sửa cấu hình, chỉnh sửa phụ đề hoặc tham số' },
  { action: 'Delete / Xóa', iconName: 'Trash2', category: 'Actions', Comp: Trash2, usage: 'Xóa bản ghi hoặc tệp đính kèm (màu --sem-error-fg)' },
  { action: 'Archive / Lưu trữ', iconName: 'Archive', category: 'Actions', Comp: Archive, usage: 'Đưa tác vụ hoặc bằng chứng vào kho lưu trữ' },
  { action: 'Restore / Khôi phục', iconName: 'ArchiveRestore', category: 'Actions', Comp: ArchiveRestore, usage: 'Khôi phục mục đã lưu trữ (tách biệt với RotateCcw)' },
  { action: 'Search / Tìm kiếm', iconName: 'Search', category: 'Navigation', Comp: Search, usage: 'Tìm kiếm nhanh trên thanh tiêu đề hoặc combobox' },
  { action: 'Advanced Filter / Bộ lọc', iconName: 'SlidersHorizontal', category: 'Data', Comp: SlidersHorizontal, usage: 'Mở panel Tìm kiếm nâng cao tại chỗ (chuẩn DHTN V3)' },
  { action: 'Reset Filter / Đặt lại', iconName: 'RotateCcw', category: 'Actions', Comp: RotateCcw, usage: 'Đặt lại bộ lọc hoặc cấu hình Lab về mặc định' },
  { action: 'Download / Xuất tệp', iconName: 'Download', category: 'Files', Comp: Download, usage: 'Tải xuống báo cáo VIDEO.md, JSON hoặc video đã dựng' },
  { action: 'Upload / Tải lên', iconName: 'UploadCloud', category: 'Files', Comp: UploadCloud, usage: 'Vùng kéo-thả tệp đính kèm hoặc nút tải tư liệu' },
  { action: 'Run / Thực thi', iconName: 'Play', category: 'Workflow', Comp: Play, usage: 'Bắt đầu chạy tác vụ hoặc phát thử đoạn media' },
  { action: 'Pause / Tạm dừng', iconName: 'Pause', category: 'Workflow', Comp: Pause, usage: 'Tạm dừng tiến trình tại biên step an toàn' },
  { action: 'Retry / Thử lại', iconName: 'RefreshCcw', category: 'Workflow', Comp: RefreshCcw, usage: 'Chạy lại bước read-only bị lỗi mạng tạm thời (TRANSIENT)' },
  { action: 'Approve / Phê duyệt', iconName: 'CheckCircle2', category: 'Security', Comp: CheckCircle2, usage: 'Phê duyệt cổng Write Gate (khớp fingerprint + revision)' },
  { action: 'Reject / Từ chối', iconName: 'XCircle', category: 'Security', Comp: XCircle, usage: 'Từ chối yêu cầu duyệt hoặc hủy tác vụ' },
  { action: 'Cancel / Đóng', iconName: 'X', category: 'Actions', Comp: X, usage: 'Đóng modal, xóa chip lọc hoặc gỡ tệp' },
  { action: 'Verify / Đối soát', iconName: 'CircleCheck', category: 'Security', Comp: CircleCheck, usage: 'Xác thực chữ ký / biên nhận REA-MẮT hợp lệ' },
  { action: 'Connect / Gắn kết', iconName: 'Link2', category: 'Browser', Comp: Link2, usage: 'Gắn kết Profile trình duyệt hoặc Bridge Instance' },
  { action: 'Take Over / Tiếp quản tay', iconName: 'Hand', category: 'Desktop', Comp: Hand, usage: 'Người dùng chủ động giữ quyền điều khiển trình duyệt/cửa sổ' },
  { action: 'History / Nhật ký', iconName: 'History', category: 'System', Comp: History, usage: 'Xem lịch sử sự kiện và đối soát journal' },
  { action: 'Column Config / Cột', iconName: 'Columns3', category: 'Data', Comp: Columns3, usage: 'Bật/tắt và sắp xếp thứ tự cột bảng dữ liệu' },
  { action: 'AI Assist / Gợi ý AI', iconName: 'Sparkles', category: 'AI', Comp: Sparkles, usage: 'Tác vụ có sự tham gia của LLM hoặc tổng hợp thông minh' },
];

export function DesignSystemHub({
  initialArea = 'visual-lab',
  initialLabTab = 'lab-01',
}: {
  initialArea?: HubAreaId;
  initialLabTab?: LabTabId;
}) {
  return (
    <LabTokenProvider>
      <DesignSystemHubInner initialArea={initialArea} initialLabTab={initialLabTab} />
    </LabTokenProvider>
  );
}

function DesignSystemHubInner({
  initialArea,
  initialLabTab,
}: {
  initialArea: HubAreaId;
  initialLabTab: LabTabId;
}) {
  const { config, updateConfig, resetConfig, cssVariables } = useLabTokens();
  const [activeArea, setActiveArea] = useState<HubAreaId>(initialArea);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [iconSearch, setIconSearch] = useState('');
  const [iconCategory, setIconCategory] = useState('All');
  const [selectedRefScreen, setSelectedRefScreen] = useState<ReferenceScreenId>('screen-a');

  const currentAreaSpec = HUB_AREAS.find((a) => a.id === activeArea) ?? HUB_AREAS[0];

  const filteredAreas = HUB_AREAS.filter(
    (a) =>
      a.label.toLowerCase().includes(sidebarSearch.toLowerCase()) ||
      a.enLabel.toLowerCase().includes(sidebarSearch.toLowerCase()) ||
      a.code.toLowerCase().includes(sidebarSearch.toLowerCase())
  );

  const filteredIcons = ACTION_ICON_MAPPING.filter((item) => {
    const matchCat = iconCategory === 'All' || item.category === iconCategory;
    const matchText =
      item.action.toLowerCase().includes(iconSearch.toLowerCase()) ||
      item.iconName.toLowerCase().includes(iconSearch.toLowerCase()) ||
      item.usage.toLowerCase().includes(iconSearch.toLowerCase());
    return matchCat && matchText;
  });

  return (
    <div
      className="miro-ds-root min-h-screen flex flex-col lg:flex-row ds-texture-grain"
      data-art-variant={config.artVariant}
      style={cssVariables}
    >
      {/* Google Fonts Preload for all 6 Candidate Fonts so Lab 02 renders 100% genuine glyphs */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Lexend:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&family=Nunito+Sans:wght@400;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
      />

      {/* ====================================================================
         LEFT SIDEBAR — AIO ENGLISH PAPER PANEL SHELL
         ==================================================================== */}
      <aside className="w-full lg:w-[272px] shrink-0 p-3.5 lg:h-screen lg:sticky lg:top-0 flex flex-col">
        <div className="flex-1 rounded-[24px] bg-[#F2EDE1] border-[1.5px] border-[#CFC4B0] shadow-[0_3px_0_#C4B497,0_8px_20px_rgba(45,36,20,0.06)] p-3.5 flex flex-col justify-between overflow-y-auto">
          <div className="space-y-3.5">
            {/* Brand Wordmark (Inspired by AIO | ENGLISH split header) */}
            <div className="px-2 pt-1 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex items-center font-extrabold text-[22px] tracking-tight leading-none">
                  <span className="text-[#3C7FB8]">M</span>
                  <span className="text-[#C86728]">I</span>
                  <span className="text-[#6E4CB0]">R</span>
                  <span className="text-[#2E7D4F]">O</span>
                </div>
                <span className="h-4 w-[1.5px] bg-[#CFC4B0]" />
                <span className="text-[11px] font-extrabold tracking-widest uppercase text-[#6E582C]">
                  DESIGN HUB
                </span>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#EFE5D0] text-[#6E582C] border border-[#C2AA78]">
                v1.0
              </span>
            </div>

            {/* Quick Search in Sidebar */}
            <div className="px-1">
              <TactileInput
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                clearable
                onClear={() => setSidebarSearch('')}
                icon={<Search className="size-3.5" />}
                placeholder="Tìm khu vực, token…"
                className="h-8 text-[12.5px]"
              />
            </div>

            {/* Navigation Items with AIO English Tactile Active Pill */}
            <nav className="space-y-1.5" aria-label="Design System Navigation">
              {filteredAreas.map((item) => {
                const active = activeArea === item.id;
                const ramp = MODULE_COLOR_RAMPS[item.color];

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveArea(item.id)}
                    style={
                      active
                        ? {
                            backgroundColor: ramp.roles.selected,
                            borderColor: ramp.roles.border,
                            boxShadow: `0 2.5px 0 ${ramp.roles.lip}`,
                          }
                        : undefined
                    }
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[14px] text-left transition-all cursor-pointer ${
                      active
                        ? 'border-[1.5px] font-extrabold text-[#1D1C27]'
                        : 'border border-transparent hover:bg-[#EAE1CE]/70 text-[#4E4A40] font-bold'
                    }`}
                  >
                    <MiroSidebarModuleBadge topic={item.topic} color={item.color} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[13px] truncate text-[#1D1C27]">{item.label}</span>
                        <span className="text-[10px] font-mono font-bold px-1.5 py-0.2 rounded bg-[#FEFDFA]/70 text-[#6E582C]">
                          {item.code}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-[#7C7465] truncate">{item.enLabel}</p>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Bottom User / Workspace Status Card (Matches AIO English "Hào Đào · Trình độ IELTS" footer card) */}
          <div className="mt-4 pt-3 border-t border-[#DED6C6]">
            <div className="p-2.5 rounded-[16px] bg-[#EAE1CE] border border-[#CFC4B0] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#FEFDFA] border-[1.5px] border-[#8B713E] flex items-center justify-center font-extrabold text-[13px] text-[#6E582C] shrink-0">
                  DS
                </div>
                <div className="min-w-0">
                  <p className="text-[12.5px] font-extrabold text-[#1D1C27] truncate">
                    Phase 01 · Isolated
                  </p>
                  <p className="text-[10.5px] font-semibold text-[#6E582C] truncate">
                    Variant: {config.artVariant.toUpperCase()} · Proposed
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetConfig}
                title="Đặt lại cấu hình Lab"
                className="p-1.5 rounded-lg hover:bg-[#D8CBB3] text-[#4E4A40] cursor-pointer"
              >
                <SlidersHorizontal className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* ====================================================================
         MAIN VIEWPORT
         ==================================================================== */}
      <main className="flex-1 min-w-0 p-4 lg:p-6 space-y-6 max-w-[1480px]">
        {/* Top Context Breadcrumb & Quick Switcher Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-[18px] bg-[#FAF5EC] border border-[#CFC4B0]">
          <div className="flex items-center gap-2 text-[12.5px]">
            <span className="font-extrabold text-[#6E582C]">Miro Design System</span>
            <ChevronRight className="size-3.5 text-[#9E9585]" />
            <span className="font-extrabold text-[#1D1C27]">
              {currentAreaSpec.code} — {currentAreaSpec.label}
            </span>
            <span
              className={`ml-1 px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                currentAreaSpec.status === 'IMPLEMENTED'
                  ? 'bg-[#E3F3E8] text-[#185C37] border border-[#8EC9A3]'
                  : 'bg-[#F7ECD5] text-[#6B4D12] border border-[#D4B26A]'
              }`}
            >
              {currentAreaSpec.status} · CHỜ USER DUYỆT
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11.5px] font-bold text-[#7C7465]">Biến thể nhanh:</span>
            {(['tactile', 'editorial', 'refined'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => updateConfig({ artVariant: v })}
                className={`px-2.5 py-1 rounded-full text-[11.5px] font-extrabold border transition-all cursor-pointer ${
                  config.artVariant === v
                    ? 'bg-[#1D1C27] text-white border-[#1D1C27]'
                    : 'bg-[#FEFDFA] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#EFE5D0]'
                }`}
              >
                {v === 'tactile' ? 'A: Tactile' : v === 'editorial' ? 'B: Editorial' : 'C: Refined'}
              </button>
            ))}
          </div>
        </div>

        {/* ==================================================================
           DELIVERABLE #1: VISUAL FOUNDATION LAB (5 LABS)
           ================================================================== */}
        {activeArea === 'visual-lab' && (
          <div className="space-y-6">
            <TactilePageHeader
              topic="ai-workspace"
              moduleColor={config.activeModuleAccent}
              title="Phòng thí nghiệm Nền tảng Thị giác (Visual Foundation Lab)."
              subtitle="Trực tiếp quan sát 6 ảnh gốc AIO English, thử nghiệm 6 Font tiếng Việt thật, tinh chỉnh Token thời gian thực và so sánh 3 biến thể A / B / C"
              action={
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  onClick={() => setActiveArea('area-07')}
                >
                  Mở 4 Màn hình mẫu (A/B/C/D) →
                </TactileButton>
              }
            />
            <VisualFoundationLabView
              initialLabTab={initialLabTab}
              onOpenReferenceScreen={(screenId) => {
                setSelectedRefScreen(screenId as ReferenceScreenId);
                setActiveArea('area-07');
              }}
            />
          </div>
        )}

        {/* ==================================================================
           AREA 01 — PRODUCT ARCHITECTURE
           ================================================================== */}
        {activeArea === 'area-01' && (
          <div className="space-y-6">
            <TactilePageHeader
              topic="runtime"
              moduleColor="mint"
              title="01 — Kiến trúc Sản phẩm & Phạm vi Năng lực (Product Architecture)."
              subtitle="Định hướng AI Operating Workspace độc lập, local-first · Các cấu trúc chưa qua Product Blueprint chính thức được gắn nhãn Proposed"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 ds-tactile-card p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                    Tầm nhìn Sản phẩm & 4 Chế độ Phối hợp
                  </h3>
                  <TactileSemanticBadge tone="approval">PROPOSED ARCHITECTURE</TactileSemanticBadge>
                </div>
                <p className="text-[13.5px] text-[#4E4A40] leading-relaxed">
                  Miro không chỉ là một khung chat LLM hay bảng quản trị SaaS. Miro là một <strong>Bàn làm việc Hệ điều hành AI (AI Operating Workspace)</strong> nơi người dùng có thể thao tác thủ công, giao việc bằng ngôn ngữ tự nhiên, chạy workflow có tham số và tích lũy năng lực đã kiểm chứng.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      mode: '1. Giao việc Tự nhiên (Natural Delegation)',
                      desc: 'Người dùng nêu mục tiêu → Miro lập kế hoạch, kiểm tra quyền/readiness và thực thi qua Gateway.',
                    },
                    {
                      mode: '2. Thao tác Trực tiếp & Tiếp quản (Human Takeover)',
                      desc: 'Người dùng quan sát Live Workspace, chủ động giữ lease điều khiển trình duyệt/cửa sổ rồi trả quyền có xác nhận (Ack).',
                    },
                    {
                      mode: '3. Quy trình Có tham số (Parameterized Workflows)',
                      desc: 'Trích xuất từ lịch sử thành công, kiểm chứng trên dữ liệu mới để tái sử dụng ổn định, tiết kiệm lượt gọi LLM.',
                    },
                    {
                      mode: '4. Tự động hóa Có phục hồi (Recoverable Schedules)',
                      desc: 'Chạy theo lịch hoặc sự kiện với cổng chống trùng lặp, giữ nguyên UNKNOWN khi mất kết nối để đối soát.',
                    },
                  ].map((m) => (
                    <div key={m.mode} className="p-3.5 rounded-2xl bg-[#FAF5EC] border border-[#CFC4B0] space-y-1">
                      <p className="text-[13.5px] font-extrabold text-[#1D1C27]">{m.mode}</p>
                      <p className="text-[12px] text-[#4E4A40]">{m.desc}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 ds-tactile-card p-5 space-y-4">
                <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                  5 Tầng Trưởng thành Tri thức (Knowledge Maturity)
                </h3>
                <div className="space-y-2.5">
                  {[
                    { lv: 'Tầng 1 · Raw History', desc: 'Nhật ký sự kiện và thao tác thô của Task.' },
                    { lv: 'Tầng 2 · Evidence', desc: 'Bằng chứng đọc lại có nguồn gốc (rea-eye, media_intel).' },
                    { lv: 'Tầng 3 · Experience', desc: 'Phương pháp, điều kiện áp dụng và bài học từ thất bại.' },
                    { lv: 'Tầng 4 · Candidate Skill', desc: 'Giả thuyết quy trình tổng quát hóa chờ kiểm thử.' },
                    { lv: 'Tầng 5 · Validated Capability', desc: 'Năng lực đã qua holdout & negative tests, sẵn sàng tái sử dụng.' },
                  ].map((k, idx) => (
                    <div key={k.lv} className="p-3 rounded-xl bg-[#FAF5EC] border border-[#DED6C6] flex items-start gap-3">
                      <span className="w-6 h-6 rounded-lg bg-[#6E582C] text-white text-[12px] font-extrabold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-[13px] font-extrabold text-[#1D1C27]">{k.lv}</p>
                        <p className="text-[12px] text-[#4E4A40]">{k.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Current vs Target Capability Matrix */}
            <div className="ds-tactile-card p-5 space-y-3">
              <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                Bản đồ Nhóm Năng lực Định hướng & Loại Không gian Giao diện Cần Hỗ trợ
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 text-[12.5px]">
                <div className="p-4 rounded-2xl bg-[#EEF7F1] border border-[#8EC9A3] space-y-1.5">
                  <span className="font-extrabold text-[#185C37] block">ĐÃ NGHIỆM THU NỀN TẢNG (Slice 01–04)</span>
                  <p className="text-[#164228]">
                    Browser Bridge & Persistent Pairing (Profile 20), Autonomous TikTok Search (REA-MẮT), Media Intelligence (Level 1–2 Accepted, Level 3–4 Partial), Standalone One-Click Launcher.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#EDF4FA] border border-[#90B8DF] space-y-1.5">
                  <span className="font-extrabold text-[#1E4E79] block">ĐANG PHÁT TRIỂN / ĐỐI CHIẾU</span>
                  <p className="text-[#1B3F60]">
                    AI Provider OpenAI-Compatible (Slice 05 P0–P1), Unmock Frontend M1–M4, Desktop Action Boundary (Win32 lease), Safe Publishing Threads/TikTok.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#F7ECD5] border border-[#D4B26A] space-y-1.5">
                  <span className="font-extrabold text-[#6B4D12] block">ĐỊNH HƯỚNG MỞ RỘNG (PROPOSED)</span>
                  <p className="text-[#5A3606]">
                    Experience Memory & Skill Promotion, Parameterized Workflow Extraction, Multi-channel Research Radar, Remote Device Pairing.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
           AREA 02 — VISUAL IDENTITY
           ================================================================== */}
        {activeArea === 'area-02' && (
          <div className="space-y-6">
            <TactilePageHeader
              topic="research"
              moduleColor="sand"
              title="02 — Bản sắc Thị giác: Tactile Intelligent Workspace."
              subtitle="12 Nguyên lý Visual DNA chuyển hóa từ AIO English · 3 Mức độ Biểu đạt · Những hướng thị giác bị cấm tuyệt đối"
            />

            {/* 12 Visual DNA Principles */}
            <div className="ds-tactile-card p-5 space-y-4">
              <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                12 Nguyên lý Visual DNA (Phối hợp thành một hệ thống thống nhất)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {[
                  { id: '01', name: 'Paper-like Canvas', desc: 'Nền giấy ấm (#F1ECE0), không dùng nền trắng lạnh hay đen neon.' },
                  { id: '02', name: 'Tactile Surfaces', desc: 'Thẻ có viền 1.5px và gờ đáy đặc (bottom lip 2–3px) tạo độ dày vật liệu.' },
                  { id: '03', name: 'Module Color Identity', desc: '6 dải màu pastel ấm, mỗi dải đủ 8 vai trò token đồng bộ Sidebar & Header.' },
                  { id: '04', name: 'Layered Composition', desc: 'Bố cục xếp lớp: Khay giấy cát (Section Tray) bọc các thẻ kem/trắng.' },
                  { id: '05', name: 'Bold Expressive Typography', desc: 'Tiêu đề đậm (800 weight) kết thúc bằng dấu chấm "." đặc trưng.' },
                  { id: '06', name: 'Custom Illustrations', desc: 'Minh họa phẳng đa lớp có góc nghiêng nhẹ và bóng tiếp xúc.' },
                  { id: '07', name: 'Scrapbook Details', desc: 'Băng dính washi tape, thẻ vé đục lỗ và ruy-băng đánh dấu trang.' },
                  { id: '08', name: 'Soft Physical Depth', desc: 'Độ nổi nhẹ nhàng, nhấc lên khi hover và lún xuống khi bấm.' },
                  { id: '09', name: 'Warm Neutral Information', desc: 'Dữ liệu kỹ thuật trình bày bằng mực than ấm (#1D1C27) dễ đọc lâu dài.' },
                  { id: '10', name: 'Tactile Controls', desc: 'Nút bấm dạng pill có gờ nổi nâu đồng hoặc mực than rõ ràng.' },
                  { id: '11', name: 'Purposeful Visual Rhythm', desc: 'Nhịp điệu thị giác rõ giữa thẻ tổng quan, khay danh sách và cột lộ trình.' },
                  { id: '12', name: 'Controlled Playfulness', desc: 'Thân thiện, giàu cảm hứng sáng tạo nhưng nghiêm túc trong kỹ thuật.' },
                ].map((dna) => (
                  <div key={dna.id} className="p-3.5 rounded-2xl bg-[#FAF5EC] border border-[#CFC4B0] space-y-1">
                    <span className="text-[11px] font-mono font-extrabold text-[#8B713E]">DNA #{dna.id}</span>
                    <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">{dna.name}</h4>
                    <p className="text-[12px] text-[#4E4A40] leading-snug">{dna.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3 Levels of Visual Expression + Visual Do & Don't */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 ds-tactile-card p-5 space-y-3.5">
                <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                  Ba Mức độ Biểu đạt Thị giác (Cùng 1 Design System)
                </h3>
                {[
                  {
                    level: '1. EXPRESSIVE (Biểu cảm cao)',
                    screens: 'Dashboard, Welcome, Khám phá Module, Onboarding',
                    rules: 'Cho phép thẻ Module minh họa lớn, băng dính washi, nền chấm bi và khay giấy cát xếp lớp.',
                  },
                  {
                    level: '2. BALANCED (Cân bằng)',
                    screens: 'AI Workspace, Quản lý Tác vụ, Kết quả Nghiên cứu, Kho Tài nguyên, Cài đặt',
                    rules: 'Giữ Header theo màu Module, bề mặt tactile và typography đậm; ưu tiên không gian cho bảng và luồng hội thoại.',
                  },
                  {
                    level: '3. FOCUSED (Tập trung kỹ thuật)',
                    screens: 'Workflow Canvas, Media Timeline, Live Browser, Desktop Control, Logs & Trace',
                    rules: 'Tắt băng dính trang trí, giảm chiều cao header, dùng giấy kẻ ô vuông (graph paper) và tăng mật độ thông tin.',
                  },
                ].map((lv) => (
                  <div key={lv.level} className="p-3.5 rounded-2xl bg-[#FAF5EC] border border-[#CFC4B0] space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="text-[14px] font-extrabold text-[#1D1C27]">{lv.level}</strong>
                      <span className="text-[11.5px] font-bold text-[#6E582C]">{lv.screens}</span>
                    </div>
                    <p className="text-[12.5px] text-[#4E4A40]">{lv.rules}</p>
                  </div>
                ))}
              </div>

              <div className="lg:col-span-5 ds-tactile-card p-5 space-y-3.5">
                <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                  Visual Do & Don&apos;t (Các hướng bị cấm tuyệt đối)
                </h3>
                <div className="p-3.5 rounded-2xl bg-[#EEF7F1] border border-[#8EC9A3] space-y-1.5 text-[12.5px]">
                  <strong className="text-[#185C37] block">✓ NÊN LÀM (DO)</strong>
                  <ul className="list-disc pl-4 space-y-1 text-[#164228]">
                    <li>Phối hợp nền giấy ấm + khay cát + thẻ kem/trắng có gờ đáy.</li>
                    <li>Dùng SVG minh họa đa lớp đồng nhất cho từng nhóm năng lực.</li>
                    <li>Tách biệt rõ màu nhận diện Module và màu trạng thái Semantic.</li>
                  </ul>
                </div>
                <div className="p-3.5 rounded-2xl bg-[#FCE6E6] border border-[#E09494] space-y-1.5 text-[12.5px]">
                  <strong className="text-[#8A1C1C] block">✕ CẤM TUYỆT ĐỐI (FORBIDDEN)</strong>
                  <ul className="list-disc pl-4 space-y-1 text-[#8A1C1C]">
                    <li>Cấm giao diện Dark Neon AI, Cyberpunk HUD, hoặc Glassmorphism quá đà.</li>
                    <li>Cấm tạo một trang SaaS trắng xám thông thường rồi chỉ tô màu pastel lên thẻ.</li>
                    <li>Cấm dùng Emoji hoặc phóng to icon Lucide để giả làm hình minh họa chính.</li>
                    <li>Cấm sao chép thẩm mỹ hành chính hoặc giới hạn file của DHTN V3 sang Miro.</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
           AREA 03 — DESIGN FOUNDATION
           ================================================================== */}
        {activeArea === 'area-03' && (
          <div className="space-y-6">
            <TactilePageHeader
              topic="workflow"
              moduleColor="apricot"
              title="03 — Nền tảng Thiết kế & Nguồn Token (Design Foundation)."
              subtitle="Mọi thông số dưới đây được đọc trực tiếp từ nguồn Token runtime dùng chung (design-tokens.ts & tactile-ds.css)"
            />

            {/* Spacing, Grid, Radius & Elevation Table */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 ds-tactile-card p-5 space-y-3">
                <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                  Hệ Lưới Khoảng cách 4px (Spacing Scale)
                </h3>
                <div className="space-y-2">
                  {[
                    { token: '--space-1', px: '4px', use: 'Khoảng cách giữa icon và nhãn nhỏ trong chip' },
                    { token: '--space-2', px: '8px', use: 'Khoảng đệm giữa các nút trong cùng nhóm' },
                    { token: '--space-3', px: '12px', use: 'Padding tiêu chuẩn của hàng danh sách gọn' },
                    { token: '--space-4', px: '16px', use: 'Padding chuẩn của Thẻ (Card) và khoảng cách lưới' },
                    { token: '--space-5', px: '20px', use: 'Padding chuẩn của Khay (Section Tray) và Modal' },
                    { token: '--space-6', px: '24px', use: 'Khoảng cách giữa các khối lớn trên màn hình' },
                    { token: '--space-8', px: '32px', use: 'Khoảng đệm vùng Header hoặc Empty State lớn' },
                  ].map((s) => (
                    <div key={s.token} className="flex items-center gap-3 p-2 rounded-xl bg-[#FAF5EC] border border-[#DED6C6]">
                      <code className="w-24 text-[12px] font-mono font-bold text-[#6E582C]">{s.token}</code>
                      <span className="w-12 text-[12px] font-mono font-extrabold text-[#1D1C27]">{s.px}</span>
                      <div className="w-24 bg-[#E8DFCE] rounded-full h-2.5 overflow-hidden">
                        <div className="bg-[#8B713E] h-full" style={{ width: s.px }} />
                      </div>
                      <span className="text-[12px] text-[#4E4A40] flex-1 truncate">{s.use}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 ds-tactile-card p-5 space-y-3">
                <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                  Hệ Bo góc & Độ sâu Vật lý (Radius & Tactile Lip Scale)
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { name: 'XS · 6px', r: '6px', desc: 'Chip Metadata (--ds-radius-xs)' },
                    { name: 'SM · 10px', r: '10px', desc: 'Icon Badge 28×28 (--ds-radius-sm)' },
                    { name: 'MD · 14px', r: '14px', desc: 'Ô Input & Hàng tác vụ (--ds-radius-md)' },
                    { name: 'LG · 18px', r: '18px', desc: 'Thẻ Module & Card chính (--ds-radius-lg)' },
                    { name: 'XL · 24px', r: '24px', desc: 'Khay Section Tray & Modal (--ds-radius-xl)' },
                    { name: 'Full · 9999px', r: '9999px', desc: 'Nút Tactile Pill & Badge trạng thái' },
                  ].map((rad) => (
                    <div
                      key={rad.name}
                      style={{ borderRadius: rad.r }}
                      className="p-3.5 bg-[#FAF5EC] border-2 border-[#8B713E] shadow-[0_2.5px_0_#8B713E] flex flex-col justify-between min-h-[88px]"
                    >
                      <strong className="text-[13px] font-extrabold text-[#1D1C27]">{rad.name}</strong>
                      <span className="text-[11px] text-[#4E4A40]">{rad.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Data Visualization Foundations */}
            <div className="ds-tactile-card p-5 space-y-4">
              <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                Chuẩn Biểu diễn Dữ liệu (Data Visualization Foundations — Lấy cảm hứng từ AIO Ảnh #4)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* 1. Donut / Ring Progress */}
                <div className="p-4 rounded-2xl bg-[#FAF5EC] border border-[#CFC4B0] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-extrabold text-[#1D1C27]">Tỉ lệ Phân tích Video</span>
                    <TactileMetaChip value="5 mẫu" />
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-full border-[7px] border-[#8B713E] border-r-[#DED6C6] flex flex-col items-center justify-center bg-[#FEFDFA]">
                      <span className="text-[16px] font-extrabold text-[#1D1C27]">40%</span>
                      <span className="text-[9.5px] font-bold text-[#7C7465]">đủ hình</span>
                    </div>
                    <div className="space-y-1.5 text-[12px] flex-1">
                      <div className="p-2 rounded-lg bg-[#FEFDFA] border border-[#DED6C6] flex justify-between">
                        <span className="text-[#4E4A40]">Đủ hình + âm (2)</span>
                        <strong className="font-mono text-[#185C37]">19 & 13 shots</strong>
                      </div>
                      <div className="p-2 rounded-lg bg-[#FEFDFA] border border-[#DED6C6] flex justify-between">
                        <span className="text-[#4E4A40]">Chỉ Audio probe (3)</span>
                        <strong className="font-mono text-[#7A4B0A]">PARTIAL</strong>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. 5-Stage Warm Bronze Bar Chart (Direct homage to AIO English "Kho từ vựng lặp lại ngắt quãng") */}
                <div className="p-4 rounded-2xl bg-[#FAF5EC] border border-[#CFC4B0] space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-extrabold text-[#1D1C27]">Trưởng thành Tri thức (5 Tầng)</span>
                    <span className="text-[12px] font-mono font-bold text-[#6E582C]">31 bản ghi</span>
                  </div>
                  <div className="h-28 flex items-end justify-between gap-2 pt-4 px-1">
                    {[
                      { label: 'Tầng 1', val: 12, h: '45%', bg: '#E6DBC4' },
                      { label: 'Tầng 2', val: 9, h: '60%', bg: '#D8C7A4' },
                      { label: 'Tầng 3', val: 6, h: '75%', bg: '#C6AE7E' },
                      { label: 'Tầng 4', val: 3, h: '88%', bg: '#AD9159' },
                      { label: 'Tầng 5', val: 1, h: '100%', bg: '#8B713E' },
                    ].map((b) => (
                      <div key={b.label} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <span className="text-[11px] font-extrabold text-[#1D1C27] tabular-nums">{b.val}</span>
                        <div
                          style={{ height: b.h, backgroundColor: b.bg }}
                          className="w-full rounded-t-lg border border-[#8B713E]/30 flex items-end justify-center pb-1"
                        >
                          <span className="text-[9.5px] font-extrabold text-[#1D1C27]">{b.label}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 3. Runtime Readiness Distribution */}
                <div className="p-4 rounded-2xl bg-[#FAF5EC] border border-[#CFC4B0] space-y-3">
                  <span className="text-[14px] font-extrabold text-[#1D1C27] block">
                    Trạng thái Năng lực (Capability Doctor)
                  </span>
                  <div className="space-y-2 text-[12px]">
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span className="text-[#185C37]">READY / LIVE VERIFIED</span>
                        <span className="font-mono">28 caps</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E8DFCE] overflow-hidden">
                        <div className="h-full w-[62%] bg-[#2E7D4F] rounded-full" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span className="text-[#7A4B0A]">PARTIAL / BOUNDED</span>
                        <span className="font-mono">11 caps</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E8DFCE] overflow-hidden">
                        <div className="h-full w-[25%] bg-[#C86728] rounded-full" />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between font-bold mb-1">
                        <span className="text-[#6E2334]">BLOCKED / POLICY DENIED</span>
                        <span className="font-mono">6 caps</span>
                      </div>
                      <div className="h-2 rounded-full bg-[#E8DFCE] overflow-hidden">
                        <div className="h-full w-[13%] bg-[#B8436B] rounded-full" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
           AREA 04 — COMMON COMPONENTS & ICONOGRAPHY SYSTEM
           ================================================================== */}
        {activeArea === 'area-04' && (
          <div className="space-y-6">
            <TactilePageHeader
              topic="browser"
              moduleColor="blue"
              title="04 — Thư viện Thành phần Dùng chung & Hệ thống Biểu tượng."
              subtitle="Chuẩn tài liệu hóa DHTN V3 (Giải phẫu · Variants · Tokens · Do & Don't · Source Reference) + Danh mục Action-to-Icon"
            />

            {/* Component Documentation Cards with Anatomy & Rules */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Doc 1: TactileButton */}
              <div className="ds-tactile-card p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-[#6E582C]">
                      src/features/design-system/components/TactileCommonComponents.tsx
                    </span>
                    <h3 className="text-[18px] font-extrabold text-[#1D1C27]">1. TactileButton</h3>
                  </div>
                  <TactileSemanticBadge tone="success">IMPLEMENTED</TactileSemanticBadge>
                </div>
                <p className="text-[12.5px] text-[#4E4A40]">
                  <strong>Giải phẫu:</strong> Khung bo tròn pill (<code>rounded-full</code>) hoặc bo mềm (<code>12px</code>), viền <code>1.5px</code>, gờ nổi đáy <code>0 2.5px 0</code>. Khi <code>loading=true</code> tự thay icon trái bằng <code>Loader2 animate-spin</code> và khóa tương tác.
                </p>
                <div className="p-3.5 rounded-xl bg-[#FAF5EC] border border-[#DED6C6] flex flex-wrap gap-2.5">
                  <TactileButton variant="tactile-pill" size="sm">+ Tạo mới</TactileButton>
                  <TactileButton variant="primary-ink" size="sm">AI Thực thi</TactileButton>
                  <TactileButton variant="warm-bronze" size="sm">Tiếp theo →</TactileButton>
                  <TactileButton variant="destructive" size="sm">Thu hồi</TactileButton>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-[11.5px]">
                  <div className="p-2.5 rounded-lg bg-[#EEF7F1] text-[#164228]">
                    <strong>✓ Khi nên dùng:</strong> Mọi CTA chính/phụ trong màn hình, thanh công cụ và footer của Modal.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#FCE6E6] text-[#8A1C1C]">
                    <strong>✕ Cấm:</strong> Tự viết thẻ <code>&lt;button&gt;</code> thô không qua hệ thống hoặc đặt 2 nút <code>primary-ink</code> cạnh nhau.
                  </div>
                </div>
              </div>

              {/* Doc 2: TactileSemanticBadge vs TactileMetaChip */}
              <div className="ds-tactile-card p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-[#6E582C]">
                      src/features/design-system/components/TactileCommonComponents.tsx
                    </span>
                    <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                      2. TactileSemanticBadge & TactileMetaChip
                    </h3>
                  </div>
                  <TactileSemanticBadge tone="success">IMPLEMENTED</TactileSemanticBadge>
                </div>
                <p className="text-[12.5px] text-[#4E4A40]">
                  <strong>Quy tắc tách biệt hình thái (DHTN V3 §5):</strong> Badge trạng thái nghiệp vụ dùng <code>rounded-full</code> + có viền + chấm tròn màu ngữ nghĩa. Chip Metadata / Tiến độ dùng <code>rounded-[6px]</code> không viền để không xung đột thị giác trên cùng một dòng bảng.
                </p>
                <div className="p-3.5 rounded-xl bg-[#FAF5EC] border border-[#DED6C6] flex flex-wrap items-center gap-2">
                  <TactileSemanticBadge tone="success">Đã xác minh</TactileSemanticBadge>
                  <TactileSemanticBadge tone="warning">PARTIAL (2/5)</TactileSemanticBadge>
                  <TactileSemanticBadge tone="approval">Chờ duyệt</TactileSemanticBadge>
                  <TactileSemanticBadge tone="blocked">Bị chặn</TactileSemanticBadge>
                  <TactileMetaChip label="Tiến độ" value="19/19 shots" highlight />
                  <TactileMetaChip value="0/3 audio" />
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-[11.5px]">
                  <div className="p-2.5 rounded-lg bg-[#EEF7F1] text-[#164228]">
                    <strong>✓ Khi nên dùng:</strong> Hiển thị trạng thái thực thi thật từ Backend/Journal.
                  </div>
                  <div className="p-2.5 rounded-lg bg-[#FCE6E6] text-[#8A1C1C]">
                    <strong>✕ Cấm:</strong> Hiển thị badge &quot;Hoàn tất&quot; khi kết quả chỉ đạt PARTIAL hoặc đang UNKNOWN.
                  </div>
                </div>
              </div>
            </div>

            {/* Iconography Gallery & Action-to-Icon Mapping */}
            <div className="ds-tactile-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                    Hệ thống Biểu tượng Hành động (Action-to-Icon Mapping — Chuẩn Lucide)
                  </h3>
                  <p className="text-[12.5px] text-[#4E4A40]">
                    Mỗi hành động nghiệp vụ ánh xạ tới đúng 1 icon chuẩn duy nhất. Không nhầm lẫn giữa Action Icon (16–20px) và Module Illustration.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {['All', 'Actions', 'Workflow', 'Security', 'Files', 'Data'].map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setIconCategory(cat)}
                      className={`px-3 py-1 rounded-full text-[12px] font-bold border cursor-pointer ${
                        iconCategory === cat
                          ? 'bg-[#1D1C27] text-white border-[#1D1C27]'
                          : 'bg-[#FAF5EC] text-[#4E4A40] border-[#CFC4B0]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                  <div className="w-56">
                    <TactileInput
                      value={iconSearch}
                      onChange={(e) => setIconSearch(e.target.value)}
                      clearable
                      onClear={() => setIconSearch('')}
                      placeholder="Tìm hành động hoặc tên icon…"
                      className="h-8 text-[12px]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {filteredIcons.map((item) => {
                  const IconComp = item.Comp;
                  return (
                    <div
                      key={item.action}
                      className="p-3 rounded-xl bg-[#FAF5EC] border border-[#DED6C6] flex items-start gap-3"
                    >
                      <div className="w-9 h-9 rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] flex items-center justify-center text-[#1D1C27] shrink-0 shadow-2xs">
                        <IconComp className="size-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <strong className="text-[13px] font-extrabold text-[#1D1C27] truncate">
                            {item.action}
                          </strong>
                          <code className="text-[11px] font-mono font-bold text-[#6E582C] bg-[#EFE5D0] px-1.5 py-0.5 rounded">
                            {item.iconName}
                          </code>
                        </div>
                        <p className="text-[11.5px] text-[#4E4A40] mt-0.5 leading-snug">{item.usage}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* ==================================================================
           AREA 05 — MIRO DOMAIN COMPONENTS
           ================================================================== */}
        {activeArea === 'area-05' && (
          <div className="space-y-6">
            <TactilePageHeader
              topic="media-studio"
              moduleColor="pink"
              title="05 — Thành phần Nghiệp vụ Đặc thù của Miro (Domain Components)."
              subtitle="Kiểm chứng khả năng mở rộng của Design System cho Plan-Act Loop, Cổng duyệt Write Gate, Bằng chứng REA-MẮT và Tiếp quản Trực tiếp"
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <MiroPlanCardDemo />
              <MiroApprovalGateCard />
            </div>

            <MiroEvidenceCard />
            <MiroLiveTakeoverFrame />
          </div>
        )}

        {/* ==================================================================
           AREA 06 — UI & INTERACTION PATTERNS
           ================================================================== */}
        {activeArea === 'area-06' && (
          <div className="space-y-6">
            <TactilePageHeader
              topic="automation"
              moduleColor="apricot"
              title="06 — Quy chuẩn Bố cục & Mẫu Tương tác (UI & Interaction Patterns)."
              subtitle="Hợp nhất phương pháp kỷ luật của DHTN V3 với thẩm mỹ Tactile Workspace của Miro"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  title: '1. Bố cục Trang Danh sách 2 Dòng (§11)',
                  body: 'Dòng 1 gồm Tiêu đề trang (có dấu chấm ".") + Ô tìm kiếm nhanh. Dòng 2 gồm Thanh lọc trạng thái Segmented Pill (kèm badge đếm) + Cụm nút hành động và nút Tìm kiếm nâng cao bên phải.',
                },
                {
                  title: '2. Tìm kiếm Nâng cao Mở rộng Tại chỗ (§14)',
                  body: 'Không dùng popup che khuất bảng. Panel mở rộng ngay dưới thanh công cụ; các ô đang có giá trị lọc tự động tô nền kem ấm nhẹ (data-has-value). Trường ngày gộp Từ ngày — Đến ngày trong 1 ô đôi.',
                },
                {
                  title: '3. Phân biệt 2 Kiểu Thanh Tab (§15)',
                  body: 'Kiểu 1 (Segmented Pill + badge đếm) chỉ dùng để lọc danh sách theo trạng thái. Kiểu 2 (Gạch chân hoặc Pill mực đen trong Modal) dùng để chuyển đổi chế độ/phần nội dung.',
                },
                {
                  title: '4. Hộp thoại Modal & Bảo vệ Dữ liệu Form (§13)',
                  body: 'Container đặt max-h-[85vh] flex flex-col; chỉ cuộn phần thân (body), giữ cố định Header và Footer. Đóng bằng nút [×] hoặc phím Esc; click ra ngoài lớp mờ không tự đóng để tránh mất dữ liệu đang nhập.',
                },
                {
                  title: '5. Phân kênh Phản hồi: Toast vs Inline vs Gate (§17)',
                  body: 'Lỗi nhập liệu của một trường hiển thị dòng chữ đỏ ngay dưới ô đó. Kết quả sau thao tác dùng Toast 4 loại ở góc dưới phải (tự ẩn 3s, dừng khi rê chuột). Quyết định rủi ro bắt buộc dùng Approval Gate / Confirm Modal.',
                },
                {
                  title: '6. Trạng thái Thực thi Trung thực (No Beautified Status)',
                  body: 'Tuyệt đối không biến FAILED, PARTIAL, BLOCKED hoặc UNKNOWN thành COMPLETED. Khi mất kết nối sau bước có side-effect, hiển thị rõ trạng thái chờ đối soát (Reconcile), không gợi ý đăng lại mù quáng.',
                },
              ].map((pat) => (
                <div key={pat.title} className="ds-tactile-card p-4 space-y-2">
                  <h4 className="text-[15px] font-extrabold text-[#1D1C27]">{pat.title}</h4>
                  <p className="text-[12.5px] text-[#4E4A40] leading-relaxed">{pat.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ==================================================================
           AREA 07 — REFERENCE SCREENS (A / B / C / D)
           ================================================================== */}
        {activeArea === 'area-07' && (
          <ReferenceScreensView initialScreen={selectedRefScreen} />
        )}

        {/* ==================================================================
           AREA 08 — GOVERNANCE, COMPONENT MATURITY & 10/10 ACCEPTANCE CHECKLIST
           ================================================================== */}
        {activeArea === 'area-08' && (
          <div className="space-y-6">
            <TactilePageHeader
              topic="system-management"
              moduleColor="mint"
              title="08 — Quản trị Hệ thống Thiết kế & Danh mục Nghiệm thu (Governance & Quality)."
              subtitle="Phân định chủ sở hữu nguồn chuẩn · Ma trận độ trưởng thành Component · Checklist 10 tiêu chí Visual Foundation Acceptance"
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* 10/10 Acceptance Criteria Checklist */}
              <div className="lg:col-span-7 ds-tactile-card p-5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                    Checklist 10 Tiêu chí Nghiệm thu Thị giác (Visual Foundation Acceptance)
                  </h3>
                  <TactileMetaChip value="Sẵn sàng để User đánh giá" highlight />
                </div>
                <div className="space-y-2">
                  {[
                    '1. Nhìn vào có cảm giác ngay ngôn ngữ thiết kế AIO English (nền giấy ấm, khay cát, thẻ module đa sắc, băng dính washi).',
                    '2. Font tiếng Việt đẹp, có cá tính, dấu thanh rõ ràng và nạp trực tiếp từ Google Fonts.',
                    '3. Bộ 12 Illustration SVG đa lớp có phong cách đồng nhất, không dùng emoji hay phóng to icon Lucide.',
                    '4. Bề mặt có chất liệu và chiều sâu vật lý (viền 1.5px + gờ đáy 2.5–3px + bóng tiếp xúc).',
                    '5. Module Cards, Sidebar và Page Header phối hợp nhất quán theo 8 vai trò màu.',
                    '6. Buttons, Inputs, Tabs, Tables, Dropzone, Toasts và Dialogs đều hoạt động tương tác thật.',
                    '7. Giao diện kỹ thuật (Workflow Canvas, Media Timeline, Execution Trace) vẫn giữ bản sắc giấy ấm Miro.',
                    '8. Các lựa chọn Font, Màu, Bo góc, Gờ đáy, Vân giấy và Biến thể A/B/C thử trực tiếp trong Lab.',
                    '9. Component Preview và 4 Reference Screens import chung một nguồn implementation duy nhất.',
                    '10. Cách ly hoàn toàn: Production Miro và Backend không bị thay đổi hoặc ảnh hưởng.',
                  ].map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-xl bg-[#FAF5EC] border border-[#DED6C6] flex items-center gap-2.5 text-[13px] font-bold text-[#1D1C27]"
                    >
                      <CheckCircle2 className="size-4 text-[#185C37] shrink-0" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Component Maturity Registry (Implemented vs Planned) */}
              <div className="lg:col-span-5 ds-tactile-card p-5 space-y-3.5">
                <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                  Ma trận Trạng thái Thành phần (Implemented vs Planned)
                </h3>
                <div className="space-y-2.5 text-[12.5px]">
                  <div className="p-3.5 rounded-xl bg-[#EEF7F1] border border-[#8EC9A3] space-y-1">
                    <strong className="text-[#185C37] block">✓ IMPLEMENTED TRONG PHASE 01</strong>
                    <p className="text-[#164228]">
                      LabTokenProvider, TactileButton (6 variants), TactileModuleCard, TactilePageHeader, TactileSemanticBadge (8 tones), TactileMetaChip, TactileFormField, TactileInput (clearable + data-has-value), TactileModal, TactileToastCard (4 variants), TactileDropzone, 12 Custom SVG Illustrations, MiroPlanCardDemo, MiroApprovalGateCard, MiroEvidenceCard, MiroLiveTakeoverFrame, Data Table + Inline Advanced Search.
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-[#F7ECD5] border border-[#D4B26A] space-y-1">
                    <strong className="text-[#6B4D12] block">⏳ PLANNED (Chờ Product Blueprint Phase 02)</strong>
                    <p className="text-[#5A3606]">
                      TreeSelect / TreeMultiSelect phân cấp sâu, ViDatePicker lịch âm/dương đầy đủ, Full ReactFlow Interactive Node Editor, Real-time WebAudio Waveform Scrubber, Command Palette (Ctrl+K) nối toàn bộ route sản phẩm.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
