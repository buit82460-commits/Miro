"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { TactilePublishingPage } from '@/features/tactile-publishing/TactilePublishingPage';

export default function PublicationDetailPageRoute() {
  const params = useParams<{ publicationId: string }>();
  const id = Array.isArray(params?.publicationId) ? params.publicationId[0] : params?.publicationId;

  return (
    <AppShell>
      <TactilePublishingPage initialTab="reconcile" initialPublicationId={id} />
    </AppShell>
  );
}
