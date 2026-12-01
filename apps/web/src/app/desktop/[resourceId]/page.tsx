"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { BrowserPage } from '@/features/browser/BrowserPage';

export default function DesktopResourcePageRoute() {
  const params = useParams<{ resourceId: string }>();
  const resourceId = Array.isArray(params?.resourceId) ? params.resourceId[0] : params?.resourceId;

  return (
    <AppShell>
      <BrowserPage initialMode="desktop" initialResourceId={resourceId} />
    </AppShell>
  );
}
