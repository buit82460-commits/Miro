"use client";

import React from 'react';
import { useParams } from 'next/navigation';
import { AppShell } from '@/components/miro-layout/AppShell';
import { ApprovalCenterPage } from '@/features/approvals/ApprovalCenterPage';

export default function ApprovalDetailPageRoute() {
  const params = useParams<{ approvalId: string }>();
  const approvalId = Array.isArray(params?.approvalId) ? params.approvalId[0] : params?.approvalId;

  return (
    <AppShell>
      <ApprovalCenterPage initialApprovalId={approvalId} />
    </AppShell>
  );
}
