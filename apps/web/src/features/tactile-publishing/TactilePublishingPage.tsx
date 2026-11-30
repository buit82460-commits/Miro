"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Eye, Loader2, ShieldAlert } from 'lucide-react';
import { useMiroScenario, type ScenarioPublication } from '@/lib/scenario/kans377-scenario';
import { PublishingPage } from '@/features/publishing/PublishingPage';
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

export function TactilePublishingPage({
  initialTab = 'compose',
  initialPublicationId,
}: {
  initialTab?: 'compose' | 'queue' | 'history' | 'reconcile';
  initialPublicationId?: string;
}) {
  return <PublishingHub initialTab={initialTab} initialPublicationId={initialPublicationId} />;
}

function PublishingHub({
  initialTab = 'compose',
  initialPublicationId,
}: {
  initialTab: 'compose' | 'queue' | 'history' | 'reconcile';
  initialPublicationId?: string;
}) {
  const navigate = useNavigate();
  const { publications, reconcilePublicationViaEye, reconcileError } = useMiroScenario();
  const [isReconciling, setIsReconciling] = useState(false);
  const [tab, setTab] = useState<'compose' | 'queue' | 'history' | 'reconcile'>(
    initialPublicationId ? 'reconcile' : initialTab,
  );
  const [selectedId, setSelectedId] = useState<string>(
    initialPublicationId && publications.some((p) => p.id === initialPublicationId)
      ? initialPublicationId
      : publications[0]?.id ?? '',
  );

  const current: ScenarioPublication | undefined =
    publications.find((p) => p.id === selectedId) ?? publications[0];
  const [isLoading] = useState(false);
  const [loadError] = useState<string | null>(null);

  const toneOf = (s: ScenarioPublication['status']): SemanticBadgeTone =>
    s === 'Verified' ? 'success' : s === 'Awaiting Approval' ? 'approval' : s === 'UNKNOWN' ? 'unknown' : s === 'PARTIAL' ? 'warning' : 'neutral';

  const handleReconcile = async (id: string) => {
    if (isReconciling) return; // double-click guard
    setIsReconciling(true);
    try {
      await reconcilePublicationViaEye(id);
    } finally {
      setIsReconciling(false);
    }
  };

  const queue = useMemo(
    () => publications.filter((p) => p.status !== 'UNKNOWN'),
    [publications]
  );
  const reconcileLane = useMemo(
    () => publications.filter((p) => p.status === 'UNKNOWN'),
    [publications]
  );
  const visibleList = tab === 'reconcile' ? reconcileLane : queue;

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <h1 data-testid="publish-title" className="sr-only">Xuất bản</h1>
        <TactilePageHeader
          topic="publishing"
          moduleColor="pink"
          title="Xuất bản."
          subtitle="Write Gate + Journal Reconcile — UNKNOWN chỉ Reconcile read-only qua REA-MẮT, cấm đăng lại."
          pills={[
            { id: 'unk', label: `${publications.filter((p) => p.status === 'UNKNOWN').length} UNKNOWN` },
            { id: 'wait', label: `${publications.filter((p) => p.status === 'Awaiting Approval').length} chờ duyệt` },
            { id: 'all', label: `${publications.length} publications` },
          ]}
        />
        <ProjectContextBar />
        <FourDimStateBar />
        <BeReadinessNote page="publishing" />

        {isLoading && (
          <div className="flex items-center gap-2 rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] px-4 py-3 text-[12.5px] font-bold text-[var(--ds-ink-secondary)]">
            <Loader2 className="size-4 animate-spin" /> Đang tải publications…
          </div>
        )}
        {loadError && (
          <div className="rounded-[14px] bg-[var(--sem-error-bg)] border border-[var(--sem-error-border)] px-4 py-3 text-[12.5px] font-bold text-[var(--sem-error-fg)]">
            Lỗi tải Publishing Hub: {loadError}
          </div>
        )}

        <p data-testid="publish-note" className="rounded-[12px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] px-4 py-2.5 text-[12.5px] font-semibold text-[var(--ds-ink-secondary)]">
          {tab === 'compose'
            ? 'Soạn bài — BE-first qua /api/threads/* (prepare → approve → publish). Shell demo (scenario) không đăng thật.'
            : 'Shell demo (scenario state, không phải BE): UNKNOWN chỉ Reconcile read-only qua BE /api/threads/reconcile, cấm đăng lại. Không có receipt tươi → giữ UNKNOWN.'}
        </p>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Publishing tabs">
          {(
            [
              { id: 'compose', label: 'Soạn bài (Compose)' },
              { id: 'queue', label: 'Hàng đợi & Nhật ký' },
              { id: 'history', label: 'Lịch sử' },
              { id: 'reconcile', label: 'Đối soát UNKNOWN' },
            ] as const
          ).map((t) => (
            <TactileButton
              key={t.id}
              variant={tab === t.id ? 'primary-ink' : 'tactile-pill'}
              size="sm"
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </TactileButton>
          ))}
        </div>

        {(tab === 'queue' || tab === 'reconcile' || tab === 'history') && (
          <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
            <div className="rounded-[18px] bg-[var(--ds-surface-cream)] border-[1.5px] border-[var(--ds-border-standard)] p-3 space-y-2">
              {tab === 'reconcile' && (
                <p className="rounded-[12px] bg-[#FCE6E6] border border-[#E09494] px-3 py-2 text-[11.5px] font-bold text-[#8A1C1C]">
                  Lane đối soát riêng: {reconcileLane.length} bài UNKNOWN — chỉ Reconcile read-only, cấm đăng lại.
                </p>
              )}
              {visibleList.length === 0 && (
                <p className="text-[12.5px] font-semibold text-[#4E4A40] px-1 py-2">
                  {tab === 'reconcile'
                    ? 'Không còn bài UNKNOWN nào chờ đối soát.'
                    : 'Hàng đợi trống — không có publication nào ngoài lane UNKNOWN.'}
                </p>
              )}
              {visibleList.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(p.id);
                    if (tab === 'history') navigate(`/publishing/${p.id}`);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-[12px] border-[1.5px] cursor-pointer ${
                    current?.id === p.id
                      ? 'bg-[var(--ds-surface-clean)] border-[var(--ds-bronze-base)] shadow-[0_2.5px_0_var(--ds-bronze-base)]'
                      : 'bg-transparent border-transparent hover:bg-[var(--ds-surface-cream)]'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-extrabold text-[var(--ds-ink-primary)] truncate">{p.title}</span>
                    <TactileSemanticBadge tone={toneOf(p.status)}>{p.status}</TactileSemanticBadge>
                  </span>
                  <span className="block mt-1 font-mono text-[11px] text-[var(--ds-ink-muted)]">
                    {p.id} · {p.platform} · {p.account}
                  </span>
                </button>
              ))}
            </div>

            <div className="rounded-[18px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-5 space-y-4">
              {!current ? (
                <p className="text-[13px] font-semibold text-[var(--ds-ink-secondary)]">Chưa có publication nào.</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[18px] font-extrabold text-[var(--ds-ink-primary)]" style={{ fontFamily: 'var(--ds-font-display)' }}>
                        {current.title}
                      </h2>
                      <p className="mt-1 text-[12.5px] font-medium text-[var(--ds-ink-secondary)]">
                        {current.platform} · {current.account} · {current.revision} · {current.visibility}
                      </p>
                    </div>
                    <TactileSemanticBadge tone={toneOf(current.status)}>{current.status}</TactileSemanticBadge>
                  </div>
                  <p className="rounded-[12px] bg-[var(--ds-paper-tray)] border border-[var(--ds-border-hairline)] px-3 py-2.5 text-[12.5px] font-medium text-[var(--ds-ink-primary)]">
                    {current.caption}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <TactileMetaChip label="Fingerprint" value={current.fingerprint.slice(0, 22) + '…'} />
                    {current.eyeTag6 && <TactileMetaChip label="Eye tag" value={`#${current.eyeTag6}`} />}
                    {current.postId && <TactileMetaChip label="post_id" value={current.postId} />}
                    <TactileMetaChip label="Profile" value={current.profileId} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <TactileButton variant="tactile-pill" size="sm" onClick={() => navigate(`/browser/${current.profileId}`)}>
                      Xem connection metadata · {current.profileId} (read-only)
                    </TactileButton>
                    <TactileButton variant="tactile-pill" size="sm" onClick={() => navigate('/desktop')}>
                      Xem Desktop runtime (read-only)
                    </TactileButton>
                  </div>
                  <p className="rounded-[12px] border border-[var(--ds-border-hairline)] px-3 py-2.5 text-[12.5px] font-semibold text-[var(--ds-ink-secondary)]">
                    {current.reconcileNote}
                  </p>
                  <div className="space-y-1.5">
                    {current.attempts.map((a) => (
                      <p key={a.id} className="font-mono text-[11.5px] text-[var(--ds-ink-secondary)]">
                        {a.timestamp} · {a.action} → {a.outcome}
                      </p>
                    ))}
                  </div>
                  <div className="rounded-[12px] border border-[var(--ds-border-hairline)] px-3 py-2.5 space-y-1">
                    <p className="text-[12px] font-extrabold text-[var(--ds-ink-primary)]">Biên nhận (receipts · read-only · Demo — chưa có receipt BE thật)</p>
                    {current.postId || current.receiptUrl ? (
                      <>
                        {current.postId && (
                          <p className="font-mono text-[11.5px] text-[var(--ds-ink-secondary)]">post_id: {current.postId}</p>
                        )}
                        {current.receiptUrl && (
                          <a
                            href={current.receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="block truncate font-mono text-[11.5px] underline"
                          >
                            {current.receiptUrl}
                          </a>
                        )}
                      </>
                    ) : (
                      <p className="text-[12px] font-semibold text-[var(--ds-ink-secondary)]">
                        Chưa có receipt tươi — giữ {current.status}, không nâng VERIFIED bằng local, không đăng lại.
                      </p>
                    )}
                  </div>
                  {reconcileError && current.status === 'UNKNOWN' && (
                    <p role="alert" className="rounded-[12px] bg-[#FCE6E6] border border-[#E09494] px-3 py-2.5 text-[12px] font-bold text-[#8A1C1C]">
                      {reconcileError}
                    </p>
                  )}
                  {tab === 'reconcile' && current.status !== 'UNKNOWN' && (
                    <p className="rounded-[12px] border border-[var(--ds-border-hairline)] px-3 py-2.5 text-[12px] font-semibold text-[var(--ds-ink-secondary)]">
                      Lane đối soát chỉ hiển thị bài UNKNOWN (read-only). Bài này đã {current.status} — không cần đối soát.
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {current.status === 'UNKNOWN' ? (
                      <TactileButton
                        variant="warm-bronze"
                        size="sm"
                        icon={<Eye className="size-4" />}
                        loading={isReconciling}
                        disabled={isReconciling}
                        onClick={() => handleReconcile(current.id)}
                      >
                        {isReconciling ? 'Đang đối soát…' : 'Reconcile (Read-only)'}
                      </TactileButton>
                    ) : (
                      <TactileButton
                        variant="tactile-pill"
                        size="sm"
                        icon={<Eye className="size-4" />}
                        loading={isReconciling}
                        disabled={isReconciling}
                        onClick={() => handleReconcile(current.id)}
                      >
                        {isReconciling ? 'Đang đối soát…' : 'Đối soát lại'}
                      </TactileButton>
                    )}
                    <TactileButton
                      variant="ghost"
                      size="sm"
                      icon={<ShieldAlert className="size-4" />}
                      onClick={() => navigate('/approvals')}
                    >
                      Mở Approval Center
                    </TactileButton>
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {tab === 'compose' && (
          <div className="rounded-[18px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-5">
            <PublishingPage />
          </div>
        )}
      </div>
    </div>
  );
}
