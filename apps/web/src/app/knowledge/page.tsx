"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { KnowledgePage } from '@/features/knowledge/KnowledgePage';

export default function KnowledgePageRoute() {
  return (
    <AppShell>
      <KnowledgePage initialTab="knowledge" />
    </AppShell>
  );
}
