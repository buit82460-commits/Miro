"use client";

import React from 'react';
import { AppShell } from '@/components/miro-layout/AppShell';
import { CapabilitiesPage } from '@/features/system/CapabilitiesPage';

export default function CapabilitiesPageRoute() {
  return (
    <AppShell>
      <CapabilitiesPage initialTab="capabilities" />
    </AppShell>
  );
}
