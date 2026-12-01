"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { TasksPage } from '@/features/tasks/TasksPage';

export default function TasksPageRoute() {
  return (
    <AppShell>
      <TasksPage />
    </AppShell>
  );
}
