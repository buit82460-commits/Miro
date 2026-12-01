"use client";

import React from "react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { CapabilitiesPage } from "@/features/system/CapabilitiesPage";

export default function CapabilityDetailPageRoute() {
  return (
    <AppShell>
      <CapabilitiesPage initialTab="capabilities" />
    </AppShell>
  );
}
