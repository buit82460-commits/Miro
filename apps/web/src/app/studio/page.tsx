"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { CreativeStudioWorkspace } from '@/features/studio/CreativeStudioWorkspace';

export default function StudioPageRoute() {
  return (
    <AppShell>
      <CreativeStudioWorkspace initialView="workspace" />
    </AppShell>
  );
}
