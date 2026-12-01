"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { KnowledgePage } from '@/features/knowledge/KnowledgePage';

export default function KnowledgeEvidencePageRoute() {
  return (
    <AppShell>
      <KnowledgePage initialTab="evidence" />
    </AppShell>
  );
}
