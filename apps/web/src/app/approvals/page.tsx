"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { ApprovalCenterPage } from '@/features/approvals/ApprovalCenterPage';

export default function ApprovalsPageRoute() {
  return (
    <AppShell>
      <ApprovalCenterPage />
    </AppShell>
  );
}
