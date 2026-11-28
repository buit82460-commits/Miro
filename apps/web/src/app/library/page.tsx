"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { LibraryPage } from '@/features/library/LibraryPage';

export default function LibraryPageRoute() {
  return (
    <AppShell>
      <LibraryPage />
    </AppShell>
  );
}
