"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { TasksPage } from '@/features/tasks/TasksPage';

export default function TaskDetailPageRoute() {
  const params = useParams<{ taskId: string }>();
  const taskId = Array.isArray(params?.taskId) ? params.taskId[0] : params?.taskId;

  return (
    <AppShell>
      <TasksPage initialTaskId={taskId} />
    </AppShell>
  );
}
