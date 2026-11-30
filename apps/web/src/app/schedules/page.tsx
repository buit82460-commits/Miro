"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { SchedulesPage } from '@/features/schedules/SchedulesPage';

export default function SchedulesPageRoute() {
  return (
    <AppShell>
      <SchedulesPage />
    </AppShell>
  );
}
