"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { WorkflowsPage } from '@/features/workflows/WorkflowsPage';

export default function WorkflowRunDetailPageRoute() {
  const params = useParams<{ workflowId: string; runId: string }>();
  const workflowId = Array.isArray(params?.workflowId)
    ? params.workflowId[0]
    : params?.workflowId;
  const runId = Array.isArray(params?.runId)
    ? params.runId[0]
    : params?.runId;

  return (
    <AppShell>
      <WorkflowsPage initialWorkflowId={workflowId} initialRunId={runId} />
    </AppShell>
  );
}
