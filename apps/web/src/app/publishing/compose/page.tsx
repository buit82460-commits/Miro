"use client";

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { TactilePublishingPage } from '@/features/tactile-publishing/TactilePublishingPage';

function PublishingComposeInner() {
  const sp = useSearchParams();
  const tab = sp.get('tab') === 'reconcile' ? 'reconcile' : sp.get('tab') === 'history' ? 'history' : 'compose';
  return (
    <AppShell>
      <TactilePublishingPage initialTab={tab} />
    </AppShell>
  );
}

export default function PublishingComposePageRoute() {
  return (
    <Suspense fallback={null}>
      <PublishingComposeInner />
    </Suspense>
  );
}
