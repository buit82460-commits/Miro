"use client";

import React from "react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { TactileSettingsView } from "@/features/settings/TactileSettingsView";

export default function SettingsPageRoute() {
  return (
    <AppShell>
      <TactileSettingsView initialSection="general" />
    </AppShell>
  );
}
