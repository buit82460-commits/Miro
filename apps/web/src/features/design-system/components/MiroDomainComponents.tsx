"use client";

import React from 'react';
import {
  Bot,
  CheckCircle2,
  Clock,
  Eye,
  FileCode2,
  Film,
  GitBranch,
  Hand,
  Layers,
  Lock,
  Play,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Volume2,
} from 'lucide-react';
import {
  TactileButton,
  TactileMetaChip,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from './TactileCommonComponents';

/* ============================================================================
   1. AI WORKSPACE DOMAIN: Plan Card, Tool Call Card, Artifact Card
   ============================================================================ */

export function MiroPlanCardDemo({
  title = 'Kế hoạch thực thi: Nghiên cứu 5 video KANS 377 & tạo kịch bản',
  steps = [
    { id: 's1', label: 'Mắt đọc (REA-MẮT): Tìm kiếm & thu thập 5 video đầu trên Profile 20', status: 'done', meta: '5/5 records · rea-eye' },
    { id: 's2', label: 'Phân tích Media (miro/media_intel): Cắt cảnh & đo nhịp âm thanh', status: 'partial', meta: '2 full · 3 audio-only' },
    { id: 's3', label: 'Tổng hợp phản chứng & đề xuất 2 góc kịch bản (Brand vs Reviewer)', status: 'running', meta: 'Đang đối chiếu' },
    { id: 's4', label: 'Xuất bản lên kênh chỉ định (Cổng duyệt fingerprint + revision)', status: 'approval', meta: 'Chờ user duyệt' },
  ],
}: {
  title?: string;
  steps?: { id: string; label: string; status: 'done' | 'running' | 'partial' | 'approval'; meta: string }[];
}) {
  return (
    <div className="ds-section-tray p-4 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-xl bg-[#DDD2ED] border border-[#9E85D1] flex items-center justify-center text-[#2E1D52]">
            <Sparkles className="size-4" />
          </span>
          <div>
            <h4 className="text-[15px] font-extrabold text-[#1D1C27]">{title}</h4>
            <p className="text-[12px] text-[#4E4A40]">Plan-Act Loop · Không tự động mở quyền ngoài scope</p>
          </div>
        </div>
        <span className="w-11 h-11 rounded-full bg-[#FEFDFA] border-2 border-[#8B713E] flex flex-col items-center justify-center text-[#1D1C27] shadow-2xs shrink-0">
          <span className="text-[12px] font-extrabold leading-none">2/4</span>
          <span className="text-[9px] font-bold text-[#7C7465]">bước</span>
        </span>
      </div>

      <div className="space-y-2">
        {steps.map((step, idx) => {
          const toneMap: Record<string, SemanticBadgeTone> = {
            done: 'success',
            running: 'info',
            partial: 'warning',
            approval: 'approval',
          };
          const labelMap: Record<string, string> = {
            done: 'ĐẠT',
            running: 'Đang chạy',
            partial: 'PARTIAL',
            approval: 'Chờ duyệt',
          };

          return (
            <div
              key={step.id}
              className={`rounded-[14px] p-3 border-[1.5px] flex items-center justify-between gap-3 transition-colors ${
                step.status === 'running'
                  ? 'bg-[#FEFDFA] border-[#8B713E] shadow-[0_2px_0_#8B713E]'
                  : 'bg-[#FAF5EC] border-[#DED6C6]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-[#E8DFCE] text-[#4E4A40] text-[12px] font-extrabold flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <div className="min-w-0">
                  <p className="text-[13.5px] font-bold text-[#1D1C27] truncate">{step.label}</p>
                  <p className="text-[11.5px] font-mono text-[#7C7465]">{step.meta}</p>
                </div>
              </div>
              <TactileSemanticBadge tone={toneMap[step.status]}>
                {labelMap[step.status]}
              </TactileSemanticBadge>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ============================================================================
   2. AUTOMATION & GOVERNANCE: Approval Gate Card & Evidence Provenance Card
   ============================================================================ */

export function MiroApprovalGateCard({
  onApprove,
  onReject,
  status = 'pending',
}: {
  onApprove?: () => void;
  onReject?: () => void;
  status?: 'pending' | 'approved' | 'rejected';
}) {
  return (
    <div className="ds-tactile-card-featured p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#F7ECD5] border border-[#D4B26A] flex items-center justify-center text-[#6B4D12]">
            <ShieldAlert className="size-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="text-[15px] font-extrabold text-[#1D1C27]">Cổng duyệt thao tác Ghi (Write Gate)</h4>
              <TactileSemanticBadge tone={status === 'approved' ? 'success' : status === 'rejected' ? 'error' : 'approval'}>
                {status === 'approved' ? 'Đã phê duyệt' : status === 'rejected' ? 'Đã từ chối' : 'Yêu cầu xác nhận'}
              </TactileSemanticBadge>
            </div>
            <p className="text-[12.5px] text-[#4E4A40]">
              Mọi lệnh WRITE qua <code className="font-mono font-bold">write_via_adapter</code> bắt buộc khớp Fingerprint & Revision.
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-[12px] bg-[#FEFDFA] border border-[#CFC4B0] p-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[12px]">
        <div>
          <span className="text-[#7C7465] block">Tài khoản đích (Actor)</span>
          <strong className="font-mono text-[#1D1C27]">@haodaojrk5</strong>
        </div>
        <div>
          <span className="text-[#7C7465] block">Profile & Tab Lease</span>
          <strong className="font-mono text-[#1D1C27]">Profile 20 · #13029</strong>
        </div>
        <div>
          <span className="text-[#7C7465] block">Revision / Hash</span>
          <strong className="font-mono text-[#1D1C27]">rev-4 · sha256:8f9a…21c</strong>
        </div>
        <div>
          <span className="text-[#7C7465] block">Chế độ mặc định</span>
          <strong className="text-[#6B4D12]">Fail-closed nếu lệch</strong>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 pt-1">
        <span className="text-[11.5px] text-[#4E4A40] font-medium">
          ⚡ Nếu mất kết nối sau click: giữ <strong className="font-mono">UNKNOWN</strong>, tuyệt đối không tự replay.
        </span>
        <div className="flex items-center gap-2">
          <TactileButton variant="ghost" size="sm" onClick={onReject} disabled={status !== 'pending'}>
            Từ chối
          </TactileButton>
          <TactileButton variant="warm-bronze" size="sm" onClick={onApprove} disabled={status !== 'pending'}>
            Phê duyệt thực thi
          </TactileButton>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   3. RESEARCH & EVIDENCE: Evidence Card (Observed vs Derived vs Unknown)
   ============================================================================ */

export function MiroEvidenceCard() {
  return (
    <div className="ds-tactile-card p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#D6E7F5] border border-[#82B1D8] flex items-center justify-center text-[#1B3F60]">
            <Eye className="size-4" />
          </span>
          <div>
            <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">Bằng chứng REA-MẮT & Phân tách Nhận thức</h4>
            <p className="text-[11.5px] text-[#7C7465]">Theo chuẩn E02/E03: Tách biệt Observed · Derived · Residual Unknown</p>
          </div>
        </div>
        <TactileMetaChip label="Provenance" value="rea-eye · verified" highlight />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[12.5px]">
        <div className="rounded-[12px] bg-[#EEF7F1] border border-[#8EC9A3] p-3 space-y-1">
          <div className="font-extrabold text-[#185C37] flex items-center justify-between">
            <span>1. OBSERVED (Quan sát thật)</span>
            <CheckCircle2 className="size-3.5" />
          </div>
          <p className="text-[#164228]">
            Video <code className="font-mono">7711654770578083093</code>: 106s, 19 shots, tỉ lệ giọng nữ 68.7%.
          </p>
        </div>

        <div className="rounded-[12px] bg-[#EDF4FA] border border-[#90B8DF] p-3 space-y-1">
          <div className="font-extrabold text-[#1E4E79] flex items-center justify-between">
            <span>2. DERIVED (Suy dẫn có căn cứ)</span>
            <Layers className="size-3.5" />
          </div>
          <p className="text-[#1B3F60]">
            Cấu trúc Brand showcase: mở đầu Black Friday + cận cảnh bộ 3 Toner/Serum/Cream.
          </p>
        </div>

        <div className="rounded-[12px] bg-[#FCF0D8] border border-[#E2B86B] p-3 space-y-1">
          <div className="font-extrabold text-[#7A4B0A] flex items-center justify-between">
            <span>3. RESIDUAL UNKNOWN</span>
            <Lock className="size-3.5" />
          </div>
          <p className="text-[#5A3606]">
            3/5 video chỉ có luồng audio-only; STT Sherpa chưa cài → không suy diễn lời thoại.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   4. LIVE WORKSPACE & HUMAN TAKEOVER: Live View Frame & Lease Control
   ============================================================================ */

export function MiroLiveTakeoverFrame({
  humanControl = false,
  onToggleControl,
}: {
  humanControl?: boolean;
  onToggleControl?: () => void;
}) {
  return (
    <div className="ds-tactile-card overflow-hidden">
      <div className="px-4 py-2.5 bg-[#EAE1CE] border-b border-[#CFC4B0] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              humanControl ? 'bg-[#C86728]' : 'bg-[#2E7D4F] animate-pulse'
            }`}
          />
          <span className="text-[12.5px] font-extrabold text-[#1D1C27]">
            {humanControl
              ? 'HUMAN TAKEOVER ACTIVE · Người dùng đang giữ quyền điều khiển'
              : 'MIRO LEASE ACTIVE · Profile 20 (inst-d01ea6bd)'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <TactileMetaChip label="Bridge" value="127.0.0.1:18767" />
          <TactileButton
            variant={humanControl ? 'warm-bronze' : 'tactile-pill'}
            size="xs"
            icon={<Hand className="size-3.5" />}
            onClick={onToggleControl}
          >
            {humanControl ? 'Trả quyền cho Agent (Ack)' : 'Tiếp quản tay (Takeover)'}
          </TactileButton>
        </div>
      </div>

      <div className="p-4 ds-texture-graph bg-[#FAF5EC] space-y-3">
        <div className="flex items-center justify-between text-[12px] font-mono text-[#4E4A40] bg-[#FEFDFA] px-3 py-1.5 rounded-lg border border-[#CFC4B0]">
          <span>URL: https://www.tiktok.com/search?q=KANS%20377</span>
          <span className="text-[#185C37] font-bold">Origin Allowlisted ✓</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { id: 'rec-01', author: '@kans.official.vn', views: '142.8K', shots: '19 shots · 106s', state: 'Verified' },
            { id: 'rec-02', author: '@matmoithattha', views: '89.4K', shots: '13 shots · 35.5s', state: 'Verified' },
            { id: 'rec-03', author: '@skincare.lab.vn', views: '34.1K', shots: 'Audio probe · 74s', state: 'Audio-only' },
          ].map((item) => (
            <div key={item.id} className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-2.5 space-y-1 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold text-[#3C7FB8]">{item.author}</span>
                <span className="text-[10.5px] font-bold px-1.5 py-0.5 rounded bg-[#EDF4FA] text-[#1B3F60]">
                  {item.state}
                </span>
              </div>
              <p className="text-[12px] font-bold text-[#1D1C27]">{item.shots}</p>
              <p className="text-[11px] text-[#7C7465]">Lượt xem: {item.views}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
