"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { ProjectsPage } from '@/features/projects/ProjectsPage';

export default function ProjectDetailPageRoute() {
  const params = useParams<{ projectId: string }>();
  const projectId = Array.isArray(params?.projectId) ? params.projectId[0] : params?.projectId;

  return (
    <AppShell>
      <ProjectsPage initialProjectId={projectId} />
    </AppShell>
  );
}
