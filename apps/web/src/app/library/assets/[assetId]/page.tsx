"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { LibraryPage } from '@/features/library/LibraryPage';

export default function LibraryAssetPageRoute() {
  const params = useParams<{ assetId: string }>();
  const assetId = Array.isArray(params?.assetId) ? params.assetId[0] : params?.assetId;

  return (
    <AppShell>
      <LibraryPage initialAssetId={assetId} />
    </AppShell>
  );
}
