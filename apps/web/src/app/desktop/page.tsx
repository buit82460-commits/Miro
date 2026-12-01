"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { BrowserPage } from '@/features/browser/BrowserPage';

export default function DesktopPageRoute() {
  return (
    <AppShell>
      <BrowserPage initialMode="desktop" />
    </AppShell>
  );
}
