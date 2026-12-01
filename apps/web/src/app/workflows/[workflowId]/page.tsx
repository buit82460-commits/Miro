"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { WorkflowsPage } from '@/features/workflows/WorkflowsPage';

export default function WorkflowDetailPageRoute() {
  const params = useParams<{ workflowId: string }>();
  const workflowId = Array.isArray(params?.workflowId)
    ? params.workflowId[0]
    : params?.workflowId;

  return (
    <AppShell>
      <WorkflowsPage initialWorkflowId={workflowId} />
    </AppShell>
  );
}
