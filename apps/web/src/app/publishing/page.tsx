"use client";

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { TactilePublishingPage } from '@/features/tactile-publishing/TactilePublishingPage';

function PublishingInner() {
  const sp = useSearchParams();
  const tabParam = sp.get('tab');
  const tab = tabParam === 'reconcile' ? 'reconcile' : tabParam === 'history' ? 'history' : tabParam === 'queue' ? 'queue' : 'compose';
  return (
    <AppShell>
      <h1 data-testid="publish-title" className="sr-only">Xuất bản</h1>
      <TactilePublishingPage initialTab={tab} />
    </AppShell>
  );
}

export default function PublishingPageRoute() {
  return (
    <Suspense fallback={null}>
      <PublishingInner />
    </Suspense>
  );
}
