"use client";

import React, { useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Eye, ShieldAlert } from 'lucide-react';
import { useMiroScenario, type ScenarioPublication } from '@/lib/scenario/kans377-scenario';
import { PublishingPage } from '@/features/publishing/PublishingPage';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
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
  const { publications, reconcilePublicationViaEye } = useMiroScenario();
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

  const toneOf = (s: ScenarioPublication['status']): SemanticBadgeTone =>
    s === 'Verified' ? 'success' : s === 'Awaiting Approval' ? 'approval' : s === 'UNKNOWN' ? 'unknown' : s === 'PARTIAL' ? 'warning' : 'neutral';

  const queue = useMemo(() => publications, [publications]);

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

        <p data-testid="publish-note" className="rounded-[12px] bg-[#F2EDE1] border border-[#DED6C6] px-4 py-2.5 text-[12.5px] font-semibold text-[#4E4A40]">
          dry-run mặc định (allow_post=false). UNKNOWN → chỉ Reconcile, không đăng lại.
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
            <div className="rounded-[18px] bg-[#FAF5EC] border-[1.5px] border-[#CFC4B0] p-3 space-y-2">
              {queue.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(p.id);
                    if (tab === 'history') navigate(`/publishing/${p.id}`);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-[12px] border-[1.5px] cursor-pointer ${
                    current?.id === p.id
                      ? 'bg-[#FEFDFA] border-[#8B713E] shadow-[0_2.5px_0_#8B713E]'
                      : 'bg-transparent border-transparent hover:bg-[#EFE6D1]'
                  }`}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-extrabold text-[#1D1C27] truncate">{p.title}</span>
                    <TactileSemanticBadge tone={toneOf(p.status)}>{p.status}</TactileSemanticBadge>
                  </span>
                  <span className="block mt-1 font-mono text-[11px] text-[#7C7465]">
                    {p.id} · {p.platform} · {p.account}
                  </span>
                </button>
              ))}
            </div>

            <div className="rounded-[18px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] shadow-[0_3px_0_#CFC4B0] p-5 space-y-4">
              {!current ? (
                <p className="text-[13px] font-semibold text-[#4E4A40]">Chưa có publication nào.</p>
              ) : (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-[18px] font-extrabold text-[#1D1C27]" style={{ fontFamily: 'var(--ds-font-display)' }}>
                        {current.title}
                      </h2>
                      <p className="mt-1 text-[12.5px] font-medium text-[#4E4A40]">
                        {current.platform} · {current.account} · {current.revision} · {current.visibility}
                      </p>
                    </div>
                    <TactileSemanticBadge tone={toneOf(current.status)}>{current.status}</TactileSemanticBadge>
                  </div>
                  <p className="rounded-[12px] bg-[#F2EDE1] border border-[#DED6C6] px-3 py-2.5 text-[12.5px] font-medium text-[#1D1C27]">
                    {current.caption}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <TactileMetaChip label="Fingerprint" value={current.fingerprint.slice(0, 22) + '…'} />
                    {current.eyeTag6 && <TactileMetaChip label="Eye tag" value={`#${current.eyeTag6}`} />}
                    {current.postId && <TactileMetaChip label="post_id" value={current.postId} />}
                  </div>
                  <p className="rounded-[12px] border border-[#DED6C6] px-3 py-2.5 text-[12.5px] font-semibold text-[#4E4A40]">
                    {current.reconcileNote}
                  </p>
                  <div className="space-y-1.5">
                    {current.attempts.map((a) => (
                      <p key={a.id} className="font-mono text-[11.5px] text-[#4E4A40]">
                        {a.timestamp} · {a.action} → {a.outcome}
                      </p>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {current.status === 'UNKNOWN' ? (
                      <TactileButton
                        variant="warm-bronze"
                        size="sm"
                        icon={<Eye className="size-4" />}
                        onClick={() => reconcilePublicationViaEye(current.id)}
                      >
                        Reconcile (Read-only)
                      </TactileButton>
                    ) : (
                      <TactileButton
                        variant="tactile-pill"
                        size="sm"
                        icon={<Eye className="size-4" />}
                        onClick={() => reconcilePublicationViaEye(current.id)}
                      >
                        Đối soát lại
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
          <div className="rounded-[18px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] shadow-[0_3px_0_#CFC4B0] p-5">
            <PublishingPage />
          </div>
        )}
      </div>
    </div>
  );
}
