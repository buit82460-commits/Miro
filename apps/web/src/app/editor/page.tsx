"use client";

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { VideoEditorWorkspace } from '@/features/studio/VideoEditorWorkspace';

function EditorInner() {
  const sp = useSearchParams();
  const project = sp.get('project') ?? undefined;
  return (
    <AppShell>
      <VideoEditorWorkspace projectIdFromQuery={project} />
    </AppShell>
  );
}

export default function EditorPageRoute() {
  return (
    <Suspense fallback={null}>
      <EditorInner />
    </Suspense>
  );
}
