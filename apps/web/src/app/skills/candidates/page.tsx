"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { KnowledgePage } from '@/features/knowledge/KnowledgePage';

export default function CandidateSkillsPageRoute() {
  return (
    <AppShell>
      <KnowledgePage initialTab="validation" />
    </AppShell>
  );
}
