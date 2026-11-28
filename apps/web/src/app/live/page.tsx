"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { LiveWorkspacePage } from '@/features/live/LiveWorkspacePage';

export default function LivePageRoute() {
  return (
    <AppShell>
      <LiveWorkspacePage />
    </AppShell>
  );
}
