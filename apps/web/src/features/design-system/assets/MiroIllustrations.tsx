"use client";

import React from 'react';
import type { ModuleColorId } from '../tokens/design-tokens';

export type MiroIllustrationTopic =
  | 'ai-workspace'
  | 'workflow'
  | 'browser'
  | 'desktop'
  | 'research'
  | 'media-studio'
  | 'automation'
  | 'knowledge'
  | 'resource-library'
  | 'publishing'
  | 'runtime'
  | 'system-management';

export interface IllustrationSpec {
  id: MiroIllustrationTopic;
  title: string;
  viTitle: string;
  moduleColor: ModuleColorId;
  countBadge: string;
  description: string;
  objectComposition: string;
}

export const MIRO_ILLUSTRATION_SPECS: IllustrationSpec[] = [
  {
    id: 'ai-workspace',
    title: 'AI Workspace',
    viTitle: 'Bàn làm việc AI',
    moduleColor: 'lavender',
    countBadge: 'HỘI THOẠI & PLAN',
    description: 'Giao việc tự nhiên, lập kế hoạch đa bước và kiểm chứng kết quả.',
    objectComposition: 'Sổ tay kế hoạch mở nghiêng + thẻ lệnh nổi + bút mực tím & huy hiệu tia sáng',
  },
  {
    id: 'browser',
    title: 'Browser Eye',
    viTitle: 'Trình duyệt & REA-MẮT',
    moduleColor: 'blue',
    countBadge: 'PROFILE 20 · LIVE',
    description: 'Quan sát DOM qua Eye Collector và điều hướng an toàn qua Gateway.',
    objectComposition: 'Khung cửa sổ trình duyệt xoay nhẹ + phím bấm vật lý [A] [S] [↵] + kính ngắm REA',
  },
  {
    id: 'workflow',
    title: 'Workflows',
    viTitle: 'Luồng quy trình',
    moduleColor: 'apricot',
    countBadge: '14 NODES CHUẨN',
    description: 'Sơ đồ thực thi có tham số, cổng duyệt và phục hồi trạng thái.',
    objectComposition: 'Tờ bìa kẹp checklist 3 bước + thẻ node nối dây + bút chì cam đánh dấu hoàn tất',
  },
  {
    id: 'research',
    title: 'Internet Research',
    viTitle: 'Nghiên cứu & Tín hiệu',
    moduleColor: 'sand',
    countBadge: 'ĐỐI CHIẾU NGUỒN',
    description: 'Thu thập tín hiệu đa kênh, phân cụm ngữ nghĩa và kiểm tra phản chứng.',
    objectComposition: 'Cuốn sổ tra cứu mở đôi + ruy-băng đánh dấu đỏ + thẻ trích dẫn nguồn',
  },
  {
    id: 'media-studio',
    title: 'Media Studio',
    viTitle: 'Xưởng dựng Media',
    moduleColor: 'pink',
    countBadge: 'TIMELINE & DUB',
    description: 'Cắt cảnh, dịch phụ đề, lồng tiếng và kiểm tra khung hình.',
    objectComposition: 'Thước phim clapperboard nghiêng + nút Play nổi + tấm vé timecode cắt răng cưa',
  },
  {
    id: 'runtime',
    title: 'Capability & Runtime',
    viTitle: 'Năng lực & Cầu nối',
    moduleColor: 'mint',
    countBadge: '45 CAPABILITIES',
    description: 'Giám sát Bridge, kiểm tra sẵn sàng (Doctor) và bản đồ năng lực.',
    objectComposition: 'Bản đồ gấp 3 nếp + đường chấm định tuyến + ghim định vị trạng thái xanh',
  },
  {
    id: 'desktop',
    title: 'Desktop Control',
    viTitle: 'Điều khiển Desktop',
    moduleColor: 'blue',
    countBadge: 'WIN32 · LEASE',
    description: 'Tương tác cửa sổ ứng dụng máy tính có khóa phiên và bàn giao người dùng.',
    objectComposition: 'Màn hình máy tính lớp giấy + con trỏ vật lý + thẻ khóa phiên (Lease Tag)',
  },
  {
    id: 'automation',
    title: 'Schedules & Tasks',
    viTitle: 'Lịch trình & Tác vụ',
    moduleColor: 'apricot',
    countBadge: 'CRON · WATCHDOG',
    description: 'Chạy tự động theo khung giờ, chống trùng lặp và tự dừng khi mất kết nối.',
    objectComposition: 'Đồng hồ để bàn giấy ấm + thẻ lịch ghim băng dính + huy hiệu hoàn thành',
  },
  {
    id: 'knowledge',
    title: 'Experience Memory',
    viTitle: 'Tri thức & Kinh nghiệm',
    moduleColor: 'lavender',
    countBadge: '5 TẦNG TRI THỨC',
    description: 'Lưu trữ bài học từ thực thi, mẫu prompt và kỹ năng đã kiểm chứng.',
    objectComposition: 'Hai cuốn sổ đóng gáy xếp chồng + ngôi sao đánh dấu + thẻ ghi chú kẹp giấy',
  },
  {
    id: 'resource-library',
    title: 'Resource Library',
    viTitle: 'Kho tài nguyên',
    moduleColor: 'sand',
    countBadge: 'SHA-256 DEDUPE',
    description: 'Quản lý tệp video, âm thanh, kịch bản và phiên bản xuất bản.',
    objectComposition: 'Hộp hồ sơ lưu trữ + các tập tài liệu phân màu + nhãn mã băm SHA',
  },
  {
    id: 'publishing',
    title: 'Safe Publishing',
    viTitle: 'Xuất bản an toàn',
    moduleColor: 'pink',
    countBadge: 'JOURNAL · VERIFY',
    description: 'Đăng bài đa nền tảng với cổng duyệt fingerprint và đối soát biên nhận.',
    objectComposition: 'Phong bì đóng dấu xác nhận + máy bay giấy nổi + thẻ biên nhận đã ghim',
  },
  {
    id: 'system-management',
    title: 'System Governance',
    viTitle: 'Quản trị hệ thống',
    moduleColor: 'mint',
    countBadge: 'GATEWAY · POLICY',
    description: 'Cấu hình AI Provider, hạn mức ngân sách và kiểm toán bảo mật.',
    objectComposition: 'Bảng công tắc vật lý + khiên chứng thực + thước đo ngân sách',
  },
];

/**
 * Custom Layered Flat SVG Illustrations inspired directly by AIO English's
 * multi-layered paper/stationery object compositions (angled cards, contact shadows,
 * tactile keys, ribbon bookmarks, film strips, folded maps).
 */
export function MiroModuleIllustration({
  topic,
  className = 'w-28 h-24',
}: {
  topic: MiroIllustrationTopic;
  className?: string;
}) {
  switch (topic) {
    case 'browser':
      // Inspired by AIO English "Gõ câu": angled browser strip + tactile physical keycaps [A][S][↵]
      return (
        <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
          {/* Contact shadow */}
          <ellipse cx="70" cy="88" rx="48" ry="6" fill="#1B3F60" fillOpacity="0.1" />
          {/* Tilted Browser Window Strip */}
          <g transform="rotate(-7 62 36)">
            <rect x="20" y="14" width="84" height="36" rx="7" fill="#FEFDFA" stroke="#699BC6" strokeWidth="1.5" />
            <rect x="20" y="14" width="84" height="11" rx="5" fill="#B2D3EE" />
            <circle cx="28" cy="19.5" r="2" fill="#3C7FB8" />
            <circle cx="35" cy="19.5" r="2" fill="#699BC6" />
            {/* Address bar blocks */}
            <rect x="28" y="31" width="14" height="8" rx="2" fill="#2A5C8A" />
            <rect x="46" y="31" width="14" height="8" rx="2" fill="#2A5C8A" />
            <rect x="64" y="31" width="14" height="8" rx="2" fill="#2A5C8A" />
            <rect x="82" y="31" width="12" height="8" rx="2" fill="#9BC2E2" />
          </g>
          {/* Physical Tactile Keycap 1: [A] */}
          <g transform="translate(22, 56)">
            <rect x="0" y="3" width="24" height="24" rx="5" fill="#7FAFD6" />
            <rect x="0" y="0" width="24" height="24" rx="5" fill="#FEFDFA" stroke="#82B1D8" strokeWidth="1.2" />
            <text x="12" y="16" textAnchor="middle" fill="#1B3F60" fontSize="11" fontWeight="700" fontFamily="sans-serif">
              R
            </text>
          </g>
          {/* Physical Tactile Keycap 2: [E] */}
          <g transform="translate(51, 56)">
            <rect x="0" y="3" width="24" height="24" rx="5" fill="#7FAFD6" />
            <rect x="0" y="0" width="24" height="24" rx="5" fill="#FEFDFA" stroke="#82B1D8" strokeWidth="1.2" />
            <text x="12" y="16" textAnchor="middle" fill="#1B3F60" fontSize="11" fontWeight="700" fontFamily="sans-serif">
              E
            </text>
          </g>
          {/* Physical Tactile Return Keycap: [↵] in Warm Gold */}
          <g transform="translate(80, 56)">
            <rect x="0" y="3" width="36" height="24" rx="5" fill="#B5892E" />
            <rect x="0" y="0" width="36" height="24" rx="5" fill="#F6D365" stroke="#C59B38" strokeWidth="1.2" />
            <path d="M24 8V14H13M13 14L16.5 10.5M13 14L16.5 17.5" stroke="#473614" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </svg>
      );

    case 'ai-workspace':
    case 'knowledge':
      // Inspired by AIO English "Từ vựng": overlapping angled flashcard/notebook sheets + bookmark star
      return (
        <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="72" cy="88" rx="44" ry="6" fill="#2E1D52" fillOpacity="0.1" />
          {/* Back Warm Folder Card */}
          <g transform="rotate(-14 58 50)">
            <rect x="34" y="18" width="46" height="60" rx="7" fill="#E8B878" stroke="#C99650" strokeWidth="1.2" />
            <rect x="42" y="28" width="28" height="4" rx="2" fill="#FEFDFA" fillOpacity="0.7" />
          </g>
          {/* Front Crisp Paper Card */}
          <g transform="rotate(6 78 52)">
            <rect x="50" y="20" width="50" height="64" rx="7" fill="#FEFDFA" stroke="#9E85D1" strokeWidth="1.5" />
            {/* Purple Header Badge */}
            <rect x="58" y="29" width="22" height="12" rx="3" fill="#8C6FD1" />
            <path d="M66 35L68 33L70 35L68 37Z" fill="#F6D365" />
            {/* Content lines */}
            <rect x="58" y="47" width="34" height="4.5" rx="2.2" fill="#B8A9D9" />
            <rect x="58" y="56" width="28" height="4.5" rx="2.2" fill="#D2C8E8" />
            <rect x="58" y="65" width="20" height="4.5" rx="2.2" fill="#E2DCF2" />
          </g>
          {/* Floating Sparkle Tag */}
          <circle cx="104" cy="28" r="10" fill="#F6D365" stroke="#C59B38" strokeWidth="1.2" />
          <path d="M104 22L105.6 26.4L110 28L105.6 29.6L104 34L102.4 29.6L98 28L102.4 26.4Z" fill="#473614" />
        </svg>
      );

    case 'workflow':
    case 'automation':
      // Inspired by AIO English "Ngữ pháp": angled checklist paper + green check + orange blocks + pencil
      return (
        <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="70" cy="89" rx="46" ry="6" fill="#5A2B0E" fillOpacity="0.1" />
          <g transform="rotate(-5 66 50)">
            {/* Paper Sheet */}
            <rect x="34" y="14" width="60" height="72" rx="7" fill="#FEFDFA" stroke="#DF9B6C" strokeWidth="1.5" />
            {/* Top Binding Holes */}
            <circle cx="46" cy="21" r="2.2" fill="#F4D7C3" />
            <circle cx="64" cy="21" r="2.2" fill="#F4D7C3" />
            <circle cx="82" cy="21" r="2.2" fill="#F4D7C3" />
            {/* Row 1: Checked */}
            <rect x="42" y="31" width="11" height="11" rx="2.5" fill="#E3F3E8" stroke="#2E7D4F" strokeWidth="1.4" />
            <path d="M44.5 36.5L46.8 39L51 34" stroke="#2E7D4F" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="58" y="33" width="28" height="7" rx="3" fill="#4E4A40" />
            {/* Row 2: Active Apricot */}
            <rect x="42" y="48" width="11" height="11" rx="2.5" fill="#FDF3EC" stroke="#C86728" strokeWidth="1.4" />
            <rect x="58" y="50" width="26" height="7" rx="3" fill="#E08B52" />
            {/* Row 3: Pending */}
            <rect x="42" y="65" width="11" height="11" rx="2.5" fill="#FAF5EC" stroke="#B5A58B" strokeWidth="1.4" />
            <rect x="58" y="67" width="22" height="7" rx="3" fill="#D5CBB8" />
          </g>
          {/* Floating Wooden Pencil */}
          <g transform="rotate(32 102 62)">
            <rect x="96" y="36" width="9" height="38" rx="2" fill="#E07A3C" stroke="#A8511D" strokeWidth="1" />
            <rect x="96" y="32" width="9" height="6" rx="1.5" fill="#F4A896" />
            <polygon points="96,74 105,74 100.5,83" fill="#F3D8B0" />
            <polygon points="99,80 102,80 100.5,83" fill="#1D1C27" />
          </g>
        </svg>
      );

    case 'research':
    case 'resource-library':
      // Inspired by AIO English "Từ điển": open hardcover book + structured text blocks + ribbon bookmark
      return (
        <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="70" cy="86" rx="52" ry="6" fill="#473614" fillOpacity="0.12" />
          {/* Book Cover Base */}
          <path d="M22 28C22 24.5 25 22 28.5 22H67V76H28.5C25 76 22 73.5 22 70V28Z" fill="#9E7B46" />
          <path d="M118 28C118 24.5 115 22 111.5 22H73V76H111.5C115 76 118 73.5 118 70V28Z" fill="#876635" />
          {/* Left & Right Cream Pages */}
          <path d="M26 25C38 23 54 24 68 28V73C54 69 38 68 26 70V25Z" fill="#FEFDFA" stroke="#C2AA78" strokeWidth="1.2" />
          <path d="M114 25C102 23 86 24 72 28V73C86 69 102 68 114 70V25Z" fill="#FAF5EC" stroke="#C2AA78" strokeWidth="1.2" />
          {/* Center Spine */}
          <rect x="68" y="27" width="4" height="47" fill="#C2AA78" />
          {/* Left Page Content */}
          <rect x="33" y="34" width="16" height="5" rx="2" fill="#8F6F2E" />
          <rect x="33" y="44" width="26" height="3.5" rx="1.7" fill="#C7BDA9" />
          <rect x="33" y="51" width="24" height="3.5" rx="1.7" fill="#C7BDA9" />
          <rect x="33" y="58" width="20" height="3.5" rx="1.7" fill="#D8CFB8" />
          {/* Right Page Content */}
          <rect x="79" y="35" width="25" height="9" rx="2.5" fill="#EDE1C5" />
          <rect x="79" y="49" width="26" height="3.5" rx="1.7" fill="#C7BDA9" />
          <rect x="79" y="56" width="22" height="3.5" rx="1.7" fill="#C7BDA9" />
          {/* Crimson Ribbon Bookmark hanging out */}
          <path d="M96 68V87L101 82L106 87V68H96Z" fill="#C84B6B" />
        </svg>
      );

    case 'media-studio':
    case 'publishing':
      // Inspired by AIO English "Video": angled dark plum film frame + play button + perforated ticket
      return (
        <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="70" cy="88" rx="48" ry="6" fill="#571A30" fillOpacity="0.12" />
          {/* Tilted Film Frame */}
          <g transform="rotate(-6 62 50)">
            <rect x="20" y="22" width="78" height="52" rx="7" fill="#5E3750" stroke="#422337" strokeWidth="1.5" />
            {/* Inner Screen */}
            <rect x="27" y="31" width="64" height="34" rx="4" fill="#FCF0F4" />
            {/* Film Sprocket Holes Top & Bottom */}
            {[27, 39, 51, 63, 75, 87].map((x) => (
              <React.Fragment key={x}>
                <rect x={x} y="25" width="5" height="3.2" rx="1" fill="#F4D5DF" />
                <rect x={x} y="68" width="5" height="3.2" rx="1" fill="#F4D5DF" />
              </React.Fragment>
            ))}
            {/* Play Circle */}
            <circle cx="59" cy="48" r="11" fill="#D46A8C" />
            <polygon points="56,43 56,53 65,48" fill="#FEFDFA" />
          </g>
          {/* Overlapping Perforated Coral Ticket */}
          <g transform="rotate(14 102 66)">
            <rect x="82" y="52" width="40" height="22" rx="4" fill="#E8997A" stroke="#C47152" strokeWidth="1.2" />
            <line x1="94" y1="54" x2="94" y2="72" stroke="#FEFDFA" strokeWidth="1.2" strokeDasharray="2 2" />
            <rect x="99" y="59" width="16" height="3" rx="1.5" fill="#FEFDFA" fillOpacity="0.85" />
            <rect x="99" y="65" width="11" height="3" rx="1.5" fill="#FEFDFA" fillOpacity="0.65" />
          </g>
        </svg>
      );

    case 'runtime':
    case 'system-management':
    case 'desktop':
    default:
      // Inspired by AIO English "Lộ trình" & "Đọc & dịch": tri-fold map + dashed route + red location pin
      return (
        <svg viewBox="0 0 140 100" fill="none" className={className} aria-hidden="true">
          <ellipse cx="70" cy="88" rx="48" ry="6" fill="#164228" fillOpacity="0.11" />
          {/* Tri-fold Map Panels */}
          <polygon points="22,26 52,20 52,74 22,80" fill="#FEFDFA" stroke="#7AB893" strokeWidth="1.4" />
          <polygon points="52,20 86,28 86,82 52,74" fill="#D2E9DA" stroke="#7AB893" strokeWidth="1.4" />
          <polygon points="86,28 116,20 116,74 86,82" fill="#EDF7F0" stroke="#7AB893" strokeWidth="1.4" />
          {/* Dashed Capability Route Path */}
          <path
            d="M32 62C42 46 56 44 68 54C80 64 94 56 104 38"
            stroke="#1B3F60"
            strokeWidth="2.2"
            strokeDasharray="3.5 3.5"
            strokeLinecap="round"
          />
          {/* Start Node Dot */}
          <circle cx="32" cy="62" r="4" fill="#2E7D4F" stroke="#FEFDFA" strokeWidth="1.5" />
          {/* Destination Pin */}
          <g transform="translate(96, 18)">
            <path
              d="M8 0C3.6 0 0 3.6 0 8C0 13.8 8 21 8 21C8 21 16 13.8 16 8C16 3.6 12.4 0 8 0Z"
              fill="#D9483B"
            />
            <circle cx="8" cy="8" r="3.2" fill="#FEFDFA" />
          </g>
        </svg>
      );
  }
}

/**
 * Small 28x28 rounded square module icon badge matching AIO English sidebar icons
 */
export function MiroSidebarModuleBadge({
  topic,
  color,
}: {
  topic: MiroIllustrationTopic;
  color: ModuleColorId;
}) {
  const bgMap: Record<ModuleColorId, string> = {
    blue: '#CBE0F2',
    lavender: '#DDD0F2',
    apricot: '#F6D7BF',
    sand: '#EADBB9',
    mint: '#C8E6D2',
    pink: '#F4CEDB',
  };
  const borderMap: Record<ModuleColorId, string> = {
    blue: '#82B1D8',
    lavender: '#9E85D1',
    apricot: '#DF9B6C',
    sand: '#C2AA78',
    mint: '#7AB893',
    pink: '#D686A1',
  };

  return (
    <span
      className="inline-flex items-center justify-center w-7 h-7 rounded-[8px] shrink-0 overflow-hidden border"
      style={{
        backgroundColor: bgMap[color],
        borderColor: borderMap[color],
      }}
    >
      <MiroModuleIllustration topic={topic} className="w-6 h-6 scale-125" />
    </span>
  );
}
