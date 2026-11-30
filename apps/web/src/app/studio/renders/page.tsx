"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { CreativeStudioWorkspace } from '@/features/studio/CreativeStudioWorkspace';

export default function StudioRendersPageRoute() {
  return (
    <AppShell>
      <CreativeStudioWorkspace initialView="renders" initialStageNumber={8} />
    </AppShell>
  );
}
