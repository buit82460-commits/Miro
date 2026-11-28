"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { LibraryPage } from '@/features/library/LibraryPage';

export default function LibraryCollectionPageRoute() {
  const params = useParams<{ collectionId: string }>();
  const collectionId = Array.isArray(params?.collectionId) ? params.collectionId[0] : params?.collectionId;

  return (
    <AppShell>
      <LibraryPage initialCollectionId={collectionId} />
    </AppShell>
  );
}
