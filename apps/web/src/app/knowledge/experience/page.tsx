"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { KnowledgePage } from '@/features/knowledge/KnowledgePage';

export default function KnowledgeExperiencePageRoute() {
  return (
    <AppShell>
      <KnowledgePage initialTab="experience" />
    </AppShell>
  );
}
