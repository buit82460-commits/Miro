"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { ProjectsPage } from '@/features/projects/ProjectsPage';

export default function ProjectsPageRoute() {
  return (
    <AppShell>
      <ProjectsPage />
    </AppShell>
  );
}
