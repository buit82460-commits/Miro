"use client";

import React, { useState } from 'react';
import {
  Check,
  Eye,
  Image as ImageIcon,
  Layers,
  Palette,
  RefreshCcw,
  Sliders,
  Sparkles,
  Type,
  Wand2,
} from 'lucide-react';
import {
  FONT_CANDIDATES,
  MODULE_COLOR_RAMPS,
  NEUTRAL_FOUNDATION_TOKENS,
  SEMANTIC_TOKENS,
  type ArtVariantId,
  type ExpressionLevel,
  type FontCandidateId,
  type ModuleColorId,
} from '../tokens/design-tokens';
import { useLabTokens } from '../tokens/LabTokenContext';
import {
  MIRO_ILLUSTRATION_SPECS,
  MiroModuleIllustration,
  MiroSidebarModuleBadge,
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

export type LabTabId = 'lab-01' | 'lab-02' | 'lab-03' | 'lab-04' | 'lab-05';

const AIO_REFERENCE_GALLERY = [
  {
    id: 'ref-01',
    src: '/design-system/references/aio-01-dashboard.png',
    title: 'AIO 01 — Dashboard & 7 Module Cards',
    observations: [
      '7 thẻ module màu pastel đầu trang (Xanh phấn, Tím oải hương, Cam mơ, Cát ấm, Xanh bạc hà, Hồng đất) có băng dính washi tape ở đỉnh và nền chấm bi mờ.',
      'Khay "Kế hoạch hôm nay." màu giấy cát (#E4D8C1) bọc các hàng thẻ trắng kem (#FAF5EC), dòng đang chọn có viền nâu đồng + nút pill nâu đậm "Tiếp theo".',
      'Khung "Lộ trình." bên phải kết hợp số phần trăm lớn (0%), thanh mốc kiểm tra và thẻ chương đang học nền nâu đậm.',
    ],
  },
  {
    id: 'ref-02',
    src: '/design-system/references/aio-02-typing-roadmap.png',
    title: 'AIO 02 — Học qua gõ câu & Lộ trình đề xuất',
    observations: [
      'Header banner theo màu module (Xanh phấn), có họa tiết ngôi sao 4 cánh chìm bên phải và các pill tính năng nhỏ bên dưới tiêu đề.',
      'Khay "Lộ trình đề xuất." dùng họa tiết giấy kẻ ô vuông (Graph paper grid) cực kỳ tinh tế làm nền cho 5 thẻ cấp độ A1–C1.',
      'Khay "Tình huống đời sống." xếp lưới 4 cột với icon minh họa nhiều lớp ở góc trái.',
    ],
  },
  {
    id: 'ref-03',
    src: '/design-system/references/aio-03-vocabulary-decks.png',
    title: 'AIO 03 — Từ vựng & Bộ từ đề xuất',
    observations: [
      'Khi chuyển sang mục "Từ vựng", cả nút active ở Sidebar lẫn Header Banner đều chuyển sang tông Tím Lavender đồng bộ.',
      'Thẻ "Bộ từ vựng của bạn" dùng nền kem cát ấm nổi bật hơn các thẻ trắng "Oxford 3000 / 5000" bên cạnh để phân biệt tài sản cá nhân.',
      'Nút "+ Tạo từ vựng" có viền đậm và gờ nổi vật lý (bottom lip shadow) rõ nét.',
    ],
  },
  {
    id: 'ref-04',
    src: '/design-system/references/aio-04-vocabulary-stats.png',
    title: 'AIO 04 — Kho từ vựng lặp lại ngắt quãng (Data Viz)',
    observations: [
      '3 thẻ thống kê lớn đặt trên nền giấy sáng: vòng tròn tiến độ 0%, biểu đồ cột 5 cấp độ màu nâu cát ấm với bo góc mềm.',
      'Thanh công cụ tìm kiếm và lọc phía dưới đặt trên nền giấy kẻ ô vuông (graph paper) tạo cảm giác sổ tay nghiên cứu.',
    ],
  },
  {
    id: 'ref-05',
    src: '/design-system/references/aio-05-spaced-repetition.png',
    title: 'AIO 05 — Bố cục cân bằng giữa Thống kê & Kho lưu trữ',
    observations: [
      'Chứng minh cách kết hợp biểu đồ dữ liệu (Data Visualization) với chất liệu giấy ấm mà không hề bị cảm giác SaaS lạnh lẽo.',
    ],
  },
  {
    id: 'ref-06',
    src: '/design-system/references/aio-06-modal-create.png',
    title: 'AIO 06 — Modal "Tạo từ vựng" (Overlay & Form Pattern)',
    observations: [
      'Hộp thoại bo góc lớn (24px), nền giấy kem ấm (#F3EDE0), làm mờ nền phía sau.',
      'Header có tiêu đề đậm + chip quota "✦ Còn 3/3 lượt hôm nay" + nút đóng [×] bo vuông mềm.',
      'Thanh chuyển chế độ dạng Segmented Pill: tab đang chọn ("✦ AI soạn giúp") dùng màu mực đen than (#1D1C27) chữ trắng rất tương phản.',
      'Các chip gợi ý ("Từ vựng du lịch", "Dán một đoạn báo") và nút CTA "✦ Soạn bộ từ" đều có gờ nổi tactile.',
    ],
  },
];

export function VisualFoundationLabView({
  initialLabTab = 'lab-01',
  onOpenReferenceScreen,
}: {
  initialLabTab?: LabTabId;
  onOpenReferenceScreen?: (screenId: string) => void;
}) {
  const { config, updateConfig, resetConfig } = useLabTokens();
  const [activeTab, setActiveTab] = useState<LabTabId>(initialLabTab);
  const [selectedRefIdx, setSelectedRefIdx] = useState(0);
  const [selectedModuleRamp, setSelectedModuleRamp] = useState<ModuleColorId>('lavender');
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [demoInputVal, setDemoInputVal] = useState('Nghiên cứu 5 video KANS 377 trên Profile 20');
  const [demoToastVariant, setDemoToastVariant] = useState<'success' | 'info' | 'warning' | 'error'>('success');
  const [demoFiles, setDemoFiles] = useState([
    { name: 'kans377_video2_shots.json', sizeLabel: '184 KB', ext: 'JSON' },
    { name: 'voiceover_draft_v2.mp3', sizeLabel: '3.4 MB', ext: 'MP3' },
  ]);

  const LAB_TABS: { id: LabTabId; code: string; label: string; desc: string }[] = [
    { id: 'lab-01', code: 'LAB 01', label: 'Visual Identity & Color Ramps', desc: '6 ảnh AIO gốc · 8-role Module Ramps · Neutral & Semantic' },
    { id: 'lab-02', code: 'LAB 02', label: 'Typography & Vietnamese Lab', desc: 'So sánh trực tiếp 6 Font thật · Scale · Tiếng Việt & Log' },
    { id: 'lab-03', code: 'LAB 03', label: 'Material, Depth & Illustrations', desc: '4 mức Depth · 6 Texture · 12 SVG Illustrations chuẩn Miro' },
    { id: 'lab-04', code: 'LAB 04', label: 'Interactive Components Lab', desc: 'Thử nghiệm trực tiếp States, Modal, Dropzone, Toast' },
    { id: 'lab-05', code: 'LAB 05', label: 'Composed Exploration (A / B / C)', desc: 'So sánh công bằng Tactile vs Editorial vs Refined' },
  ];

  return (
    <div className="space-y-6">
      {/* Live Runtime Token Controller Bar (Sticky so changes reflect simultaneously across previews) */}
      <div className="ds-section-tray p-4 border-2 border-[#B5A58B] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#1D1C27] text-[#FEFDFA] flex items-center justify-center">
              <Sliders className="size-4" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[15.5px] font-extrabold text-[#1D1C27]">
                  Bộ điều khiển Design Token Thời Gian Thực (Live Runtime Token Matrix)
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10.5px] font-extrabold bg-[#F7ECD5] text-[#6B4D12] border border-[#D4B26A]">
                  PROPOSED · THỬ NGHIỆM TRỰC TIẾP
                </span>
              </div>
              <p className="text-[12px] text-[#4E4A40]">
                Mọi thay đổi bên dưới cập nhật trực tiếp biến CSS gốc và phản ánh đồng thời lên tất cả Component & Màn hình mẫu.
              </p>
            </div>
          </div>

          <TactileButton
            variant="tactile-pill"
            size="xs"
            icon={<RefreshCcw className="size-3.5" />}
            onClick={resetConfig}
          >
            Đặt lại mặc định (Reset Lab)
          </TactileButton>
        </div>

        {/* Interactive Controls Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
          {/* 1. Art Variant */}
          <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-2.5">
            <label className="block text-[11px] font-extrabold uppercase text-[#7C7465]">
              1. Biến thể (Art Variant)
            </label>
            <select
              value={config.artVariant}
              onChange={(e) => updateConfig({ artVariant: e.target.value as ArtVariantId })}
              className="mt-1 w-full text-[12.5px] font-bold text-[#1D1C27] bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="tactile">Variant A — Tactile</option>
              <option value="editorial">Variant B — Editorial</option>
              <option value="refined">Variant C — Refined</option>
            </select>
          </div>

          {/* 2. Expression Level */}
          <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-2.5">
            <label className="block text-[11px] font-extrabold uppercase text-[#7C7465]">
              2. Mức biểu đạt
            </label>
            <select
              value={config.expressionLevel}
              onChange={(e) => updateConfig({ expressionLevel: e.target.value as ExpressionLevel })}
              className="mt-1 w-full text-[12.5px] font-bold text-[#1D1C27] bg-transparent focus:outline-none cursor-pointer"
            >
              <option value="expressive">Expressive (Dashboard)</option>
              <option value="balanced">Balanced (Tasks/Data)</option>
              <option value="focused">Focused (Canvas/Logs)</option>
            </select>
          </div>

          {/* 3. Font Family */}
          <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-2.5">
            <label className="block text-[11px] font-extrabold uppercase text-[#7C7465]">
              3. Font hiển thị & UI
            </label>
            <select
              value={config.displayFont}
              onChange={(e) =>
                updateConfig({
                  displayFont: e.target.value as FontCandidateId,
                  uiFont: e.target.value as FontCandidateId,
                })
              }
              className="mt-1 w-full text-[12.5px] font-bold text-[#1D1C27] bg-transparent focus:outline-none cursor-pointer"
            >
              {FONT_CANDIDATES.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          {/* 4. Module Color Identity */}
          <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-2.5">
            <label className="block text-[11px] font-extrabold uppercase text-[#7C7465]">
              4. Màu Module chủ đạo
            </label>
            <select
              value={config.activeModuleAccent}
              onChange={(e) => updateConfig({ activeModuleAccent: e.target.value as ModuleColorId })}
              className="mt-1 w-full text-[12.5px] font-bold text-[#1D1C27] bg-transparent focus:outline-none cursor-pointer"
            >
              {Object.values(MODULE_COLOR_RAMPS).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* 5. Card Border Radius & Lip Depth */}
          <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-2.5">
            <label className="block text-[11px] font-extrabold uppercase text-[#7C7465]">
              5. Bo góc ({config.cardRadiusPx}px) · Gờ ({config.lipDepthPx}px)
            </label>
            <div className="mt-1.5 flex items-center gap-2">
              <input
                type="range"
                min={10}
                max={26}
                step={2}
                value={config.cardRadiusPx}
                onChange={(e) => updateConfig({ cardRadiusPx: Number(e.target.value) })}
                className="w-full accent-[#6E582C] cursor-pointer"
                aria-label="Độ bo góc thẻ"
              />
              <input
                type="range"
                min={0}
                max={5}
                step={0.5}
                value={config.lipDepthPx}
                onChange={(e) => updateConfig({ lipDepthPx: Number(e.target.value) })}
                className="w-16 accent-[#1D1C27] cursor-pointer"
                aria-label="Độ dày gờ vật lý"
              />
            </div>
          </div>

          {/* 6. Texture & Washi Tape */}
          <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-2.5">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-extrabold uppercase text-[#7C7465]">
                6. Vân giấy ({Math.round(config.textureOpacity * 100)}%)
              </label>
              <button
                type="button"
                onClick={() => updateConfig({ washiTapeEnabled: !config.washiTapeEnabled })}
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded cursor-pointer ${
                  config.washiTapeEnabled ? 'bg-[#6E582C] text-white' : 'bg-[#EDE8DE] text-[#7C7465]'
                }`}
              >
                Washi: {config.washiTapeEnabled ? 'BẬT' : 'TẮT'}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={0.8}
              step={0.05}
              value={config.textureOpacity}
              onChange={(e) => updateConfig({ textureOpacity: Number(e.target.value) })}
              className="mt-1.5 w-full accent-[#6E582C] cursor-pointer"
              aria-label="Độ đậm vân giấy"
            />
          </div>
        </div>
      </div>

      {/* 5 Lab Sub-navigation Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5" role="tablist">
        {LAB_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`text-left p-3.5 rounded-[16px] border-[1.5px] transition-all cursor-pointer ${
                active
                  ? 'bg-[#1D1C27] text-[#FEFDFA] border-[#0B0A10] shadow-[0_3px_0_#0B0A10]'
                  : 'bg-[#FEFDFA] text-[#1D1C27] border-[#CFC4B0] hover:bg-[#FAF5EC]'
              }`}
            >
              <span
                className={`text-[10.5px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                  active ? 'bg-[#8B713E] text-white' : 'bg-[#EDE3CE] text-[#6E582C]'
                }`}
              >
                {t.code}
              </span>
              <p className="mt-2 text-[14px] font-extrabold leading-snug">{t.label}</p>
              <p className={`mt-0.5 text-[11.5px] leading-snug ${active ? 'text-[#D8CFC0]' : 'text-[#7C7465]'}`}>
                {t.desc}
              </p>
            </button>
          );
        })}
      </div>

      {/* ====================================================================
         LAB 01 — VISUAL IDENTITY, AIO REFERENCES & 8-ROLE MODULE COLOR RAMPS
         ==================================================================== */}
      {activeTab === 'lab-01' && (
        <div className="space-y-6">
          {/* Section A: Direct AIO English Original Reference Gallery & Deconstruction */}
          <div className="ds-tactile-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8B713E]">
                  PHÂN TÍCH TRỰC TIẾP ẢNH GỐC AIO ENGLISH (OBSERVATION vs PROPOSAL)
                </span>
                <h3 className="text-[19px] font-extrabold text-[#1D1C27]">
                  Bộ sưu tập 6 ảnh tham chiếu AIO English gốc & Giải phẫu Visual DNA
                </h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {AIO_REFERENCE_GALLERY.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedRefIdx(idx)}
                    className={`px-3 py-1.5 rounded-full text-[12px] font-bold border transition-all cursor-pointer ${
                      selectedRefIdx === idx
                        ? 'bg-[#1D1C27] text-white border-[#1D1C27]'
                        : 'bg-[#FAF5EC] text-[#4E4A40] border-[#CFC4B0] hover:bg-[#EDE3CE]'
                    }`}
                  >
                    Ảnh #{idx + 1}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7 rounded-[18px] overflow-hidden border-2 border-[#C9BBA0] bg-[#EAE1CE] shadow-md">
                <img
                  src={AIO_REFERENCE_GALLERY[selectedRefIdx].src}
                  alt={AIO_REFERENCE_GALLERY[selectedRefIdx].title}
                  className="w-full h-auto block"
                />
              </div>
              <div className="lg:col-span-5 space-y-3">
                <div className="p-4 rounded-[16px] bg-[#FAF5EC] border border-[#CFC4B0] space-y-2.5">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#E3F3E8] text-[#185C37]">
                    QUAN SÁT TRỰC TIẾP TỪ ẢNH GỐC #{selectedRefIdx + 1}
                  </span>
                  <h4 className="text-[16px] font-extrabold text-[#1D1C27]">
                    {AIO_REFERENCE_GALLERY[selectedRefIdx].title}
                  </h4>
                  <ul className="space-y-2 text-[13px] text-[#4E4A40] list-disc pl-4">
                    {AIO_REFERENCE_GALLERY[selectedRefIdx].observations.map((obs, i) => (
                      <li key={i}>{obs}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-[16px] bg-[#EFE5D0] border border-[#AD9056] space-y-2">
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#6E582C] text-white">
                    CHUYỂN HÓA SANG MIRO (DESIGN PROPOSAL)
                  </span>
                  <p className="text-[12.5px] text-[#473614] leading-relaxed">
                    Giữ nguyên <strong>ngôn ngữ bề mặt giấy ấm, băng dính washi, chấm bi/ô vuông kỹ thuật, gờ nổi vật lý và thẻ module đa sắc</strong>; thay thế hoàn toàn nội dung học tiếng Anh (IELTS, Oxford 3000, từ vựng) bằng các thực thể kỹ thuật của Miro (<strong>REA-MẮT Browser Eye, Plan-Act Loop, Media Timeline, Evidence Provenance, Write Approval Gate</strong>).
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section B: Module Color Ramps (8 Roles per Module Family) */}
          <div className="ds-tactile-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                  Hệ màu nhận diện Module (8 Vai trò Token cho mỗi dải màu — Không chỉ dùng 1 mã HEX)
                </h3>
                <p className="text-[13px] text-[#4E4A40]">
                  Bấm vào từng dải màu để kiểm tra 8 vai trò (Subtle, Surface, Selected, Accent, Border, Lip, Ink, Motif) và áp dụng thử lên Header/Card.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {Object.values(MODULE_COLOR_RAMPS).map((ramp) => (
                  <button
                    key={ramp.id}
                    type="button"
                    onClick={() => {
                      setSelectedModuleRamp(ramp.id);
                      updateConfig({ activeModuleAccent: ramp.id });
                    }}
                    style={{
                      backgroundColor: ramp.roles.surface,
                      borderColor: selectedModuleRamp === ramp.id ? ramp.roles.ink : ramp.roles.border,
                      color: ramp.roles.ink,
                    }}
                    className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-extrabold border-2 transition-transform cursor-pointer ${
                      selectedModuleRamp === ramp.id ? 'scale-105 shadow-sm' : 'opacity-85 hover:opacity-100'
                    }`}
                  >
                    {ramp.name}
                  </button>
                ))}
              </div>
            </div>

            {/* 8 Roles Swatch Strip for Selected Module */}
            {(() => {
              const ramp = MODULE_COLOR_RAMPS[selectedModuleRamp];
              const rolesList = [
                { key: 'subtle', label: '1. Subtle Fill', hex: ramp.roles.subtle, desc: 'Nền nhạt / hover nhẹ' },
                { key: 'surface', label: '2. Card Surface', hex: ramp.roles.surface, desc: 'Nền chính của thẻ Module & Banner' },
                { key: 'selected', label: '3. Selected State', hex: ramp.roles.selected, desc: 'Nền item Sidebar đang chọn' },
                { key: 'motif', label: '4. Decorative Motif', hex: ramp.roles.motif, desc: 'Họa tiết ngôi sao chìm / chấm bi' },
                { key: 'border', label: '5. Hairline Border', hex: ramp.roles.border, desc: 'Viền thẻ & màu băng dính Washi' },
                { key: 'lip', label: '6. Physical Lip', hex: ramp.roles.lip, desc: 'Gờ nổi vật lý dưới đáy thẻ (3px)' },
                { key: 'accent', label: '7. Active Accent', hex: ramp.roles.accent, desc: 'Điểm nhấn icon / viền focus' },
                { key: 'ink', label: '8. Module Ink', hex: ramp.roles.ink, desc: 'Mực chữ phụ đảm bảo tương phản WCAG' },
              ];
              return (
                <div className="space-y-3">
                  <div className="p-3 rounded-xl bg-[#FAF5EC] border border-[#CFC4B0] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[13.5px] font-extrabold text-[#1D1C27]">
                      Đang khảo sát: {ramp.viName}
                    </span>
                    <span className="text-[12.5px] font-semibold text-[#6E582C]">
                      Ứng viên nhóm năng lực: {ramp.candidateDomain} (Proposed)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
                    {rolesList.map((r) => (
                      <div
                        key={r.key}
                        className="rounded-[14px] border border-[#CFC4B0] bg-[#FEFDFA] overflow-hidden shadow-2xs flex flex-col"
                      >
                        <div
                          className="h-14 w-full border-b border-[#DED6C6] flex items-end justify-end p-1.5"
                          style={{ backgroundColor: r.hex }}
                        >
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[#FEFDFA]/90 text-[#1D1C27]">
                            {r.hex}
                          </span>
                        </div>
                        <div className="p-2.5 flex-1 flex flex-col justify-between">
                          <p className="text-[12px] font-extrabold text-[#1D1C27]">{r.label}</p>
                          <p className="text-[11px] text-[#7C7465] mt-0.5">{r.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Section C: Warm Neutral Foundation & Semantic Colors Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 ds-tactile-card p-5 space-y-3">
              <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                Dải màu Trung tính Giấy ấm (Warm Neutral Paper Palette)
              </h3>
              <p className="text-[12.5px] text-[#4E4A40]">
                Tuyệt đối không dùng trắng lạnh (#FFFFFF) kết hợp xám xanh (#F8FAFC) của SaaS template.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {NEUTRAL_FOUNDATION_TOKENS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      if (t.id === 'page-paper' || t.id === 'cream-card' || t.id === 'inset-surface') {
                        updateConfig({ pagePaperHex: t.hex });
                      }
                    }}
                    className="flex items-center gap-3 p-2.5 rounded-xl border border-[#CFC4B0] bg-[#FAF5EC] hover:border-[#8B713E] text-left cursor-pointer"
                  >
                    <span
                      className="w-10 h-10 rounded-lg border border-[#B5A58B] shrink-0 shadow-2xs"
                      style={{ backgroundColor: t.hex }}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[13px] font-extrabold text-[#1D1C27]">{t.name}</span>
                        <code className="text-[11px] font-mono text-[#6E582C]">{t.hex}</code>
                      </div>
                      <p className="text-[11px] text-[#7C7465] truncate">{t.role}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 ds-tactile-card p-5 space-y-3">
              <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                Hệ màu Ngữ nghĩa (Semantic Colors — Độc lập với Module Identity)
              </h3>
              <p className="text-[12.5px] text-[#4E4A40]">
                Áp dụng quy tắc DHTN V3 §5: Nền tint nhạt + chữ đậm tương phản cao + viền mảnh, khớp hợp đồng trạng thái Miro.
              </p>
              <div className="space-y-2">
                {SEMANTIC_TOKENS.map((sem) => (
                  <div
                    key={sem.id}
                    className="p-2.5 rounded-xl bg-[#FAF5EC] border border-[#DED6C6] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="flex items-center gap-2.5">
                      <TactileSemanticBadge tone={sem.id as any}>{sem.viLabel}</TactileSemanticBadge>
                      <span className="text-[11.5px] font-mono text-[#7C7465]">
                        {sem.bg} / {sem.fg}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-[#4E4A40] sm:text-right">{sem.domainContractNote}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
         LAB 02 — TYPOGRAPHY & VIETNAMESE DIACRITIC STRESS TEST
         ==================================================================== */}
      {activeTab === 'lab-02' && (
        <div className="space-y-6">
          <div className="ds-tactile-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8B713E]">
                  SO SÁNH FONT THỰC TẾ TRÊN TRÌNH DUYỆT (GOOGLE FONTS LOADED)
                </span>
                <h3 className="text-[19px] font-extrabold text-[#1D1C27]">
                  6 Ứng viên Font chữ trên cùng nội dung Tiếng Việt, Số liệu & Log kỹ thuật
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-bold text-[#4E4A40]">Đang kích hoạt toàn Lab:</span>
                <TactileMetaChip value={config.displayFont} highlight />
              </div>
            </div>

            {/* Font Selector Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {FONT_CANDIDATES.map((font) => {
                const isSelected = config.displayFont === font.id;
                return (
                  <div
                    key={font.id}
                    onClick={() => updateConfig({ displayFont: font.id, uiFont: font.id })}
                    style={{ fontFamily: font.cssFamily }}
                    className={`p-4 rounded-[18px] border-2 transition-all cursor-pointer flex flex-col justify-between ${
                      isSelected
                        ? 'bg-[#FAF5EC] border-[#1D1C27] shadow-[0_3px_0_#1D1C27]'
                        : 'bg-[#FEFDFA] border-[#CFC4B0] hover:border-[#8B713E]'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[16px] font-extrabold text-[#1D1C27]">{font.name}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[#EDE3CE] text-[#6E582C]">
                          {font.aioSimilarityScore}
                        </span>
                      </div>
                      <p className="text-[11.5px] text-[#7C7465] font-sans">{font.category}</p>

                      {/* Identical specimen block rendered in this exact font */}
                      <div className="mt-2 p-3 rounded-xl bg-[#F3EDE0] border border-[#DED6C6] space-y-1.5">
                        <div className="text-[22px] font-extrabold text-[#1D1C27] leading-tight">
                          Kế hoạch hôm nay. 2.959 từ
                        </div>
                        <div className="text-[13.5px] font-semibold text-[#4E4A40]">
                          Nghiên cứu 5 video KANS 377 & kiểm chứng bằng chứng REA-MẮT trên Profile 20.
                        </div>
                        <div className="text-[11.5px] text-[#6E582C] font-bold">
                          Dấu phức: ẫ ậ ắ ằ ẳ ẵ ặ ố ồ ổ ỗ ộ ứ ừ ử ữ ự · 0123456789
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-[#DED6C6] flex items-center justify-between text-[11.5px]">
                      <span className="text-[#4E4A40]">{font.vietnameseSupport}</span>
                      <span className="font-extrabold text-[#1D1C27]">
                        {isSelected ? '✓ Đang dùng' : 'Bấm để áp dụng →'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Full Scale & Context Specimen using Currently Active Font */}
          <div className="ds-tactile-card p-5 space-y-4">
            <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
              Thang chữ (Typography Scale) & Kiểm thử ngữ cảnh kỹ thuật trên Font đang chọn
            </h3>
            <div className="divide-y divide-[#DED6C6]">
              {[
                { role: 'Display Metric (42px / 800)', size: '42px', weight: 800, sample: '0% chặng đường · 2.959 bản ghi · 458 Passed' },
                { role: 'Page Heading (28px / 800)', size: '28px', weight: 800, sample: 'Bàn làm việc AI & Điều phối Tác vụ.' },
                { role: 'Section Tray Heading (21px / 800)', size: '21px', weight: 800, sample: 'Kế hoạch hôm nay. · Bộ năng lực đề xuất.' },
                { role: 'Card Heading (17.5px / 700)', size: '17.5px', weight: 700, sample: 'Phân tích đa phương thức KANS 377 · Bài hướng dẫn' },
                { role: 'Body Primary (15px / 400)', size: '15px', weight: 400, sample: 'Miro là không gian làm việc AI độc lập, local-first. Mọi thao tác trình duyệt đi qua Browser Gateway và Eye Collector để đảm bảo tính xác thực.' },
                { role: 'Metadata & Helper (12.5px / 600)', size: '12.5px', weight: 600, sample: '1.007 BÀI · PROFILE 20 · ~18 phút · sha256:8f9a10c4' },
              ].map((row) => (
                <div key={row.role} className="py-3.5 flex flex-col md:flex-row md:items-baseline gap-2 md:gap-6">
                  <div className="w-64 shrink-0">
                    <span className="text-[12px] font-mono font-bold text-[#6E582C]">{row.role}</span>
                  </div>
                  <div
                    style={{
                      fontFamily: 'var(--ds-font-display)',
                      fontSize: row.size,
                      fontWeight: row.weight,
                    }}
                    className="text-[#1D1C27] leading-snug"
                  >
                    {row.sample}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
         LAB 03 — MATERIAL, TACTILE DEPTH, TEXTURES & 12 CUSTOM ILLUSTRATIONS
         ==================================================================== */}
      {activeTab === 'lab-03' && (
        <div className="space-y-6">
          {/* 4 Depth Levels */}
          <div className="ds-tactile-card p-5 space-y-4">
            <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
              Hệ thống Chiều sâu Vật lý (4 Levels of Tactile Depth)
            </h3>
            <p className="text-[13px] text-[#4E4A40]">
              AIO English không dùng bóng mờ lớn kiểu Material Design cũ mà kết hợp <strong>viền 1.5px + gờ đáy đặc (bottom lip 2.5px–3px) + bóng tiếp xúc mềm</strong>.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-[18px] bg-[#FAF5EC] border border-[#DED6C6]">
                <span className="text-[11px] font-mono font-bold text-[#7C7465]">01 · FLAT PAPER</span>
                <h4 className="mt-1 text-[15px] font-extrabold text-[#1D1C27]">Bề mặt phẳng</h4>
                <p className="mt-1 text-[12px] text-[#4E4A40]">
                  Dùng cho hàng danh sách bên trong khay, ô bảng dữ liệu hoặc vùng thông tin phụ không cần nhấn.
                </p>
              </div>

              <div className="p-4 ds-inset-paper">
                <span className="text-[11px] font-mono font-bold text-[#7C7465]">02 · INSET TRAY</span>
                <h4 className="mt-1 text-[15px] font-extrabold text-[#1D1C27]">Bề mặt lõm (Inset)</h4>
                <p className="mt-1 text-[12px] text-[#4E4A40]">
                  Dùng cho rãnh chứa Segmented Tabs, khung canvas kỹ thuật, vùng code log hoặc khay chứa thẻ con.
                </p>
              </div>

              <div className="p-4 rounded-[18px] bg-[#FEFDFA] border border-[#CFC4B0] shadow-[var(--ds-shadow-raised)]">
                <span className="text-[11px] font-mono font-bold text-[#7C7465]">03 · SOFT RAISED</span>
                <h4 className="mt-1 text-[15px] font-extrabold text-[#1D1C27]">Nổi nhẹ (Soft Raised)</h4>
                <p className="mt-1 text-[12px] text-[#4E4A40]">
                  Dùng cho các panel thông tin trung tính ở chế độ Focused để giữ mật độ cao mà không rối mắt.
                </p>
              </div>

              <div className="p-4 ds-tactile-card ds-tactile-card-interactive">
                <span className="text-[11px] font-mono font-bold text-[#6E582C]">04 · TACTILE RAISED (CHUẨN AIO)</span>
                <h4 className="mt-1 text-[15px] font-extrabold text-[#1D1C27]">Gờ nổi vật lý (Tactile Lip)</h4>
                <p className="mt-1 text-[12px] text-[#4E4A40]">
                  Viền 1.5px + gờ đáy đặc {config.lipDepthPx}px. Rê chuột để cảm nhận độ nhấc (hover lift) và bấm để lún xuống.
                </p>
              </div>
            </div>
          </div>

          {/* 6 Texture Registry Specimens */}
          <div className="ds-tactile-card p-5 space-y-4">
            <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
              Danh mục Chất liệu & Họa tiết (Texture Registry — 6 loại có kiểm soát)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                {
                  name: '1. Graph Paper Grid (.ds-texture-graph)',
                  cls: 'ds-texture-graph bg-[#FAF5EC]',
                  use: 'Nền khay Lộ trình, Workflow Canvas, vùng Spaced Repetition.',
                  forbid: 'Cấm đặt dưới bảng chữ nhỏ dày đặc dưới 12px.',
                },
                {
                  name: '2. Dotted Card Matrix (.ds-texture-dots)',
                  cls: 'ds-texture-dots bg-[#D6E7F5]',
                  use: 'Nền của 7 thẻ Module đầu trang Dashboard.',
                  forbid: 'Không dùng trên toàn bộ nền trang chính.',
                },
                {
                  name: '3. Paper Grain (.ds-texture-grain)',
                  cls: 'ds-texture-grain bg-[#F1ECE0]',
                  use: 'Tạo độ ấm tự nhiên cho nền giấy tổng thể.',
                  forbid: 'Không tăng opacity vượt quá 50% gây nhiễu.',
                },
                {
                  name: '4. Hatch / Fiber Lines (.ds-texture-hatch)',
                  cls: 'ds-texture-hatch bg-[#EFE5D0]',
                  use: 'Nhấn mạnh vùng Blocked, Dry-run hoặc Sandbox cách ly.',
                  forbid: 'Không dùng cho thẻ nội dung đọc dài.',
                },
                {
                  name: '5. Washi Tape Motif (.ds-washi-tape)',
                  cls: 'bg-[#FAF5EC] relative pt-5',
                  isWashi: true,
                  use: 'Dán ở mép trên thẻ Module (Expressive) hoặc góc khay.',
                  forbid: 'Tắt hoàn toàn ở chế độ Focused (Logs/Code/Table).',
                },
                {
                  name: '6. Header Sparkle Motif',
                  cls: 'bg-[#DDD2ED] relative overflow-hidden',
                  isSparkle: true,
                  use: 'Họa tiết ngôi sao 4 cánh chìm bên phải Page Header Banner.',
                  forbid: 'Không đè lên nút hành động với độ tương phản cao.',
                },
              ].map((tex) => (
                <div key={tex.name} className="rounded-[16px] border border-[#CFC4B0] bg-[#FEFDFA] overflow-hidden">
                  <div className={`h-24 p-3 border-b border-[#DED6C6] flex items-center justify-center ${tex.cls}`}>
                    {tex.isWashi && (
                      <div className="ds-washi-tape absolute top-2 left-1/2 -translate-x-1/2 bg-[#DF9B6C]" />
                    )}
                    {tex.isSparkle && (
                      <span className="text-[36px] text-[#B8A4E0] select-none">✦ ✧</span>
                    )}
                    <span className="px-2.5 py-1 rounded-lg bg-[#FEFDFA]/90 border border-[#CFC4B0] text-[12px] font-bold text-[#1D1C27]">
                      Mẫu hiển thị thực tế
                    </span>
                  </div>
                  <div className="p-3.5 space-y-1 text-[12px]">
                    <p className="font-extrabold text-[#1D1C27] text-[13.5px]">{tex.name}</p>
                    <p className="text-[#185C37]">
                      <strong>Nên dùng:</strong> {tex.use}
                    </p>
                    <p className="text-[#8A1C1C]">
                      <strong>Cấm:</strong> {tex.forbid}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 12 Custom Multi-layer SVG Illustrations */}
          <div className="ds-tactile-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8B713E]">
                  CUSTOM LAYERED SVG ILLUSTRATIONS (KHÔNG PHẢI ICON LUCIDE PHÓNG TO)
                </span>
                <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
                  Bộ 12 Minh họa Chủ đề Miro & Biểu tượng Thu nhỏ (Module Card vs Sidebar Badge)
                </h3>
              </div>
              <TactileMetaChip label="Định dạng" value="Inline SVG · Đa lớp · Có bóng tiếp xúc" highlight />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {MIRO_ILLUSTRATION_SPECS.map((spec) => (
                <div key={spec.id} className="space-y-2">
                  <TactileModuleCard
                    topic={spec.id}
                    moduleColor={spec.moduleColor}
                    countBadge={spec.countBadge}
                    title={`${spec.viTitle}.`}
                    description={spec.description}
                  />
                  <div className="px-3 py-2 rounded-xl bg-[#FAF5EC] border border-[#DED6C6] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <MiroSidebarModuleBadge topic={spec.id} color={spec.moduleColor} />
                      <span className="text-[11.5px] font-bold text-[#4E4A40] truncate">
                        Icon Sidebar 28×28
                      </span>
                    </div>
                    <span className="text-[10.5px] font-mono text-[#7C7465] uppercase">{spec.moduleColor}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
         LAB 04 — INTERACTIVE COMPONENTS & STATES PLAYGROUND
         ==================================================================== */}
      {activeTab === 'lab-04' && (
        <div className="space-y-6">
          {/* Buttons Matrix */}
          <div className="ds-tactile-card p-5 space-y-4">
            <h3 className="text-[18px] font-extrabold text-[#1D1C27]">
              1. Tactile Buttons — Phân cấp Hành động, Kích thước & Trạng thái
            </h3>
            <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl bg-[#FAF5EC] border border-[#DED6C6]">
              <TactileButton variant="tactile-pill" icon={<Sparkles className="size-4 text-[#6E582C]" />}>
                + Tạo tác vụ (Tactile Pill)
              </TactileButton>
              <TactileButton variant="primary-ink" icon={<Wand2 className="size-4" />}>
                AI soạn giúp (Primary Ink)
              </TactileButton>
              <TactileButton variant="warm-bronze">
                Tiếp theo → (Warm Bronze)
              </TactileButton>
              <TactileButton variant="module-tint" moduleColor={config.activeModuleAccent}>
                Bắt đầu thực thi (Module Tint)
              </TactileButton>
              <TactileButton variant="ghost">
                Hủy thao tác (Ghost)
              </TactileButton>
              <TactileButton variant="destructive">
                Thu hồi quyền (Destructive)
              </TactileButton>
              <TactileButton variant="tactile-pill" loading>
                Đang xác minh…
              </TactileButton>
              <TactileButton variant="tactile-pill" disabled>
                Đã khóa (Disabled)
              </TactileButton>
            </div>
          </div>

          {/* Inputs, Modal & Toast Playground */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-6 ds-tactile-card p-5 space-y-4">
              <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                2. Form Fields, Clearable Input & Modal AIO English
              </h3>
              <TactileFormField
                label="Mục tiêu giao việc cho Miro"
                required
                hint="Ô đang có giá trị sẽ tự tô nền kem ấm nhẹ theo quy ước data-has-value."
              >
                <TactileInput
                  value={demoInputVal}
                  onChange={(e) => setDemoInputVal(e.target.value)}
                  clearable
                  onClear={() => setDemoInputVal('')}
                  placeholder="Nhập yêu cầu bằng ngôn ngữ tự nhiên…"
                />
              </TactileFormField>

              <TactileFormField
                label="Trường trạng thái lỗi (Inline Validation)"
                error="Chưa chọn Profile trình duyệt đã xác minh (bắt buộc Profile 20)."
              >
                <TactileInput hasError defaultValue="Profile chưa cấp phép" />
              </TactileFormField>

              <div className="pt-2 flex items-center gap-3">
                <TactileButton
                  variant="primary-ink"
                  icon={<Sparkles className="size-4" />}
                  onClick={() => setDemoModalOpen(true)}
                >
                  Mở Modal "Giao nhiệm vụ AI" (Chuẩn AIO Ảnh #6)
                </TactileButton>
              </div>
            </div>

            <div className="lg:col-span-6 ds-tactile-card p-5 space-y-4">
              <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
                3. Toast Kết quả Thao tác (4 Loại chuẩn DHTN V3 §17)
              </h3>
              <div className="flex flex-wrap gap-2">
                {(['success', 'info', 'warning', 'error'] as const).map((v) => (
                  <TactileButton
                    key={v}
                    variant={demoToastVariant === v ? 'warm-bronze' : 'tactile-pill'}
                    size="xs"
                    onClick={() => setDemoToastVariant(v)}
                  >
                    Thử Toast: {v.toUpperCase()}
                  </TactileButton>
                ))}
              </div>

              <div className="p-4 rounded-2xl bg-[#EAE1CE] border border-[#CFC4B0] flex items-center justify-center">
                {demoToastVariant === 'success' && (
                  <TactileToastCard
                    variant="success"
                    title="Xác minh kết nối Profile 20 thành công"
                    message="Instance inst-d01ea6bd đã gắn kết với phiên REA-MẮT."
                  />
                )}
                {demoToastVariant === 'info' && (
                  <TactileToastCard
                    variant="info"
                    title="Đang phân tích cấu trúc 5 video KANS 377"
                    message="Đã hoàn tất cắt cảnh 2 video có hình (32 shots)."
                  />
                )}
                {demoToastVariant === 'warning' && (
                  <TactileToastCard
                    variant="warning"
                    title="Chưa trích xuất được lời thoại STT"
                    message="Model Sherpa-ONNX chưa được cài đặt; giữ kết quả ở mức PARTIAL."
                  />
                )}
                {demoToastVariant === 'error' && (
                  <TactileToastCard
                    variant="error"
                    title="Chưa thực thi được lệnh đăng bài"
                    message="Thiếu chữ ký phê duyệt (APPROVAL_REQUIRED) cho revision r4."
                  />
                )}
              </div>
            </div>
          </div>

          {/* File Uploader Dropzone + List */}
          <div className="ds-tactile-card p-5 space-y-4">
            <h3 className="text-[17px] font-extrabold text-[#1D1C27]">
              4. Bộ tải tệp đính kèm 2 Trục (Dropzone kéo-thả thật + Danh sách chip dung lượng)
            </h3>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-7">
                <TactileDropzone
                  onFilesAdded={(added) =>
                    setDemoFiles((prev) => [...prev, ...added])
                  }
                />
              </div>
              <div className="lg:col-span-5 space-y-2">
                <p className="text-[13px] font-extrabold text-[#1D1C27]">
                  Tệp đã chọn ({demoFiles.length})
                </p>
                {demoFiles.map((f, i) => (
                  <div
                    key={`${f.name}-${i}`}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#FAF5EC] border border-[#CFC4B0]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="px-2 py-0.5 rounded-md bg-[#6E582C] text-white text-[10.5px] font-extrabold">
                        {f.ext}
                      </span>
                      <span className="text-[13px] font-bold text-[#1D1C27] truncate">{f.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[12px] font-mono text-[#7C7465]">{f.sizeLabel}</span>
                      <button
                        type="button"
                        onClick={() => setDemoFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-[#8A1C1C] hover:bg-[#FCE6E6] p-1 rounded cursor-pointer"
                        aria-label="Xóa tệp"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
         LAB 05 — COMPOSED EXPLORATION (VARIANT A vs B vs C)
         ==================================================================== */}
      {activeTab === 'lab-05' && (
        <div className="space-y-6">
          <div className="ds-tactile-card p-5 space-y-4">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#8B713E]">
                SO SÁNH CÔNG BẰNG TRÊN CÙNG NỘI DUNG & CẤU TRÚC
              </span>
              <h3 className="text-[19px] font-extrabold text-[#1D1C27]">
                Ba Biến thể cùng Ngôn ngữ AIO English: Tactile (A) · Editorial (B) · Refined (C)
              </h3>
              <p className="text-[13px] text-[#4E4A40]">
                Cả 3 phương án đều giữ nền giấy ấm và bản sắc Miro (không biến Variant C thành SaaS trắng xám). Bấm chọn để áp dụng lên toàn bộ Hub và mở Màn hình mẫu để nghiệm thu.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {[
                {
                  id: 'tactile' as ArtVariantId,
                  badge: 'VARIANT A — TACTILE (ĐỀ XUẤT GỐC AIO)',
                  title: 'Đậm chất liệu giấy, băng dính Washi & gờ nổi 3px',
                  lip: 3,
                  tex: 0.42,
                  washi: true,
                  radius: 18,
                  highlights: [
                    'Gờ nổi đáy thẻ 3px rõ nét, cảm giác bấm cơ học.',
                    'Hiển thị băng dính washi tape và nền chấm bi / giấy kẻ ô vuông.',
                    'Phù hợp nhất cho Dashboard, Khám phá năng lực và Quản lý dự án.',
                  ],
                },
                {
                  id: 'editorial' as ArtVariantId,
                  badge: 'VARIANT B — EDITORIAL',
                  title: 'Nhấn mạnh phân cấp Typography, bố cục tạp chí & độ tương phản mực',
                  lip: 2,
                  tex: 0.22,
                  washi: true,
                  radius: 14,
                  highlights: [
                    'Giảm nhẹ độ dày gờ đáy xuống 2px, bo góc gọn 14px.',
                    'Tăng độ sắc nét của tiêu đề lớn và đường kẻ phân mục kiểu sổ tay biên tập.',
                    'Phù hợp nhất cho Nghiên cứu Internet, Báo cáo tín hiệu và Kho tri thức.',
                  ],
                },
                {
                  id: 'refined' as ArtVariantId,
                  badge: 'VARIANT C — REFINED WORKSPACE',
                  title: 'Tiết chế trang trí, tối ưu mật độ thông tin kỹ thuật lâu dài',
                  lip: 1.5,
                  tex: 0.14,
                  washi: false,
                  radius: 12,
                  highlights: [
                    'Tắt băng dính washi, giữ gờ đáy tinh tế 1.5px và màu giấy ấm dịu.',
                    'Tối đa hóa diện tích đọc cho Bảng dữ liệu lớn, Timeline dựng video và Log.',
                    'Vẫn giữ trọn vẹn bản sắc giấy ấm + mực than + điểm nhấn màu đồng của Miro.',
                  ],
                },
              ].map((v) => {
                const active = config.artVariant === v.id;
                return (
                  <div
                    key={v.id}
                    className={`rounded-[20px] p-5 border-2 flex flex-col justify-between transition-all ${
                      active
                        ? 'bg-[#EFE5D0] border-[#1D1C27] shadow-[0_4px_0_#1D1C27]'
                        : 'bg-[#FEFDFA] border-[#CFC4B0]'
                    }`}
                  >
                    <div className="space-y-3">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#1D1C27] text-white">
                        {v.badge}
                      </span>
                      <h4 className="text-[16.5px] font-extrabold text-[#1D1C27]">{v.title}</h4>
                      <ul className="space-y-1.5 text-[12.5px] text-[#4E4A40] list-disc pl-4">
                        {v.highlights.map((h, i) => (
                          <li key={i}>{h}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 pt-3 border-t border-[#CFC4B0] flex items-center justify-between gap-2">
                      <TactileButton
                        variant={active ? 'primary-ink' : 'tactile-pill'}
                        size="sm"
                        onClick={() =>
                          updateConfig({
                            artVariant: v.id,
                            lipDepthPx: v.lip,
                            textureOpacity: v.tex,
                            washiTapeEnabled: v.washi,
                            cardRadiusPx: v.radius,
                          })
                        }
                      >
                        {active ? '✓ Đang kích hoạt' : 'Áp dụng phương án này'}
                      </TactileButton>
                      {onOpenReferenceScreen && (
                        <TactileButton
                          variant="ghost"
                          size="xs"
                          onClick={() => {
                            updateConfig({
                              artVariant: v.id,
                              lipDepthPx: v.lip,
                              textureOpacity: v.tex,
                              washiTapeEnabled: v.washi,
                              cardRadiusPx: v.radius,
                            });
                            onOpenReferenceScreen('screen-a');
                          }}
                        >
                          Xem trên màn mẫu →
                        </TactileButton>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Modal Demo (Matches AIO English Image #6 "Tạo từ vựng") */}
      <TactileModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        title="Giao nhiệm vụ cho Miro"
        quotaBadge="Ngân sách: 12/15 lượt LLM"
        size="md"
        footer={
          <>
            <div className="flex items-center gap-2 text-[12.5px] font-bold text-[#4E4A40]">
              <span>Chế độ thực thi:</span>
              <select className="px-3 py-1.5 rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] text-[#1D1C27] font-bold">
                <option>Tự động (Qua Gateway)</option>
                <option>Dry-run (Chỉ lập kế hoạch)</option>
              </select>
            </div>
            <TactileButton
              variant="tactile-pill"
              icon={<Sparkles className="size-4 text-[#6E582C]" />}
              onClick={() => setDemoModalOpen(false)}
            >
              ✦ Khởi tạo kế hoạch
            </TactileButton>
          </>
        }
      >
        {/* Segmented Mode Bar (Dark charcoal active pill like AIO English "AI soạn giúp") */}
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#E5DEC9] border border-[#CFC4B0]">
          <button
            type="button"
            className="px-3.5 py-1.5 rounded-xl bg-[#1D1C27] text-white text-[12.5px] font-extrabold flex items-center gap-1.5 shadow-2xs"
          >
            <Sparkles className="size-3.5" />
            <span>AI lập kế hoạch</span>
          </button>
          <button
            type="button"
            className="px-3.5 py-1.5 rounded-xl text-[#4E4A40] hover:text-[#1D1C27] text-[12.5px] font-bold"
          >
            ✎ Chạy theo Workflow mẫu
          </button>
          <button
            type="button"
            className="px-3.5 py-1.5 rounded-xl text-[#4E4A40] hover:text-[#1D1C27] text-[12.5px] font-bold"
          >
            ⇪ Nhập từ Manifest JSON
          </button>
        </div>

        {/* White Rounded Textarea Box with inner footer */}
        <div className="rounded-[18px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 space-y-4">
          <textarea
            rows={4}
            defaultValue={demoInputVal}
            placeholder="Gõ mục tiêu công việc, dán URL video TikTok/Threads, hoặc kéo thả tệp kịch bản vào đây…"
            className="w-full bg-transparent text-[14px] text-[#1D1C27] placeholder:text-[#9E9585] focus:outline-none resize-none"
          />
          <div className="flex items-center justify-between text-[12px] text-[#7C7465] pt-2 border-t border-[#EFECE6]">
            <span className="font-bold text-[#4E4A40] flex items-center gap-1.5">
              <ImageIcon className="size-4" /> + Đính kèm tư liệu / manifest
            </span>
            <span className="font-mono">48 / 3.000</span>
          </div>
        </div>

        {/* Quick Preset Tactile Chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-[#EFE6D1] border border-[#C9BBA0] text-[12px] font-bold text-[#1D1C27]">
            Nghiên cứu 5 video KANS 377
          </span>
          <span className="px-3 py-1.5 rounded-full bg-[#EFE6D1] border border-[#C9BBA0] text-[12px] font-bold text-[#1D1C27]">
            Kiểm tra tài khoản Profile 20
          </span>
          <span className="px-3 py-1.5 rounded-full bg-[#EFE6D1] border border-[#C9BBA0] text-[12px] font-bold text-[#1D1C27]">
            Phân tích shot video có sẵn
          </span>
        </div>
      </TactileModal>
    </div>
  );
}
