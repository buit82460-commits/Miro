"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { WorkflowsPage } from '@/features/workflows/WorkflowsPage';

export default function WorkflowsPageRoute() {
  return (
    <AppShell>
      <WorkflowsPage />
    </AppShell>
  );
}
