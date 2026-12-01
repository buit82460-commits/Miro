"use client";

import React from 'react';
import { useParams } from '@/lib/router-compat';
import { CreativeStudioWorkspace } from '@/features/studio/CreativeStudioWorkspace';

export function MediaStudioPage() {
  const { assetId } = useParams<{ assetId?: string }>();
  return (
    <CreativeStudioWorkspace
      initialView="workspace"
      assetIdFromRoute={typeof assetId === 'string' ? assetId : undefined}
    />
  );
}

export { CreativeStudioWorkspace };
