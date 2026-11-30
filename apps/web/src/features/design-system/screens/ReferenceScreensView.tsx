"use client";

import React, { useState } from 'react';
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Columns3,
  Download,
  Eye,
  Film,
  GitBranch,
  Hand,
  History,
  MoreHorizontal,
  Paperclip,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Volume2,
} from 'lucide-react';
import { useLabTokens } from '../tokens/LabTokenContext';
import {
  MIRO_ILLUSTRATION_SPECS,
  MiroModuleIllustration,
  MiroSidebarModuleBadge,
} from '../assets/MiroIllustrations';
import {
  TactileButton,
  TactileFormField,
  TactileInput,
  TactileMetaChip,
  TactileModal,
  TactileModuleCard,
  TactilePageHeader,
  TactileSemanticBadge,
} from '../components/TactileCommonComponents';
import {
  MiroApprovalGateCard,
  MiroEvidenceCard,
  MiroLiveTakeoverFrame,
  MiroPlanCardDemo,
} from '../components/MiroDomainComponents';

export type ReferenceScreenId = 'screen-a' | 'screen-b' | 'screen-c' | 'screen-d';

export function ReferenceScreensView({
  initialScreen = 'screen-a',
}: {
  initialScreen?: ReferenceScreenId;
}) {
  const { config, updateConfig } = useLabTokens();
  const [activeScreen, setActiveScreen] = useState<ReferenceScreenId>(initialScreen);
  const [advSearchOpen, setAdvSearchOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('KANS 377');
  const [statusFilter, setStatusFilter] = useState('all');
  const [platformFilter, setPlatformFilter] = useState('TikTok');
  const [selectedRowId, setSelectedRowId] = useState('task-7711');
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [humanTakeover, setHumanTakeover] = useState(false);
  const [techSubMode, setTechSubMode] = useState<'workflow' | 'media'>('workflow');
  const [approvalState, setApprovalState] = useState<'pending' | 'approved' | 'rejected'>('pending');

  const SCREENS: {
    id: ReferenceScreenId;
    code: string;
    title: string;
    level: string;
    desc: string;
  }[] = [
    {
      id: 'screen-a',
      code: 'SCREEN A',
      title: 'Dashboard (Tổng quan Bàn làm việc)',
      level: 'EXPRESSIVE LEVEL',
      desc: '7 Thẻ Module minh họa + Khay "Kế hoạch hôm nay." + Cột "Lộ trình năng lực." chuẩn AIO English',
    },
    {
      id: 'screen-b',
      code: 'SCREEN B',
      title: 'AI Workspace (Hội thoại & Thực thi)',
      level: 'BALANCED LEVEL',
      desc: 'Lịch sử hội thoại + Luồng Plan-Act + Thẻ gọi Tool REA-MẮT + Khung xem trước Artifact',
    },
    {
      id: 'screen-c',
      code: 'SCREEN C',
      title: 'Data Management (Quản lý Dữ liệu & Tác vụ)',
      level: 'BALANCED LEVEL',
      desc: 'Header 2 dòng + Tìm kiếm nâng cao inline + Segmented Tabs + Bảng dữ liệu chuẩn DHTN V3',
    },
    {
      id: 'screen-d',
      code: 'SCREEN D',
      title: 'Technical Workspace (Workflow Canvas & Media Studio)',
      level: 'FOCUSED LEVEL',
      desc: 'Tiết chế trang trí, tối đa diện tích làm việc kỹ thuật nhưng vẫn giữ hồn giấy ấm Miro',
    },
  ];

  return (
    <div className="space-y-5">
      {/* Notice Banner: Design Preview Only */}
      <div className="px-4 py-2.5 rounded-2xl bg-[#EFE5D0] border border-[#AD9056] flex flex-wrap items-center justify-between gap-2 text-[12.5px]">
        <div className="flex items-center gap-2">
          <span className="px-2 py-0.5 rounded-full bg-[#6E582C] text-white text-[10.5px] font-extrabold">
            DESIGN PREVIEW · ISOLATED FIXTURES
          </span>
          <span className="font-semibold text-[#473614]">
            Các màn hình mẫu sử dụng chung Component & Runtime Token của Lab để kiểm thử chất lượng thị giác tổng thể. Không gọi API mutation.
          </span>
        </div>
        <span className="font-mono text-[11.5px] text-[#6E582C]">
          Variant: <strong>{config.artVariant.toUpperCase()}</strong> · Font: <strong>{config.displayFont}</strong>
        </span>
      </div>

      {/* Screen Switcher Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {SCREENS.map((s) => {
          const active = activeScreen === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveScreen(s.id)}
              className={`p-3.5 rounded-[18px] border-2 text-left transition-all cursor-pointer ${
                active
                  ? 'bg-[#1D1C27] text-white border-[#0B0A10] shadow-[0_3px_0_#0B0A10]'
                  : 'bg-[#FEFDFA] text-[#1D1C27] border-[#CFC4B0] hover:bg-[#FAF5EC]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full ${
                    active ? 'bg-[#8B713E] text-white' : 'bg-[#EDE3CE] text-[#6E582C]'
                  }`}
                >
                  {s.code}
                </span>
                <span className={`text-[10px] font-mono font-bold ${active ? 'text-[#D8CFC0]' : 'text-[#7C7465]'}`}>
                  {s.level}
                </span>
              </div>
              <p className="mt-2 text-[14px] font-extrabold leading-snug">{s.title}</p>
              <p className={`mt-0.5 text-[11.5px] leading-snug ${active ? 'text-[#D8CFC0]' : 'text-[#7C7465]'}`}>
                {s.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* ====================================================================
         SCREEN A — EXPRESSIVE DASHBOARD (AIO English Image #1 Structural Twin)
         ==================================================================== */}
      {activeScreen === 'screen-a' && (
        <div className="space-y-6">
          {/* Top 7 Illustrated Module Cards Row (Direct counterpart to AIO English's 7 top cards) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3.5 pt-2">
            {MIRO_ILLUSTRATION_SPECS.slice(0, 7).map((item) => (
              <TactileModuleCard
                key={item.id}
                topic={item.id}
                moduleColor={item.moduleColor}
                countBadge={item.countBadge}
                title={`${item.viTitle}.`}
                description={item.description}
                active={config.activeModuleAccent === item.moduleColor}
                onClick={() => updateConfig({ activeModuleAccent: item.moduleColor })}
                showWashiTape={config.washiTapeEnabled}
              />
            ))}
          </div>

          {/* Lower 2-Column Split: Left "Kế hoạch hôm nay." Tray + Right "Lộ trình năng lực." Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 8 Columns: Warm Tan Tray "Kế hoạch hôm nay." */}
            <div className="lg:col-span-8 ds-section-tray p-5 space-y-4">
              {config.washiTapeEnabled && (
                <div className="ds-washi-tape absolute -top-[6px] right-16 bg-[#C2AA78]" />
              )}

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#FAF5EC] border border-[#C9BBA0] flex items-center justify-center shadow-2xs">
                    <MiroModuleIllustration topic="workflow" className="w-9 h-9" />
                  </div>
                  <h3
                    className="text-[22px] font-extrabold text-[#1D1C27]"
                    style={{ fontFamily: 'var(--ds-font-display)' }}
                  >
                    Kế hoạch hôm nay.
                  </h3>
                </div>

                {/* Circular Progress Badge (Like AIO English "0/7 bài") */}
                <div className="w-14 h-14 rounded-full bg-[#FAF5EC] border-2 border-[#8B713E] shadow-2xs flex flex-col items-center justify-center shrink-0">
                  <span className="text-[15px] font-extrabold text-[#1D1C27] leading-none">3/5</span>
                  <span className="text-[10.5px] font-bold text-[#7C7465] mt-0.5">tác vụ</span>
                </div>
              </div>

              {/* Stacked Cream Task Rows inside the Tray */}
              <div className="space-y-2.5">
                {[
                  {
                    id: 't1',
                    module: 'Trình duyệt & REA-MẮT',
                    topic: 'browser' as const,
                    color: 'blue' as const,
                    title: 'Tìm kiếm TikTok 5 video: KANS 377 · Profile 20',
                    duration: '5/5 records',
                    featured: true,
                  },
                  {
                    id: 't2',
                    module: 'Xưởng dựng Media',
                    topic: 'media-studio' as const,
                    color: 'pink' as const,
                    title: 'Phân tích cấu trúc Shot & nhịp âm thanh · Video #2 & #3',
                    duration: '~3 phút',
                    featured: false,
                  },
                  {
                    id: 't3',
                    module: 'Nghiên cứu & Tín hiệu',
                    topic: 'research' as const,
                    color: 'sand' as const,
                    title: 'Đối chiếu mẫu Brand Showcase vs Reviewer mặt mộc',
                    duration: '~6 phút',
                    featured: false,
                  },
                  {
                    id: 't4',
                    module: 'Bàn làm việc AI',
                    topic: 'ai-workspace' as const,
                    color: 'lavender' as const,
                    title: 'Soạn thảo kịch bản lồng tiếng 35 giây từ storyboard đã xác minh',
                    duration: '~10 phút',
                    featured: false,
                  },
                  {
                    id: 't5',
                    module: 'Xuất bản an toàn',
                    topic: 'publishing' as const,
                    color: 'pink' as const,
                    title: 'Chuẩn bị gói xuất bản Threads @haodaojrk5 · Chờ duyệt',
                    duration: '~4 phút',
                    featured: false,
                  },
                ].map((row) => (
                  <div
                    key={row.id}
                    className={`rounded-[16px] px-4 py-3.5 flex items-center justify-between gap-3 transition-all ${
                      row.featured
                        ? 'bg-[#FEFDFA] border-2 border-[#8B713E] shadow-[0_2.5px_0_#8B713E]'
                        : 'bg-[#FAF5EC]/90 border border-[#D8CBB3] hover:bg-[#FEFDFA]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <MiroSidebarModuleBadge topic={row.topic} color={row.color} />
                      <div className="min-w-0">
                        <span className="text-[11.5px] font-bold text-[#7C7465] block">{row.module}</span>
                        <p className="text-[15px] font-extrabold text-[#1D1C27] truncate">{row.title}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      {row.featured ? (
                        <TactileButton variant="warm-bronze" size="xs">
                          Tiếp theo
                        </TactileButton>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#7C7465]">
                          <Clock className="size-3.5" />
                          {row.duration}
                        </span>
                      )}
                      <button
                        type="button"
                        className="p-1.5 rounded-lg text-[#7C7465] hover:bg-[#E8DFCE] hover:text-[#1D1C27] cursor-pointer"
                        aria-label="Tùy chọn"
                      >
                        <MoreHorizontal className="size-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right 4 Columns: "Lộ trình." Card (Matches AIO English right column) */}
            <div className="lg:col-span-4 ds-tactile-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <MiroSidebarModuleBadge topic="runtime" color="mint" />
                  <h3
                    className="text-[20px] font-extrabold text-[#1D1C27]"
                    style={{ fontFamily: 'var(--ds-font-display)' }}
                  >
                    Lộ trình.
                  </h3>
                </div>
                <span className="text-[13px] font-bold text-[#4E4A40] flex items-center gap-1 cursor-pointer hover:text-[#1D1C27]">
                  Mở <ArrowRight className="size-3.5" />
                </span>
              </div>

              {/* Big Display Metric */}
              <div>
                <div className="flex items-baseline gap-2">
                  <span
                    className="text-[38px] font-extrabold text-[#1D1C27] leading-none"
                    style={{ fontFamily: 'var(--ds-font-display)' }}
                  >
                    78%
                  </span>
                  <span className="text-[13.5px] font-bold text-[#4E4A40]">
                    chặng đường tới Slice 04 Standalone
                  </span>
                </div>

                {/* Progress Track with Milestone Tick */}
                <div className="mt-3 relative pt-1 pb-4">
                  <div className="h-2.5 w-full rounded-full bg-[#E8DFCE] overflow-hidden">
                    <div className="h-full w-[78%] rounded-full bg-[#8B713E]" />
                  </div>
                  <div className="absolute right-8 top-0 h-4 w-0.5 bg-[#1D1C27]" />
                  <span className="absolute right-2 top-4 text-[11px] font-bold text-[#4E4A40]">
                    Cổng nghiệm thu Live
                  </span>
                </div>
              </div>

              {/* 2 Stat Mini Boxes */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#DED6C6]">
                  <span className="text-[11.5px] text-[#7C7465] block">Test Backend</span>
                  <strong className="text-[17px] font-extrabold text-[#1D1C27] tabular-nums">458 / 460</strong>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#DED6C6]">
                  <span className="text-[11.5px] text-[#7C7465] block">Bridge Suite</span>
                  <strong className="text-[17px] font-extrabold text-[#1D1C27] tabular-nums">89 / 89</strong>
                </div>
              </div>

              {/* Chapter / Slice Stack (First card solid warm bronze like AIO English "Chương 1") */}
              <div className="space-y-2">
                {[
                  {
                    ch: 'Slice 01B & 02B',
                    ratio: '8/8',
                    title: 'Persistent Pairing & Autonomous TikTok Search',
                    active: true,
                  },
                  {
                    ch: 'Slice 03',
                    ratio: '2/5',
                    title: 'Media Intelligence (2 full video · 3 audio probe)',
                    active: false,
                  },
                  {
                    ch: 'Slice 04',
                    ratio: '6/6',
                    title: 'Standalone Launcher & Runtime Status Wiring',
                    active: false,
                  },
                  {
                    ch: 'Phase 01 Design',
                    ratio: '8/8',
                    title: 'Tactile Design System & Visual Foundation Lab',
                    active: false,
                  },
                ].map((c) => (
                  <div
                    key={c.ch}
                    className={`p-3 rounded-[14px] border ${
                      c.active
                        ? 'bg-[#7A6336] text-[#FEFDFA] border-[#584621] shadow-[0_2px_0_#584621]'
                        : 'bg-[#FAF5EC] text-[#1D1C27] border-[#DED6C6]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11.5px] font-bold opacity-85">
                      <span>{c.ch}</span>
                      <span className="font-mono">{c.ratio}</span>
                    </div>
                    <p className="mt-0.5 text-[13.5px] font-extrabold leading-snug">{c.title}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
         SCREEN B — AI WORKSPACE (Balanced Visual Identity + Productive Workspace)
         ==================================================================== */}
      {activeScreen === 'screen-b' && (
        <div className="space-y-5">
          <TactilePageHeader
            topic="ai-workspace"
            moduleColor="lavender"
            title="Bàn làm việc AI."
            subtitle="Phối hợp ngôn ngữ tự nhiên, lập kế hoạch có kiểm chứng và theo dõi bằng chứng thời gian thực"
            pills={[
              { id: 'p1', label: 'Hội thoại đang mở', active: true },
              { id: 'p2', label: 'Kế hoạch & Bằng chứng (3)' },
              { id: 'p3', label: 'Kỹ năng ứng viên (Candidate Skills)' },
            ]}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Left 3 cols: Conversation History */}
            <div className="lg:col-span-3 ds-tactile-card p-3.5 space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[12px] font-extrabold uppercase text-[#7C7465]">Phiên làm việc</span>
                <TactileButton variant="tactile-pill" size="xs" icon={<Plus className="size-3.5" />}>
                  Phiên mới
                </TactileButton>
              </div>
              {[
                { id: 'c1', title: 'Nghiên cứu 5 video KANS 377', time: 'Đang chạy · Profile 20', active: true },
                { id: 'c2', title: 'Kiểm tra tài khoản Threads @haodaojrk5', time: 'Hôm qua · ĐẠT', active: false },
                { id: 'c3', title: 'Tổng hợp tín hiệu serum dưỡng sáng', time: '2 ngày trước · PARTIAL', active: false },
              ].map((conv) => (
                <div
                  key={conv.id}
                  className={`p-3 rounded-xl border cursor-pointer ${
                    conv.active
                      ? 'bg-[#E2D8F3] border-[#8568C0] shadow-[0_2px_0_#8568C0]'
                      : 'bg-[#FAF5EC] border-[#DED6C6] hover:bg-[#F3EDE0]'
                  }`}
                >
                  <p className="text-[13.5px] font-extrabold text-[#1D1C27]">{conv.title}</p>
                  <p className="text-[11.5px] text-[#4E4A40] mt-0.5">{conv.time}</p>
                </div>
              ))}
            </div>

            {/* Center 6 cols: Conversation Stream + Plan Card + Composer */}
            <div className="lg:col-span-6 space-y-4">
              {/* User Message */}
              <div className="ds-tactile-card p-4 bg-[#FAF5EC]">
                <div className="flex items-center justify-between text-[11.5px] font-bold text-[#7C7465]">
                  <span>Người dùng · Giao việc trực tiếp</span>
                  <span className="font-mono">14:02 · Scope: Read + Analyze</span>
                </div>
                <p className="mt-1.5 text-[14.5px] font-bold text-[#1D1C27]">
                  Tìm kiếm TikTok 5 video đầu về KANS 377 trên Profile 20, phân tích cấu trúc cảnh quay của các video tải được và rút ra 2 hướng kịch bản.
                </p>
              </div>

              {/* Embedded Plan-Act Card */}
              <MiroPlanCardDemo />

              {/* Approval Gate Card inside stream */}
              <MiroApprovalGateCard
                status={approvalState}
                onApprove={() => setApprovalState('approved')}
                onReject={() => setApprovalState('rejected')}
              />

              {/* Tactile Composer */}
              <div className="ds-tactile-card p-3.5 space-y-3 border-2 border-[#8B713E]">
                <textarea
                  rows={2}
                  defaultValue="Giữ nguyên 2 video có hình làm bằng chứng chính, không suy diễn lời thoại của 3 video audio-only."
                  className="w-full bg-transparent text-[14px] text-[#1D1C27] focus:outline-none resize-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#EAE4D7]">
                  <div className="flex items-center gap-2">
                    <TactileMetaChip label="Model" value="OpenAI-Compatible · Real" />
                    <TactileMetaChip label="Target" value="Profile 20" highlight />
                  </div>
                  <TactileButton variant="primary-ink" size="sm" icon={<Send className="size-3.5" />}>
                    Gửi chỉ thị
                  </TactileButton>
                </div>
              </div>
            </div>

            {/* Right 3 cols: Artifact & Evidence Context */}
            <div className="lg:col-span-3 space-y-4">
              <div className="ds-tactile-card p-4 space-y-3">
                <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">
                  Artifact & Bằng chứng gắn kèm
                </h4>
                <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] space-y-1.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#1D1C27]">VIDEO.md (Video #2)</span>
                    <TactileSemanticBadge tone="success">19 shots</TactileSemanticBadge>
                  </div>
                  <p className="text-[#4E4A40]">
                    Thời lượng 106s · Tỉ lệ giọng nữ 68.7% · Mở đầu Black Friday + Combo 3 sản phẩm.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] space-y-1.5 text-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-[#1D1C27]">VIDEO.md (Video #3)</span>
                    <TactileSemanticBadge tone="success">13 shots</TactileSemanticBadge>
                  </div>
                  <p className="text-[#4E4A40]">
                    Thời lượng 35.5s · Nhạc nền 139.7 BPM · Reviewer quay selfie mặt mộc.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#FCF0D8] border border-[#E2B86B] space-y-1 text-[12px]">
                  <span className="font-extrabold text-[#7A4B0A] block">Giới hạn trung thực (3 Audio-only)</span>
                  <p className="text-[#5A3606]">
                    Chỉ ghi nhận thời lượng & mã băm SHA-256. Chưa có transcript do STT đang BLOCKED.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
         SCREEN C — DATA MANAGEMENT (DHTN V3 Table/Filter Rules + AIO Tactile Surface)
         ==================================================================== */}
      {activeScreen === 'screen-c' && (
        <div className="space-y-4">
          {/* Format trang 2 dòng theo quy ước DHTN V3 §11 */}
          <div className="ds-tactile-card p-5 space-y-4">
            {/* Row 1: Title + Quick Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <h2
                  className="text-[24px] font-extrabold text-[#1D1C27]"
                  style={{ fontFamily: 'var(--ds-font-display)' }}
                >
                  Quản lý Tác vụ & Hồ sơ Bằng chứng.
                </h2>
                <p className="text-[13px] text-[#4E4A40]">
                  Chuẩn bố cục 2 dòng · Tìm kiếm nâng cao mở rộng tại chỗ · Bảng dữ liệu có STT liên trang & cột Thao tác chuẩn icon
                </p>
              </div>
              <div className="flex items-center gap-2.5 w-full md:w-96">
                <TactileInput
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  clearable
                  onClear={() => setSearchQuery('')}
                  icon={<Search className="size-4" />}
                  placeholder="Tìm theo mã tác vụ, từ khóa, tài khoản…"
                />
              </div>
            </div>

            {/* Row 2: Segmented Status Tabs (with count badges) + Right Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EAE4D7]">
              {/* Type 1 Segmented Pill Tabs with count badges (DHTN V3 §15) */}
              <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#E8DFCE] border border-[#CFC4B0]">
                {[
                  { id: 'all', label: 'Tất cả', count: 5 },
                  { id: 'verified', label: 'Đã xác minh', count: 2 },
                  { id: 'partial', label: 'Đạt một phần', count: 2 },
                  { id: 'approval', label: 'Chờ duyệt', count: 1 },
                ].map((tab) => {
                  const active = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setStatusFilter(tab.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-[13px] font-bold transition-all cursor-pointer ${
                        active
                          ? 'bg-[#FEFDFA] text-[#1D1C27] shadow-2xs'
                          : 'text-[#4E4A40] hover:text-[#1D1C27]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-extrabold inline-flex items-center justify-center ${
                          active ? 'bg-[#6E582C] text-white' : 'bg-[#D5C8B0] text-[#4E4A40]'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                <TactileButton
                  variant="tactile-pill"
                  size="sm"
                  icon={<Plus className="size-4" />}
                  onClick={() => setFormModalOpen(true)}
                >
                  Thêm bản ghi mẫu
                </TactileButton>
                <TactileButton
                  variant={advSearchOpen ? 'warm-bronze' : 'tactile-pill'}
                  size="sm"
                  icon={<SlidersHorizontal className="size-4" />}
                  onClick={() => setAdvSearchOpen(!advSearchOpen)}
                >
                  Tìm kiếm nâng cao
                </TactileButton>
              </div>
            </div>

            {/* Inline Advanced Search Panel (DHTN V3 §14: NOT a popup, highlights active fields) */}
            {advSearchOpen && (
              <div className="p-4 rounded-2xl bg-[#FAF5EC] border-[1.5px] border-[#C9BBA0] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12.5px] font-extrabold text-[#1D1C27]">
                    Bộ lọc nâng cao tại chỗ (Các ô đang có giá trị lọc được tô nền kem ấm tự động)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setPlatformFilter('Tất cả');
                    }}
                    className="inline-flex items-center gap-1 text-[12px] font-bold text-[#6E582C] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="size-3.5" /> Đặt lại bộ lọc
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11.5px] font-bold text-[#4E4A40] mb-1">Nền tảng (Platform)</label>
                    <select
                      value={platformFilter}
                      onChange={(e) => setPlatformFilter(e.target.value)}
                      className={`w-full h-9 rounded-xl px-3 text-[13px] font-bold border ${
                        platformFilter !== 'Tất cả'
                          ? 'bg-[#EFE5D0] border-[#8B713E] text-[#1D1C27]'
                          : 'bg-[#FEFDFA] border-[#CFC4B0] text-[#4E4A40]'
                      }`}
                    >
                      <option>Tất cả</option>
                      <option>TikTok</option>
                      <option>Threads</option>
                      <option>YouTube</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-bold text-[#4E4A40] mb-1">Nguồn bằng chứng</label>
                    <select className="w-full h-9 rounded-xl px-3 text-[13px] font-bold bg-[#EFE5D0] border border-[#8B713E] text-[#1D1C27]">
                      <option>rea-eye + media_intel</option>
                      <option>Tất cả</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11.5px] font-bold text-[#4E4A40] mb-1">
                      Khoảng ngày thu thập (1 trường Từ ngày — Đến ngày theo chuẩn §14)
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        defaultValue="25/11/2026"
                        className="h-9 rounded-xl px-3 text-[13px] font-mono bg-[#EFE5D0] border border-[#8B713E] text-[#1D1C27]"
                      />
                      <input
                        type="text"
                        defaultValue="28/11/2026"
                        className="h-9 rounded-xl px-3 text-[13px] font-mono bg-[#EFE5D0] border border-[#8B713E] text-[#1D1C27]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Data Table + Detail Panel Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-8 rounded-[16px] border-[1.5px] border-[#CFC4B0] overflow-hidden bg-[#FEFDFA]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-[13px]">
                    <thead>
                      <tr className="bg-[#EAE1CE] border-b border-[#CFC4B0] text-[#1D1C27] font-extrabold">
                        <th className="py-3 px-3 w-12 text-center">STT</th>
                        <th className="py-3 px-3">Mã / Bản ghi</th>
                        <th className="py-3 px-3">Trích yếu nhiệm vụ</th>
                        <th className="py-3 px-3">Bằng chứng</th>
                        <th className="py-3 px-3">Trạng thái</th>
                        <th className="py-3 px-3 text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EAE4D7]">
                      {[
                        {
                          id: 'task-7711',
                          code: '771165477057',
                          title: 'Phân tích video KANS 377 #2 (Brand Black Friday)',
                          chip: '19/19 shots',
                          chipFull: true,
                          tone: 'success' as const,
                          statusLabel: 'Đã xác minh',
                        },
                        {
                          id: 'task-7712',
                          code: '771215862287',
                          title: 'Phân tích video KANS 377 #3 (Reviewer mặt mộc)',
                          chip: '13/13 shots',
                          chipFull: true,
                          tone: 'success' as const,
                          statusLabel: 'Đã xác minh',
                        },
                        {
                          id: 'task-7701',
                          code: '770131081272',
                          title: 'Probe luồng âm thanh KANS 377 #1 (74s)',
                          chip: '0/1 video',
                          chipFull: false,
                          tone: 'warning' as const,
                          statusLabel: 'Audio-only',
                        },
                        {
                          id: 'task-1042',
                          code: 'threads-2p-01',
                          title: 'Chuẩn bị đăng bài Threads @haodaojrk5',
                          chip: 'rev-4',
                          chipFull: false,
                          tone: 'approval' as const,
                          statusLabel: 'Chờ duyệt',
                        },
                        {
                          id: 'task-9901',
                          code: 'stt-sherpa-01',
                          title: 'Trích xuất phụ đề tự động Sherpa-ONNX',
                          chip: 'Model thiếu',
                          chipFull: false,
                          tone: 'blocked' as const,
                          statusLabel: 'Bị chặn',
                        },
                      ].map((row, idx) => {
                        const selected = selectedRowId === row.id;
                        return (
                          <tr
                            key={row.id}
                            onClick={() => setSelectedRowId(row.id)}
                            className={`transition-colors cursor-pointer ${
                              selected ? 'bg-[#EFE5D0]/75' : 'hover:bg-[#FAF5EC]'
                            }`}
                          >
                            <td className="py-3 px-3 text-center font-mono font-bold text-[#7C7465]">
                              {idx + 1}
                            </td>
                            <td className="py-3 px-3 font-mono font-bold text-[#1D1C27]">{row.code}</td>
                            <td className="py-3 px-3 font-bold text-[#1D1C27]">
                              <div className="flex items-center gap-2">
                                <span>{row.title}</span>
                              </div>
                            </td>
                            <td className="py-3 px-3">
                              <TactileMetaChip value={row.chip} highlight={row.chipFull} />
                            </td>
                            <td className="py-3 px-3">
                              <TactileSemanticBadge tone={row.tone}>{row.statusLabel}</TactileSemanticBadge>
                            </td>
                            <td className="py-3 px-3">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  className="p-1.5 rounded-lg text-[#6E582C] hover:bg-[#E8DFCE]"
                                  title="Xem chi tiết (Eye)"
                                >
                                  <Eye className="size-4" />
                                </button>
                                <button
                                  type="button"
                                  className="p-1.5 rounded-lg text-[#6E582C] hover:bg-[#E8DFCE]"
                                  title="Lịch sử xử lý (History)"
                                >
                                  <History className="size-4" />
                                </button>
                                <button
                                  type="button"
                                  className="p-1.5 rounded-lg text-[#8A1C1C] hover:bg-[#FCE6E6]"
                                  title="Xóa bản ghi (Trash2)"
                                >
                                  <Trash2 className="size-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Table Pagination Bar (DHTN V3 §12) */}
                <div className="px-4 py-2.5 bg-[#FAF5EC] border-t border-[#CFC4B0] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <span className="text-[#4E4A40] font-semibold">
                    Hiển thị <strong>5</strong> / 23 kết quả (Công thức STT: <code>(page - 1) * limit + idx + 1</code>)
                  </span>
                  <div className="flex items-center gap-1">
                    <span className="px-2.5 py-1 rounded-lg bg-[#1D1C27] text-white font-bold">1</span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#EAE1CE] text-[#4E4A40] font-bold">2</span>
                    <span className="px-2.5 py-1 rounded-lg bg-[#EAE1CE] text-[#4E4A40] font-bold">3</span>
                  </div>
                </div>
              </div>

              {/* Right 4 cols: Contextual Detail Inspector */}
              <div className="lg:col-span-4 space-y-3">
                <MiroEvidenceCard />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
         SCREEN D — TECHNICAL WORKSPACE (Focused Level: Workflow Canvas + Media Timeline)
         ==================================================================== */}
      {activeScreen === 'screen-d' && (
        <div className="space-y-4">
          {/* Focused Workspace Toolbar */}
          <div className="ds-tactile-card px-4 py-3 flex flex-wrap items-center justify-between gap-3 bg-[#FAF5EC]">
            <div className="flex items-center gap-3">
              <span className="px-2.5 py-1 rounded-lg bg-[#1D1C27] text-white text-[11px] font-mono font-bold">
                FOCUSED MODE · HIGH DENSITY
              </span>
              <h3 className="text-[16px] font-extrabold text-[#1D1C27]">
                Không gian Kỹ thuật: Giảm trang trí, giữ cấu trúc giấy ấm & kiểm soát trực tiếp
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <TactileButton
                variant={techSubMode === 'workflow' ? 'primary-ink' : 'tactile-pill'}
                size="xs"
                icon={<GitBranch className="size-3.5" />}
                onClick={() => setTechSubMode('workflow')}
              >
                1. Workflow Canvas & Live Browser
              </TactileButton>
              <TactileButton
                variant={techSubMode === 'media' ? 'primary-ink' : 'tactile-pill'}
                size="xs"
                icon={<Film className="size-3.5" />}
                onClick={() => setTechSubMode('media')}
              >
                2. Media Studio & Multi-Track Timeline
              </TactileButton>
            </div>
          </div>

          {techSubMode === 'workflow' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              {/* Main Workflow Graph Canvas on Tactile Graph Paper */}
              <div className="lg:col-span-8 space-y-4">
                <div className="ds-tactile-card p-5 ds-texture-graph bg-[#FAF5EC] space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[12px] font-mono font-bold text-[#6E582C]">
                      PIPELINE: autonomous_tiktok_research_v1 · Revision r4
                    </span>
                    <TactileSemanticBadge tone="info">Observe → Decide → Act → Verify</TactileSemanticBadge>
                  </div>

                  {/* Connected Workflow Nodes */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    {[
                      {
                        step: 'NODE 01 · OBSERVE',
                        title: 'Bridge Tab Lease',
                        detail: 'Profile 20 · #13029',
                        tone: 'success' as const,
                        badge: 'Verified',
                      },
                      {
                        step: 'NODE 02 · ACT',
                        title: 'Gateway Navigate',
                        detail: 'q=KANS+377 (Allowlist)',
                        tone: 'success' as const,
                        badge: '5/5 Records',
                      },
                      {
                        step: 'NODE 03 · MEDIA',
                        title: 'miro/media_intel',
                        detail: '2 Decomposed · 3 Probe',
                        tone: 'warning' as const,
                        badge: 'Partial L3',
                      },
                      {
                        step: 'NODE 04 · PUBLISH',
                        title: 'Write Adapter Gate',
                        detail: 'Fingerprint + Actor check',
                        tone: 'approval' as const,
                        badge: 'Hold Gate',
                      },
                    ].map((node) => (
                      <div
                        key={node.step}
                        className="rounded-[14px] bg-[#FEFDFA] border-[1.5px] border-[#B5A58B] shadow-[0_2px_0_#B5A58B] p-3 space-y-1.5"
                      >
                        <span className="text-[10px] font-mono font-bold text-[#7C7465] block">{node.step}</span>
                        <p className="text-[13.5px] font-extrabold text-[#1D1C27]">{node.title}</p>
                        <p className="text-[11.5px] font-mono text-[#4E4A40]">{node.detail}</p>
                        <div className="pt-1">
                          <TactileSemanticBadge tone={node.tone}>{node.badge}</TactileSemanticBadge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Live Takeover Frame */}
                <MiroLiveTakeoverFrame
                  humanControl={humanTakeover}
                  onToggleControl={() => setHumanTakeover(!humanTakeover)}
                />
              </div>

              {/* Right 4 cols: Technical Inspector & Execution Trace Logs */}
              <div className="lg:col-span-4 ds-tactile-card p-4 space-y-3 bg-[#FAF5EC]">
                <h4 className="text-[14px] font-extrabold text-[#1D1C27]">
                  Inspector & Nhật ký Thực thi (Execution Trace)
                </h4>
                <div className="rounded-xl bg-[#1D1C27] text-[#F1ECE0] p-3.5 font-mono text-[11.5px] space-y-1.5 leading-relaxed">
                  <div>
                    <span className="text-[#8EC9A3]">[14:02:11]</span> gateway.acquire_tab(profile=20) → OK
                  </div>
                  <div>
                    <span className="text-[#8EC9A3]">[14:02:14]</span> eye.collect(&quot;search-videos&quot;, want=5) → got=5
                  </div>
                  <div>
                    <span className="text-[#90B8DF]">[14:02:29]</span> media_intel.decompose(v2_106s.mp4) → 19 shots
                  </div>
                  <div>
                    <span className="text-[#90B8DF]">[14:02:41]</span> media_intel.decompose(v3_35s.mp4) → 13 shots
                  </div>
                  <div>
                    <span className="text-[#E2B86B]">[14:02:44]</span> stt.sherpa_onnx → BLOCKED (MODEL_MISSING)
                  </div>
                  <div>
                    <span className="text-[#D4B26A]">[14:02:45]</span> publisher.pre_post_gate → WAITING_APPROVAL
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Media Studio & Timeline Sub-view */
            <div className="ds-tactile-card p-5 space-y-4 bg-[#FAF5EC]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-[16px] font-extrabold text-[#1D1C27]">
                    Xưởng dựng Media (Timeline Track & Shot Breakdown — Video #2 KANS 377)
                  </h4>
                  <p className="text-[12px] text-[#4E4A40]">
                    19 shots · 106.0s · Giọng nữ 68.7% · Không tự gọi VLM trả phí khi chưa có approval
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <TactileMetaChip label="Timecode" value="00:14.20 / 01:46.00" highlight />
                  <TactileButton variant="warm-bronze" size="xs" icon={<Play className="size-3.5" />}>
                    Phát mẫu
                  </TactileButton>
                </div>
              </div>

              {/* Multi-track Timeline on Tactile Surface */}
              <div className="rounded-2xl bg-[#EAE1CE] border-[1.5px] border-[#B5A58B] p-4 space-y-2.5 font-mono text-[11.5px]">
                {/* Ruler */}
                <div className="flex justify-between text-[#7C7465] pb-1 border-b border-[#CFC4B0]">
                  <span>00:00</span>
                  <span>00:15</span>
                  <span>00:30</span>
                  <span>00:45</span>
                  <span>01:00</span>
                  <span>01:15</span>
                  <span>01:30</span>
                  <span>01:46</span>
                </div>

                {/* Track 1: Visual Shots */}
                <div className="flex items-center gap-2">
                  <span className="w-28 shrink-0 font-bold text-[#1D1C27]">VIDEO SHOTS</span>
                  <div className="flex-1 grid grid-cols-6 gap-1.5">
                    <div className="p-2 rounded-lg bg-[#F4D5DF] border border-[#D686A1] text-[#571A30] font-bold truncate">
                      S01: Black Friday Hook
                    </div>
                    <div className="p-2 rounded-lg bg-[#D6E7F5] border border-[#82B1D8] text-[#1B3F60] font-bold truncate">
                      S02–05: Combo 3 SP
                    </div>
                    <div className="p-2 rounded-lg bg-[#E2D8F3] border border-[#9E85D1] text-[#2E1D52] font-bold truncate">
                      S06–09: Texture Test
                    </div>
                    <div className="p-2 rounded-lg bg-[#D2E9DA] border border-[#7AB893] text-[#164228] font-bold truncate">
                      S10–13: Chứng nhận SGS
                    </div>
                    <div className="p-2 rounded-lg bg-[#EDE1C5] border border-[#C2AA78] text-[#473614] font-bold truncate">
                      S14–16: Đại sứ thương hiệu
                    </div>
                    <div className="p-2 rounded-lg bg-[#F7DEC9] border border-[#DF9B6C] text-[#5A2B0E] font-bold truncate">
                      S17–19: CTA Chốt đơn
                    </div>
                  </div>
                </div>

                {/* Track 2: Subtitle / Voice Track */}
                <div className="flex items-center gap-2">
                  <span className="w-28 shrink-0 font-bold text-[#1D1C27]">VOICE / SUBS</span>
                  <div className="flex-1 p-2 rounded-lg bg-[#FEFDFA] border border-[#CFC4B0] text-[#4E4A40] flex items-center justify-between">
                    <span>Giọng nữ chính (68.7% active) · Ngôn ngữ phát hiện: zh</span>
                    <TactileSemanticBadge tone="warning">Chờ duyệt STT / Dịch VI</TactileSemanticBadge>
                  </div>
                </div>

                {/* Track 3: Audio Waveform */}
                <div className="flex items-center gap-2">
                  <span className="w-28 shrink-0 font-bold text-[#1D1C27]">AUDIO STEMS</span>
                  <div className="flex-1 h-8 rounded-lg bg-[#FEFDFA] border border-[#CFC4B0] px-3 flex items-center gap-1">
                    {[40, 75, 55, 90, 65, 80, 45, 70, 95, 60, 50, 85, 70, 40, 60, 88, 72, 50, 65, 45].map(
                      (h, idx) => (
                        <span
                          key={idx}
                          style={{ height: `${h}%` }}
                          className="flex-1 rounded-full bg-[#8B713E]"
                        />
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Form Modal from Data Management Screen */}
      <TactileModal
        open={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        title="Tạo bản ghi kiểm thử (Design Preview)"
        quotaBadge="Fixture cách ly"
        size="sm"
        footer={
          <>
            <TactileButton variant="ghost" size="sm" onClick={() => setFormModalOpen(false)}>
              Đóng
            </TactileButton>
            <TactileButton variant="warm-bronze" size="sm" onClick={() => setFormModalOpen(false)}>
              Lưu bản ghi mẫu
            </TactileButton>
          </>
        }
      >
        <TactileFormField label="Tên nhiệm vụ mẫu" required>
          <TactileInput defaultValue="Kiểm tra luồng tìm kiếm TikTok Profile 20" />
        </TactileFormField>
      </TactileModal>
    </div>
  );
}
