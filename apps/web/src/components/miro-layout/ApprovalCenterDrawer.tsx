"use client";

import React from 'react';
import { useNavigate } from '@/lib/router-compat';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  Lock,
  ShieldAlert,
  X,
} from 'lucide-react';
import { useMiroStore } from '../../stores/useMiroStore';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import {
  TactileButton,
  TactileMetaChip,
  TactileSemanticBadge,
} from '@/features/design-system/components/TactileCommonComponents';

export function ApprovalCenterDrawer() {
  const navigate = useNavigate();
  const open = useMiroStore((s) => s.approvalCenterOpen);
  const setOpen = useMiroStore((s) => s.setApprovalCenterOpen);

  const {
    approvals,
    approveRequest,
    rejectRequest,
    revokeApproval,
    publications,
    reconcilePublicationViaEye,
  } = useMiroScenario();

  if (!open) return null;

  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const resolvedApprovals = approvals.filter((a) => a.status !== 'pending');
  const unknownPublications = publications.filter((p) => p.status === 'UNKNOWN');

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1D1C27]/40 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Trung tâm Phê duyệt Write Gate"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
    >
      <div className="w-full sm:w-[480px] h-full bg-[#F3EDE0] border-l-[1.5px] border-[#C9BBA0] shadow-2xl flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#DED6C6] bg-[#FAF5EC] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              className="text-[19px] font-extrabold text-[#1D1C27]"
              style={{ fontFamily: 'var(--ds-font-display)' }}
            >
              Cổng Phê duyệt & Đối soát.
            </h2>
            <p className="text-[12px] text-[#4E4A40] font-medium">
              Mọi lệnh WRITE bắt buộc khớp Fingerprint SHA-256 & Revision
            </p>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="w-8 h-8 rounded-xl bg-[#E5DEC9] hover:bg-[#D8CEB4] text-[#1D1C27] flex items-center justify-center cursor-pointer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* 1. Pending Write Gate Approvals */}
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-extrabold text-[#1D1C27] flex items-center gap-2">
                <ShieldAlert className="size-4 text-[#C86728]" />
                <span>Yêu cầu Phê duyệt Đang chờ ({pendingApprovals.length})</span>
              </h3>
            </div>

            {pendingApprovals.length === 0 ? (
              <div className="rounded-[16px] bg-[#EEF7F1] border border-[#8EC9A3] p-4 text-[12.5px] font-bold text-[#185C37] flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>Không có yêu cầu phê duyệt nào đang tồn đọng.</span>
              </div>
            ) : (
              pendingApprovals.map((appr) => (
                <div
                  key={appr.id}
                  className="ds-tactile-card-featured p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono text-[11px] font-bold text-[#6B4D12]">
                        {appr.id} · {appr.actionType}
                      </span>
                      <h4 className="text-[14.5px] font-extrabold text-[#1D1C27]">
                        {appr.title}
                      </h4>
                    </div>
                    <TactileSemanticBadge tone="approval">Chờ duyệt</TactileSemanticBadge>
                  </div>

                  <div className="rounded-xl bg-[#FEFDFA] border border-[#CFC4B0] p-3 grid grid-cols-2 gap-2 text-[11.5px]">
                    <div>
                      <span className="text-[#7C7465] block">Actor / Tài khoản</span>
                      <strong className="font-mono text-[#1D1C27]">{appr.account}</strong>
                    </div>
                    <div>
                      <span className="text-[#7C7465] block">Lease & Profile</span>
                      <strong className="font-mono text-[#1D1C27]">{appr.profileLease}</strong>
                    </div>
                    <div>
                      <span className="text-[#7C7465] block">Revision</span>
                      <strong className="font-mono text-[#1D1C27]">{appr.revision}</strong>
                    </div>
                    <div>
                      <span className="text-[#7C7465] block">Fingerprint SHA-256</span>
                      <strong className="font-mono text-[#1D1C27]">{appr.fingerprint.slice(0, 18)}…</strong>
                    </div>
                  </div>

                  <div className="space-y-1 text-[12px] text-[#4E4A40]">
                    <strong className="font-extrabold text-[#1D1C27] block">Hệ quả thực thi:</strong>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {appr.expectedEffects.map((ef, i) => (
                        <li key={i}>{ef}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <TactileButton
                      variant="ghost"
                      size="xs"
                      onClick={() => rejectRequest(appr.id)}
                    >
                      Từ chối
                    </TactileButton>
                    <TactileButton
                      variant="warm-bronze"
                      size="xs"
                      onClick={() => approveRequest(appr.id)}
                    >
                      Phê duyệt Thực thi
                    </TactileButton>
                  </div>
                </div>
              ))
            )}
          </section>

          {/* 2. UNKNOWN Post-Submit Reconciliation */}
          <section className="space-y-2.5">
            <h3 className="text-[13.5px] font-extrabold text-[#1D1C27] flex items-center gap-2">
              <AlertTriangle className="size-4 text-[#8A1C1C]" />
              <span>Cần Đối soát UNKNOWN ({unknownPublications.length})</span>
            </h3>

            {unknownPublications.map((pub) => (
              <div
                key={pub.id}
                className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#B8AFA0] p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-[11px] font-bold text-[#5C5549]">
                      {pub.platform} · {pub.account} · Tag #{pub.eyeTag6}
                    </span>
                    <h4 className="text-[13.5px] font-extrabold text-[#1D1C27]">{pub.title}</h4>
                  </div>
                  <TactileSemanticBadge tone="unknown">UNKNOWN</TactileSemanticBadge>
                </div>
                <p className="text-[12px] text-[#4E4A40]">{pub.reconcileNote}</p>
                <div className="flex items-center justify-end gap-2">
                  <TactileButton
                    variant="tactile-pill"
                    size="xs"
                    onClick={() => {
                      setOpen(false);
                      navigate(`/publishing/${pub.id}`);
                    }}
                  >
                    Mở Biên bản
                  </TactileButton>
                  <TactileButton
                    variant="primary-ink"
                    size="xs"
                    icon={<Eye className="size-3.5" />}
                    onClick={() => void reconcilePublicationViaEye(pub.id)}
                  >
                    Đối soát REA-MẮT ngay
                  </TactileButton>
                </div>
              </div>
            ))}
          </section>

          {/* 3. History of Resolved Approvals */}
          <section className="space-y-2">
            <h3 className="text-[12.5px] font-extrabold uppercase tracking-wider text-[#7C7465]">
              Lịch sử Cổng duyệt ({resolvedApprovals.length})
            </h3>
            {resolvedApprovals.map((appr) => (
              <div
                key={appr.id}
                className="rounded-[14px] bg-[#FAF5EC] border border-[#DED6C6] p-3 flex items-center justify-between gap-2 text-[12px]"
              >
                <div className="min-w-0">
                  <p className="font-extrabold text-[#1D1C27] truncate">{appr.title}</p>
                  <p className="text-[11px] font-mono text-[#7C7465]">
                    {appr.account} · {appr.revision} · {appr.resolvedAt ?? appr.requestedAt}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <TactileSemanticBadge
                    tone={
                      appr.status === 'approved'
                        ? 'success'
                        : appr.status === 'rejected'
                        ? 'error'
                        : 'neutral'
                    }
                  >
                    {appr.status}
                  </TactileSemanticBadge>
                  {appr.status === 'approved' && (
                    <button
                      type="button"
                      onClick={() => revokeApproval(appr.id)}
                      className="text-[11px] font-bold text-[#8A1C1C] hover:underline cursor-pointer ml-1"
                    >
                      Thu hồi
                    </button>
                  )}
                </div>
              </div>
            ))}
          </section>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#DED6C6] bg-[#ECE4D3] flex items-center justify-between shrink-0">
          <TactileButton
            variant="tactile-pill"
            size="sm"
            icon={<ExternalLink className="size-3.5" />}
            onClick={() => {
              setOpen(false);
              navigate('/approvals');
            }}
          >
            Mở Approval Center đầy đủ
          </TactileButton>
          <TactileButton variant="ghost" size="sm" onClick={() => setOpen(false)}>
            Đóng
          </TactileButton>
        </div>
      </div>
    </div>
  );
}
