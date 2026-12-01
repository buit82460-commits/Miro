"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { BrowserPage } from '@/features/browser/BrowserPage';

export default function BrowserPageRoute() {
  return (
    <AppShell>
      <BrowserPage initialMode="browser" />
    </AppShell>
  );
}
