"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { BrowserPage } from '@/features/browser/BrowserPage';

export default function BrowserProfilePageRoute() {
  const params = useParams<{ profileId: string }>();
  const profileId = Array.isArray(params?.profileId) ? params.profileId[0] : params?.profileId;

  return (
    <AppShell>
      <BrowserPage initialMode="browser" initialProfileId={profileId} />
    </AppShell>
  );
}
