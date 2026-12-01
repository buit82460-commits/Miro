"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { KnowledgePage } from '@/features/knowledge/KnowledgePage';

export default function SkillsPageRoute() {
  return (
    <AppShell>
      <KnowledgePage initialTab="skills" />
    </AppShell>
  );
}
