"use client";

import React from 'react';
import { useParams } from '@/lib/router-compat';
import { MediaIntelligencePage } from '@/features/media-intelligence/MediaIntelligencePage';

export default function MediaIntelligenceAnalysisRoutePage() {
  const params = useParams<{ analysisId?: string }>();
  const analysisId = Array.isArray(params?.analysisId)
    ? params.analysisId[0]
    : params?.analysisId;

  return <MediaIntelligencePage initialAnalysisId={analysisId} />;
}
