"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { LiveWorkspacePage } from '@/features/live/LiveWorkspacePage';

export default function LiveTaskPageRoute() {
  const params = useParams<{ taskId: string }>();
  const taskId = Array.isArray(params?.taskId) ? params.taskId[0] : params?.taskId;

  return (
    <AppShell>
      <LiveWorkspacePage initialTaskId={taskId} />
    </AppShell>
  );
}
