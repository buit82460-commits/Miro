"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Activity, Blocks, Plug2, Stethoscope } from 'lucide-react';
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

export function CapabilitiesPage({ initialTab = 'capabilities' }: { initialTab?: 'capabilities' | 'evaluation' }) {
  const navigate = useNavigate();
  const { capabilityGroups, compositeCapabilities } = useMiroScenario();
  const [tab, setTab] = useState<'capabilities' | 'evaluation'>(initialTab);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [selectedComposite, setSelectedComposite] = useState<string | null>(null);
  const [isLoading] = useState(false);
  const [loadError] = useState<string | null>(null);

  // FE-B: tab ↔ URL sync (giữ backward-compat khi vào trực tiếp URL).
  // Route /capabilities truyền initialTab="capabilities",
  // route /capabilities/evaluation truyền initialTab="evaluation".
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const toneOf = (s: string): SemanticBadgeTone =>
    s === 'Available' || s === 'Verified' ? 'success'
    : s === 'Conditional' || s === 'Partial' || s === 'Prototype Interactive' ? 'warning'
    : s === 'Blocked' ? 'error' : 'neutral';

  const activeGroup = useMemo(
    () =>
      capabilityGroups.find((c) => c.id === selectedGroupId) ??
      capabilityGroups[0] ??
      null,
    [capabilityGroups, selectedGroupId]
  );

  const activeComposite = useMemo(
    () =>
      compositeCapabilities.find((c) => c.code === selectedComposite) ??
      compositeCapabilities[0] ??
      null,
    [compositeCapabilities, selectedComposite]
  );

  const blockedGroups = useMemo(
    () => capabilityGroups.filter((c) => c.status === 'Blocked'),
    [capabilityGroups]
  );

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader
          topic="runtime"
          moduleColor="mint"
          title="Năng lực hệ thống."
          subtitle="Danh sách năng lực bên trái, chi tiết mở theo lựa chọn bên phải. Chẩn đoán kỹ thuật gom riêng cuối trang."
          pills={[
            { id: 'caps', label: `${capabilityGroups.length} capability groups` },
            { id: 'c', label: `${compositeCapabilities.length} composite C01–C13` },
          ]}
        />
        <ProjectContextBar />
        <FourDimStateBar />
        <BeReadinessNote page="system" />

        {isLoading && (
          <div className="flex items-center gap-2 rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] px-4 py-3 text-[12.5px] font-bold text-[var(--ds-ink-secondary)]">
            Đang tải capabilities…
          </div>
        )}
        {loadError && (
          <div className="rounded-[14px] bg-[var(--sem-error-bg)] border border-[var(--sem-error-border)] px-4 py-3 text-[12.5px] font-bold text-[var(--sem-error-fg)]">
            Lỗi tải Capabilities: {loadError}
          </div>
        )}
        {!isLoading && !loadError && capabilityGroups.length === 0 && compositeCapabilities.length === 0 && (
          <div className="rounded-[14px] bg-[var(--ds-surface-clean)] border border-[var(--ds-border-standard)] px-4 py-6 text-center text-[12.5px] font-bold text-[var(--ds-ink-muted)]">
            Chưa có capability nào được đăng ký trong scenario.
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <TactileButton
            variant={tab === 'capabilities' ? 'primary-ink' : 'tactile-pill'}
            size="sm"
            icon={<Blocks className="size-4" />}
            onClick={() => navigate('/capabilities')}
          >
            Capabilities & Doctor
          </TactileButton>
          <TactileButton
            variant={tab === 'evaluation' ? 'primary-ink' : 'tactile-pill'}
            size="sm"
            icon={<Activity className="size-4" />}
            onClick={() => navigate('/capabilities/evaluation')}
          >
            Evaluation (C01–C13)
          </TactileButton>
          <TactileButton variant="tactile-pill" size="sm" icon={<Plug2 className="size-4" />} onClick={() => navigate('/integrations')}>
            Integrations
          </TactileButton>
          <TactileButton variant="tactile-pill" size="sm" icon={<Stethoscope className="size-4" />} onClick={() => navigate('/runtime')}>
            Runtime
          </TactileButton>
        </div>

        {tab === 'capabilities' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Master list — chọn để mở chi tiết */}
            <div className="lg:col-span-5 rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3 space-y-2">
              <p className="px-1 text-[12px] font-extrabold uppercase tracking-wider text-[var(--ds-ink-muted)]">
                Danh sách năng lực ({capabilityGroups.length})
              </p>
              {capabilityGroups.map((c) => {
                const selected = activeGroup?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedGroupId(c.id)}
                    className={`w-full text-left rounded-[12px] p-3 border-[1.5px] transition-all space-y-1 ${
                      selected
                        ? 'bg-[#EFE5D0] border-[#6E582C]'
                        : 'bg-[#FAF5EC] border-[#CFC4B0] hover:bg-[#EFE6D1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-extrabold text-[var(--ds-bronze-dark)]">{c.code}</span>
                      <TactileSemanticBadge tone={toneOf(c.status)}>{c.status}</TactileSemanticBadge>
                    </div>
                    <p className="text-[13.5px] font-extrabold text-[var(--ds-ink-primary)] leading-snug">{c.title}</p>
                    <p className="text-[11.5px] font-medium text-[var(--ds-ink-muted)]">{c.category}</p>
                  </button>
                );
              })}
            </div>

            {/* Detail — chỉ render khi có lựa chọn */}
            <div className="lg:col-span-7 rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-5 space-y-3">
              {activeGroup ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <TactileMetaChip label={activeGroup.code} value={activeGroup.category} highlight />
                    <TactileSemanticBadge tone={toneOf(activeGroup.status)}>{activeGroup.status}</TactileSemanticBadge>
                  </div>
                  <h3 className="text-[18px] font-extrabold text-[var(--ds-ink-primary)]">{activeGroup.title}.</h3>
                  <p className="text-[13px] font-medium text-[var(--ds-ink-secondary)]">{activeGroup.doctorCheck}</p>
                  {activeGroup.gapNote && (
                    <p className="rounded-[10px] bg-[var(--sem-approval-bg)] border border-[var(--sem-approval-border)] px-3 py-2 text-[12px] font-bold text-[var(--sem-approval-fg)]">
                      Gap: {activeGroup.gapNote}
                    </p>
                  )}
                  <details className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] px-3 py-2">
                    <summary className="cursor-pointer text-[12.5px] font-extrabold text-[#6E582C]">
                      Chẩn đoán kỹ thuật (adapter, đường dẫn)
                    </summary>
                    <p className="mt-2 font-mono text-[11px] text-[var(--ds-ink-muted)] break-all">
                      {activeGroup.adapterPath}
                    </p>
                    <p className="mt-1 text-[11.5px] font-medium text-[var(--ds-ink-muted)]">
                      ID: {activeGroup.id} · Nhóm: {activeGroup.category}
                    </p>
                  </details>
                </>
              ) : (
                <p className="text-[13px] font-semibold text-[var(--ds-ink-muted)]">
                  Chọn một năng lực bên trái để xem chi tiết.
                </p>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-3 space-y-2">
              <p className="px-1 text-[12px] font-extrabold uppercase tracking-wider text-[var(--ds-ink-muted)]">
                Composite C01–C13 ({compositeCapabilities.length})
              </p>
              {compositeCapabilities.map((c) => {
                const selected = activeComposite?.code === c.code;
                return (
                  <button
                    key={c.code}
                    type="button"
                    onClick={() => setSelectedComposite(c.code)}
                    className={`w-full text-left rounded-[12px] p-3 border-[1.5px] transition-all space-y-1 ${
                      selected
                        ? 'bg-[#EFE5D0] border-[#6E582C]'
                        : 'bg-[#FAF5EC] border-[#CFC4B0] hover:bg-[#EFE6D1]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[12px] font-extrabold text-[var(--ds-ink-primary)]">{c.code}</span>
                      <TactileSemanticBadge tone={toneOf(c.status)}>{c.status}</TactileSemanticBadge>
                    </div>
                    <p className="text-[13.5px] font-extrabold text-[var(--ds-ink-primary)] leading-snug">{c.title}</p>
                  </button>
                );
              })}
            </div>
            <div className="lg:col-span-7 rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-5 space-y-3">
              {activeComposite ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-[12px] font-extrabold text-[var(--ds-ink-primary)]">
                      {activeComposite.code} · {activeComposite.title}
                    </span>
                    <TactileSemanticBadge tone={toneOf(activeComposite.status)}>{activeComposite.status}</TactileSemanticBadge>
                  </div>
                  <p className="text-[13px] font-medium text-[var(--ds-ink-secondary)]">{activeComposite.description}</p>
                  <details className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] px-3 py-2">
                    <summary className="cursor-pointer text-[12.5px] font-extrabold text-[#6E582C]">
                      Bằng chứng & module liên quan (kỹ thuật)
                    </summary>
                    <p className="mt-2 text-[12px] font-semibold text-[var(--mod-lavender-ink)]">
                      Evidence KANS 377: {activeComposite.kans377Evidence}
                    </p>
                    <p className="mt-1 text-[11.5px] font-medium text-[var(--ds-ink-muted)]">
                      Modules: {activeComposite.involvedModules.join(' · ')}
                    </p>
                  </details>
                </>
              ) : (
                <p className="text-[13px] font-semibold text-[var(--ds-ink-muted)]">
                  Chọn một composite bên trái để xem chi tiết.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Chẩn đoán kỹ thuật gom riêng — không trộn vào danh sách chính */}
        {blockedGroups.length > 0 && (
          <details className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] px-4 py-3">
            <summary className="cursor-pointer text-[13px] font-extrabold text-[var(--ds-ink-primary)]">
              Chẩn đoán kỹ thuật: {blockedGroups.length} năng lực bị chặn (Blocked)
            </summary>
            <ul className="mt-2 space-y-1.5">
              {blockedGroups.map((c) => (
                <li key={c.id} className="text-[12.5px] font-medium text-[var(--ds-ink-secondary)]">
                  <strong className="font-mono">{c.code}</strong> — {c.title}
                  {c.gapNote ? ` · Gap: ${c.gapNote}` : ''}
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>
  );
}
