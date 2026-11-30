"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { CreativeStudioWorkspace } from '@/features/studio/CreativeStudioWorkspace';

export default function StudioProjectPageRoute() {
  const params = useParams<{ projectId: string }>();
  const projectId = Array.isArray(params?.projectId) ? params.projectId[0] : params?.projectId;

  return (
    <AppShell>
      <CreativeStudioWorkspace initialView="projects" projectIdFromRoute={projectId} />
    </AppShell>
  );
}
