"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { KnowledgePage } from '@/features/knowledge/KnowledgePage';

export default function KnowledgeDetailPageRoute() {
  const params = useParams<{ knowledgeId: string }>();
  const knowledgeId = Array.isArray(params?.knowledgeId)
    ? params.knowledgeId[0]
    : params?.knowledgeId;

  return (
    <AppShell>
      <KnowledgePage initialTab="knowledge" initialItemId={knowledgeId} />
    </AppShell>
  );
}
