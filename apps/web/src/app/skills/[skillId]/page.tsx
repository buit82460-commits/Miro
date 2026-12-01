"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { KnowledgePage } from '@/features/knowledge/KnowledgePage';

export default function SkillDetailPageRoute() {
  const params = useParams<{ skillId: string }>();
  const skillId = Array.isArray(params?.skillId) ? params.skillId[0] : params?.skillId;

  return (
    <AppShell>
      <KnowledgePage initialTab="skills" initialItemId={skillId} />
    </AppShell>
  );
}
