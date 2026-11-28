"use client";

import React, { useEffect, useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Activity, Blocks, Loader2, Plug2, Stethoscope } from 'lucide-react';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
import { BeReadinessNote } from '@/features/design-system/components/BeReadinessNote';
import {
  TactileButton,
  TactilePageHeader,
  TactileSemanticBadge,
  type SemanticBadgeTone,
} from '@/features/design-system/components/TactileCommonComponents';

export function CapabilitiesPage({ initialTab = 'capabilities' }: { initialTab?: 'capabilities' | 'evaluation' }) {
  const navigate = useNavigate();
  const { capabilityGroups, compositeCapabilities } = useMiroScenario();
  const [tab, setTab] = useState<'capabilities' | 'evaluation'>(initialTab);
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

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader
          topic="runtime"
          moduleColor="mint"
          title="Quản lý hệ thống."
          subtitle="Capabilities + Capability Doctor + Composite C01–C13 — mọi năng lực bị chặn đều có gap note và chiến lược thay thế."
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
            <Loader2 className="size-4 animate-spin" /> Đang tải capabilities…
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
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {capabilityGroups.map((c) => (
              <div key={c.id} className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-extrabold text-[var(--ds-bronze-dark)]">{c.code}</span>
                  <TactileSemanticBadge tone={toneOf(c.status)}>{c.status}</TactileSemanticBadge>
                </div>
                <h3 className="text-[15px] font-extrabold text-[var(--ds-ink-primary)]">{c.title}</h3>
                <p className="font-mono text-[11px] text-[var(--ds-ink-muted)] break-all">{c.adapterPath}</p>
                <p className="text-[12.5px] font-semibold text-[var(--sem-success-fg)]">{c.doctorCheck}</p>
                {c.gapNote && (
                  <p className="rounded-[10px] bg-[var(--sem-approval-bg)] border border-[var(--sem-approval-border)] px-3 py-2 text-[12px] font-bold text-[var(--sem-approval-fg)]">
                    Gap: {c.gapNote}
                  </p>
                )}
                <p className="text-[11.5px] font-medium text-[var(--ds-ink-muted)]">{c.category}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {compositeCapabilities.map((c) => (
              <div key={c.code} className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-extrabold text-[var(--ds-ink-primary)]">{c.code} · {c.title}</span>
                  <TactileSemanticBadge tone={toneOf(c.status)}>{c.status}</TactileSemanticBadge>
                </div>
                <p className="text-[12.5px] font-medium text-[var(--ds-ink-secondary)]">{c.description}</p>
                <p className="text-[12px] font-semibold text-[var(--mod-lavender-ink)]">
                  Evidence KANS 377: {c.kans377Evidence}
                </p>
                <p className="text-[11.5px] font-medium text-[var(--ds-ink-muted)]">
                  Modules: {c.involvedModules.join(' · ')}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
