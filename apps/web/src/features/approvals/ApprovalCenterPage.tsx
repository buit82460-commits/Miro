"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { CheckCircle2, Loader2, RotateCcw, ShieldAlert, XCircle } from 'lucide-react';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import { BeReadinessNote } from '@/features/design-system/components/BeReadinessNote';
import {
  TactileButton,
  TactileMetaChip,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';

export function ApprovalCenterPage({ initialApprovalId }: { initialApprovalId?: string }) {
  const navigate = useNavigate();
  const { approvals, publications, approveRequest, rejectRequest, revokeApproval } = useMiroScenario();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'revoked'>('all');
  const [selectedId, setSelectedId] = useState<string>(
    initialApprovalId && approvals.some((a) => a.id === initialApprovalId)
      ? initialApprovalId
      : approvals.find((a) => a.status === 'pending')?.id ?? approvals[0]?.id ?? '',
  );
  const [isLoading] = useState(false);
  const [loadError] = useState<string | null>(null);

  const filtered = useMemo(
    () => approvals.filter((a) => (filter === 'all' ? true : a.status === filter)),
    [approvals, filter],
  );
  const current = approvals.find((a) => a.id === selectedId) ?? filtered[0];
  const pendingCount = approvals.filter((a) => a.status === 'pending').length;

  const toneOf = (s: string): SemanticBadgeTone =>
    s === 'approved' ? 'success' : s === 'pending' ? 'approval' : s === 'rejected' ? 'error' : 'neutral';

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader
          topic="automation"
          moduleColor="apricot"
          title="Approval Center."
          subtitle="Cổng phê duyệt Write Gate — mọi lệnh ghi chỉ thực thi sau approval tươi, fail-closed khi quá hạn hoặc trùng journal."
          pills={[
            { id: 'pending', label: `${pendingCount} chờ duyệt` },
            { id: 'total', label: `${approvals.length} yêu cầu` },
          ]}
        />
        <ProjectContextBar />
        <FourDimStateBar />
        <BeReadinessNote page="approvals" />

        {isLoading && (
          <div className="flex items-center gap-2 rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] px-4 py-3 text-[12.5px] font-bold text-[var(--ds-ink-secondary)]">
            <Loader2 className="size-4 animate-spin" /> Đang tải yêu cầu phê duyệt…
          </div>
        )}
        {loadError && (
          <div className="rounded-[14px] bg-[var(--sem-error-bg)] border border-[var(--sem-error-border)] px-4 py-3 text-[12.5px] font-bold text-[var(--sem-error-fg)]">
            Lỗi tải Approval Center: {loadError}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          {(['all', 'pending', 'approved', 'rejected', 'revoked'] as const).map((f) => (
            <TactileButton
              key={f}
              variant={filter === f ? 'primary-ink' : 'tactile-pill'}
              size="xs"
              onClick={() => setFilter(f)}
            >
              {f === 'all' ? 'Tất cả' : f === 'pending' ? 'Chờ duyệt' : f === 'approved' ? 'Đã duyệt' : f === 'rejected' ? 'Từ chối' : 'Thu hồi'}
            </TactileButton>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
          <div className="rounded-[18px] bg-[var(--ds-surface-cream)] border-[1.5px] border-[var(--ds-border-standard)] p-3 space-y-2">
            {filtered.length === 0 && (
              <p className="px-2 py-3 text-[12.5px] font-semibold text-[var(--ds-ink-secondary)]">Không có yêu cầu nào ở trạng thái này.</p>
            )}
            {filtered.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelectedId(a.id)}
                className={`w-full text-left px-3 py-2.5 rounded-[12px] border-[1.5px] cursor-pointer ${
                  current?.id === a.id
                    ? 'bg-[var(--ds-surface-clean)] border-[var(--ds-bronze-base)] shadow-[0_2.5px_0_var(--ds-bronze-base)]'
                    : 'bg-transparent border-transparent hover:bg-[var(--ds-surface-cream)]'
                }`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-extrabold text-[var(--ds-ink-primary)] truncate">{a.title}</span>
                  <TactileSemanticBadge tone={toneOf(a.status)}>{a.status}</TactileSemanticBadge>
                </span>
                <span className="block mt-1 font-mono text-[11px] text-[var(--ds-ink-muted)]">
                  {a.id} · {a.account}
                </span>
              </button>
            ))}
          </div>

          <div className="rounded-[18px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-5 space-y-4">
            {!current ? (
              <p className="text-[13px] font-semibold text-[var(--ds-ink-secondary)]">Chưa có yêu cầu phê duyệt nào.</p>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="text-[19px] font-extrabold text-[var(--ds-ink-primary)]" style={{ fontFamily: 'var(--ds-font-display)' }}>
                      {current.title}
                    </h2>
                    <p className="mt-1 text-[12.5px] font-medium text-[var(--ds-ink-secondary)]">
                      {current.scope} · {current.profileLease} · {current.revision} · {current.expiry}
                    </p>
                  </div>
                  <TactileSemanticBadge tone={toneOf(current.status)}>{current.status}</TactileSemanticBadge>
                </div>

                <div className="flex flex-wrap gap-2">
                  <TactileMetaChip label="Action" value={current.actionType} />
                  <TactileMetaChip label="Fingerprint" value={current.fingerprint.slice(0, 20) + '…'} />
                </div>

                <div className="rounded-[14px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] p-3.5">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)] mb-2">
                    Readiness Check (4 điều kiện)
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12.5px] font-semibold text-[var(--ds-ink-primary)]">
                    <li>{current.readinessCheck.actorVerified ? '✓' : '✗'} Actor đã xác minh</li>
                    <li>{current.readinessCheck.tabFresh ? '✓' : '✗'} Tab tươi (fresh lease)</li>
                    <li>{current.readinessCheck.noDuplicateJournal ? '✓' : '✗'} Không trùng journal</li>
                    <li>{current.readinessCheck.gatewayOnline ? '✓' : '✗'} Gateway online</li>
                  </ul>
                </div>

                <div className="rounded-[14px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] p-3.5">
                  <p className="text-[12px] font-extrabold uppercase tracking-wider text-[var(--ds-bronze-dark)] mb-2">
                    Tác động dự kiến
                  </p>
                  <ul className="list-disc ml-5 space-y-1 text-[12.5px] font-medium text-[var(--ds-ink-primary)]">
                    {current.expectedEffects.map((e, i) => (
                      <li key={i}>{e}</li>
                    ))}
                  </ul>
                </div>

                {current.status === 'pending' && (
                  <div className="flex flex-wrap gap-2">
                    <TactileButton
                      variant="warm-bronze"
                      size="sm"
                      icon={<CheckCircle2 className="size-4" />}
                      onClick={() => approveRequest(current.id)}
                    >
                      Duyệt intent
                    </TactileButton>
                    <TactileButton
                      variant="destructive"
                      size="sm"
                      icon={<XCircle className="size-4" />}
                      onClick={() => rejectRequest(current.id)}
                    >
                      Từ chối
                    </TactileButton>
                  </div>
                )}
                {current.status === 'approved' && (
                  <TactileButton variant="ghost" size="sm" icon={<RotateCcw className="size-4" />} onClick={() => revokeApproval(current.id)}>
                    Thu hồi approval
                  </TactileButton>
                )}
                {current.publicationId && (
                  <TactileButton
                    variant="tactile-pill"
                    size="sm"
                    icon={<ShieldAlert className="size-4" />}
                    onClick={() => {
                      const pub = publications.find((p) => p.id === current.publicationId);
                      navigate(pub ? `/publishing/${pub.id}` : '/publishing');
                    }}
                  >
                    Mở Publication liên kết
                  </TactileButton>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
