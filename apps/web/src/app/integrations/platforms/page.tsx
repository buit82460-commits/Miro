"use client";

import React from "react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { IntegrationsHubView } from "@/features/integrations/IntegrationsHubView";

export default function IntegrationsPlatformsPageRoute() {
  return (
    <AppShell>
      <IntegrationsHubView initialTab="platforms" />
    </AppShell>
  );
}
