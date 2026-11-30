export type ModuleColorId = 'blue' | 'lavender' | 'apricot' | 'sand' | 'mint' | 'pink';

export type ArtVariantId = 'tactile' | 'editorial' | 'refined';

export type ExpressionLevel = 'expressive' | 'balanced' | 'focused';

export type FontCandidateId =
  | 'be-vietnam-pro'
  | 'lexend'
  | 'plus-jakarta-sans'
  | 'nunito-sans'
  | 'manrope'
  | 'inter';

export interface ModuleColorRamp {
  id: ModuleColorId;
  name: string;
  viName: string;
  candidateDomain: string;
  roles: {
    subtle: string;
    surface: string;
    selected: string;
    accent: string;
    border: string;
    lip: string;
    ink: string;
    motif: string;
  };
}

export const MODULE_COLOR_RAMPS: Record<ModuleColorId, ModuleColorRamp> = {
  blue: {
    id: 'blue',
    name: 'Powder Blue',
    viName: 'Xanh phấn (Powder Blue)',
    candidateDomain: 'Browser Automation · Live Observation · Navigation',
    roles: {
      subtle: '#EDF4FA',
      surface: '#CCDFED',
      selected: '#B2D3EE',
      accent: '#3C7FB8',
      border: '#82B1D8',
      lip: '#699BC6',
      ink: '#1B3F60',
      motif: '#B8D5EC',
    },
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender',
    viName: 'Tím oải hương (Lavender)',
    candidateDomain: 'AI Workspace · Reasoning · Knowledge & Memory',
    roles: {
      subtle: '#F4F0FA',
      surface: '#DDD2ED',
      selected: '#CBB9EC',
      accent: '#6E4CB0',
      border: '#9E85D1',
      lip: '#8568C0',
      ink: '#2E1D52',
      motif: '#C9B8E8',
    },
  },
  apricot: {
    id: 'apricot',
    name: 'Apricot',
    viName: 'Cam mơ (Apricot)',
    candidateDomain: 'Workflows · Task Orchestration · Scheduling',
    roles: {
      subtle: '#FDF3EC',
      surface: '#F4D7C3',
      selected: '#F1C5A2',
      accent: '#C86728',
      border: '#DF9B6C',
      lip: '#C8804F',
      ink: '#5A2B0E',
      motif: '#EBC19F',
    },
  },
  sand: {
    id: 'sand',
    name: 'Warm Sand',
    viName: 'Cát ấm (Warm Sand)',
    candidateDomain: 'Internet Research · Evidence Corpus · Citations',
    roles: {
      subtle: '#FAF5E8',
      surface: '#E8DBBE',
      selected: '#DFCCA2',
      accent: '#8F6F2E',
      border: '#C2AA78',
      lip: '#AA8F5A',
      ink: '#473614',
      motif: '#D8C59B',
    },
  },
  mint: {
    id: 'mint',
    name: 'Soft Mint',
    viName: 'Xanh bạc hà (Soft Mint)',
    candidateDomain: 'Capability Readiness · Verification · Runtime Health',
    roles: {
      subtle: '#EEF7F1',
      surface: '#CBE3D3',
      selected: '#B2DABF',
      accent: '#2E7D4F',
      border: '#7AB893',
      lip: '#5D9E77',
      ink: '#164228',
      motif: '#B5D9C2',
    },
  },
  pink: {
    id: 'pink',
    name: 'Dusty Pink',
    viName: 'Hồng đất phấn (Dusty Pink)',
    candidateDomain: 'Media Studio · Video Intelligence · Publishing',
    roles: {
      subtle: '#FCF0F4',
      surface: '#F1D1DB',
      selected: '#EAB6C7',
      accent: '#B8436B',
      border: '#D686A1',
      lip: '#BF6B88',
      ink: '#571A30',
      motif: '#E6B5C6',
    },
  },
};

export interface NeutralTokenSpec {
  id: string;
  token: string;
  name: string;
  hex: string;
  role: string;
}

export const NEUTRAL_FOUNDATION_TOKENS: NeutralTokenSpec[] = [
  { id: 'page-paper', token: '--ds-paper-canvas', name: 'Page Paper', hex: '#F1ECE0', role: 'Nền trang tổng thể (Warm tactile canvas)' },
  { id: 'sidebar-paper', token: '--ds-paper-sidebar', name: 'Sidebar Paper', hex: '#F2EDE1', role: 'Bề mặt khay điều hướng bên trái' },
  { id: 'inset-surface', token: '--ds-paper-inset', name: 'Inset Surface', hex: '#EDE8DE', role: 'Vùng lõm nhẹ, nhóm bộ lọc, hộp tìm kiếm' },
  { id: 'section-tray', token: '--ds-paper-tray', name: 'Section Tray', hex: '#E4D8C1', role: 'Khay gom nhóm nội dung (Kế hoạch / Bộ sưu tập)' },
  { id: 'cream-card', token: '--ds-surface-cream', name: 'Cream Card', hex: '#FAF5EC', role: 'Bề mặt thẻ phụ hoặc hàng danh sách trong khay' },
  { id: 'clean-surface', token: '--ds-surface-clean', name: 'Clean Surface', hex: '#FEFDFA', role: 'Thẻ chính, ô nhập liệu, bảng dữ liệu độ tương phản cao' },
  { id: 'primary-ink', token: '--ds-ink-primary', name: 'Primary Ink', hex: '#1D1C27', role: 'Mực chính cho tiêu đề, số liệu lớn và nút CTA chính' },
  { id: 'warm-accent', token: '--ds-bronze-base', name: 'Warm Bronze Accent', hex: '#9B8043', role: 'Viền nhấn đặc trưng, nút hành động ấm, thanh tiến độ' },
];

export interface SemanticTokenSpec {
  id: string;
  label: string;
  viLabel: string;
  bg: string;
  fg: string;
  border: string;
  domainContractNote: string;
}

export const SEMANTIC_TOKENS: SemanticTokenSpec[] = [
  {
    id: 'success',
    label: 'Success / Verified',
    viLabel: 'Hoàn tất · Đã xác minh',
    bg: '#E3F3E8',
    fg: '#185C37',
    border: '#8EC9A3',
    domainContractNote: 'Chỉ hiển thị khi có Evidence / Receipt đọc lại thành công (REA-MẮT verified).',
  },
  {
    id: 'info',
    label: 'Info / Running',
    viLabel: 'Đang thực thi · Quan sát',
    bg: '#E4EFFA',
    fg: '#1E4E79',
    border: '#90B8DF',
    domainContractNote: 'Tiến trình đang chạy trong lease hợp lệ hoặc đang thu thập dữ liệu.',
  },
  {
    id: 'warning',
    label: 'Warning / Partial',
    viLabel: 'Cảnh báo · Đạt một phần',
    bg: '#FCF0D8',
    fg: '#7A4B0A',
    border: '#E2B86B',
    domainContractNote: 'Kết quả PARTIAL (ví dụ 2/5 video có hình, 3 audio-only) — không tự nâng thành hoàn tất.',
  },
  {
    id: 'error',
    label: 'Error / Failed',
    viLabel: 'Thất bại · Lỗi thực thi',
    bg: '#FCE6E6',
    fg: '#8A1C1C',
    border: '#E09494',
    domainContractNote: 'Lỗi xác định trước hoặc trong bước thực thi (FAILED_BEFORE_POST, TAB_UNKNOWN).',
  },
  {
    id: 'approval',
    label: 'Approval Required',
    viLabel: 'Chờ phê duyệt',
    bg: '#F7ECD5',
    fg: '#6B4D12',
    border: '#D4B26A',
    domainContractNote: 'Thao tác ghi (Post, Remake trả phí) dừng ở cổng chờ người dùng duyệt fingerprint + revision.',
  },
  {
    id: 'blocked',
    label: 'Blocked / Policy Denied',
    viLabel: 'Bị chặn · Từ chối quyền',
    bg: '#F3E5E8',
    fg: '#6E2334',
    border: '#CFA0AC',
    domainContractNote: 'Bị chặn bởi policy (BYPASS_DENIED, VLM denied, thiếu model STT) — không tự đi đường vòng.',
  },
  {
    id: 'unknown',
    label: 'Unknown / Unreconciled',
    viLabel: 'Chưa xác minh (UNKNOWN)',
    bg: '#EFECE6',
    fg: '#5C5549',
    border: '#B8AFA0',
    domainContractNote: 'Mất kết nối sau submit — giữ nguyên UNKNOWN chờ reconcile, cấm tự động replay.',
  },
  {
    id: 'neutral',
    label: 'Neutral / Queued',
    viLabel: 'Xếp hàng · Nháp',
    bg: '#EAE4D7',
    fg: '#4A453B',
    border: '#C7BDA9',
    domainContractNote: 'Trạng thái chờ chạy, đã dừng hoặc bản nháp dry-run.',
  },
];

export interface FontCandidateSpec {
  id: FontCandidateId;
  name: string;
  cssFamily: string;
  category: string;
  vietnameseSupport: string;
  aioSimilarityScore: string;
  notes: string;
}

export const FONT_CANDIDATES: FontCandidateSpec[] = [
  {
    id: 'be-vietnam-pro',
    name: 'Be Vietnam Pro',
    cssFamily: "'Be Vietnam Pro', sans-serif",
    category: 'Geometric Humanist (Thiết kế tối ưu gốc cho tiếng Việt)',
    vietnameseSupport: 'Xuất sắc (Dấu thanh cân đối ở cả 700/800 weight)',
    aioSimilarityScore: '9.5 / 10 (Rất gần độ mở chữ và nét đậm ấm của AIO English)',
    notes: 'Ứng viên đề xuất số 1 cho cả Display lẫn UI. Dấu tiếng Việt rõ, gọn, không bị dính khi đặt trong pill nhỏ.',
  },
  {
    id: 'plus-jakarta-sans',
    name: 'Plus Jakarta Sans',
    cssFamily: "'Plus Jakarta Sans', sans-serif",
    category: 'Modern Geometric Display & UI',
    vietnameseSupport: 'Rất tốt (Đầy đủ glyph tiếng Việt chuẩn)',
    aioSimilarityScore: '9.2 / 10 (Số liệu lớn 0%, 2.959 từ rất sắc nét và có cá tính)',
    notes: 'Rất hợp cho tiêu đề trang, metric cards và module cards mang hơi hướng editorial hiện đại.',
  },
  {
    id: 'lexend',
    name: 'Lexend',
    cssFamily: "'Lexend', sans-serif",
    category: 'Hyper-legible Rounded Geometric',
    vietnameseSupport: 'Tốt (Hỗ trợ đầy đủ tiếng Việt)',
    aioSimilarityScore: '9.0 / 10 (Độ tròn trịa gần với ứng dụng học tập AIO English)',
    notes: 'Độ mở chữ rộng, thân thiện. Tuy nhiên ở bảng kỹ thuật dày đặc (Focused mode) sẽ tốn diện tích ngang hơn.',
  },
  {
    id: 'nunito-sans',
    name: 'Nunito Sans',
    cssFamily: "'Nunito Sans', sans-serif",
    category: 'Balanced Rounded Sans',
    vietnameseSupport: 'Tốt',
    aioSimilarityScore: '8.6 / 10 (Mềm mại, ấm áp)',
    notes: 'Tạo cảm giác giấy vở ấm áp, nhưng cần kiểm soát để không bị quá hiền trong màn hình kỹ thuật.',
  },
  {
    id: 'manrope',
    name: 'Manrope',
    cssFamily: "'Manrope', sans-serif",
    category: 'Semi-condensed Technical Geometric',
    vietnameseSupport: 'Tốt',
    aioSimilarityScore: '8.2 / 10 (Gọn, hiện đại, chuẩn kỹ thuật)',
    notes: 'Hiển thị số liệu tabular-nums và bảng dữ liệu rất gọn. Lưu ý không sao chép scale 17px hành chính của DHTN V3.',
  },
  {
    id: 'inter',
    name: 'Inter',
    cssFamily: "'Inter', sans-serif",
    category: 'Neutral Neo-Grotesque UI',
    vietnameseSupport: 'Tốt',
    aioSimilarityScore: '7.0 / 10 (Trung tính, hơi thiên về SaaS tiêu chuẩn)',
    notes: 'Baseline đối조. Rất tốt cho vùng Focused (Log, Inspector, Table), nhưng dùng cho Heading sẽ thiếu chất AIO English.',
  },
];

export interface LabRuntimeConfig {
  artVariant: ArtVariantId;
  expressionLevel: ExpressionLevel;
  displayFont: FontCandidateId;
  uiFont: FontCandidateId;
  activeModuleAccent: ModuleColorId;
  pagePaperHex: string;
  cardRadiusPx: number;
  lipDepthPx: number;
  textureOpacity: number;
  washiTapeEnabled: boolean;
  fontScale: number;
}

export const DEFAULT_LAB_CONFIG: LabRuntimeConfig = {
  artVariant: 'tactile',
  expressionLevel: 'expressive',
  displayFont: 'be-vietnam-pro',
  uiFont: 'be-vietnam-pro',
  activeModuleAccent: 'lavender',
  pagePaperHex: '#F1ECE0',
  cardRadiusPx: 18,
  lipDepthPx: 3,
  textureOpacity: 0.38,
  washiTapeEnabled: true,
  fontScale: 1,
};
