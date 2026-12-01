"use client";

import React from 'react';
import { useParams } from '@/lib/router-compat';
import { ResearchPage } from '@/features/research/ResearchPage';

export default function ResearchDetailRoutePage() {
  const params = useParams<{ researchId?: string }>();
  const researchId = Array.isArray(params?.researchId)
    ? params.researchId[0]
    : params?.researchId;

  return <ResearchPage initialResearchId={researchId} />;
}
