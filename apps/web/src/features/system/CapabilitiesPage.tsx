"use client";

import React, { useState } from 'react';
import { useNavigate } from '@/lib/router-compat';
import { Activity, Blocks, Plug2, Stethoscope } from 'lucide-react';
import { useMiroScenario } from '@/lib/scenario/kans377-scenario';
import {
  FourDimStateBar,
  ProjectContextBar,
} from '@/features/design-system/components/SharedWorkspaceComponents';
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

        <div className="flex flex-wrap gap-2">
          <TactileButton
            variant={tab === 'capabilities' ? 'primary-ink' : 'tactile-pill'}
            size="sm"
            icon={<Blocks className="size-4" />}
            onClick={() => setTab('capabilities')}
          >
            Capabilities & Doctor
          </TactileButton>
          <TactileButton
            variant={tab === 'evaluation' ? 'primary-ink' : 'tactile-pill'}
            size="sm"
            icon={<Activity className="size-4" />}
            onClick={() => setTab('evaluation')}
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
              <div key={c.id} className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-extrabold text-[#6E582C]">{c.code}</span>
                  <TactileSemanticBadge tone={toneOf(c.status)}>{c.status}</TactileSemanticBadge>
                </div>
                <h3 className="text-[15px] font-extrabold text-[#1D1C27]">{c.title}</h3>
                <p className="font-mono text-[11px] text-[#7C7465] break-all">{c.adapterPath}</p>
                <p className="text-[12.5px] font-semibold text-[#2E7D4F]">{c.doctorCheck}</p>
                {c.gapNote && (
                  <p className="rounded-[10px] bg-[#F7ECD5] border border-[#D4B26A] px-3 py-2 text-[12px] font-bold text-[#6B4D12]">
                    Gap: {c.gapNote}
                  </p>
                )}
                <p className="text-[11.5px] font-medium text-[#7C7465]">{c.category}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {compositeCapabilities.map((c) => (
              <div key={c.code} className="rounded-[16px] bg-[#FEFDFA] border-[1.5px] border-[#CFC4B0] p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-extrabold text-[#1D1C27]">{c.code} · {c.title}</span>
                  <TactileSemanticBadge tone={toneOf(c.status)}>{c.status}</TactileSemanticBadge>
                </div>
                <p className="text-[12.5px] font-medium text-[#4E4A40]">{c.description}</p>
                <p className="text-[12px] font-semibold text-[#2E1D52]">
                  Evidence KANS 377: {c.kans377Evidence}
                </p>
                <p className="text-[11.5px] font-medium text-[#7C7465]">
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
