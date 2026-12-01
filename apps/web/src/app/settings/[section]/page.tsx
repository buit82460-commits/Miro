"use client";

import React from "react";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/miro-layout/AppShell";
import { TactileSettingsView, type SettingsSectionId } from "@/features/settings/TactileSettingsView";

const VALID_SECTIONS: SettingsSectionId[] = [
  "general",
  "appearance",
  "permissions",
  "storage",
  "notifications",
  "advanced",
];

export default function SettingsSectionPageRoute() {
  const params = useParams<{ section: string }>();
  const raw = Array.isArray(params?.section) ? params.section[0] : params?.section;
  const initialSection: SettingsSectionId = VALID_SECTIONS.includes(raw as SettingsSectionId)
    ? (raw as SettingsSectionId)
    : "general";

  return (
    <AppShell>
      <TactileSettingsView initialSection={initialSection} />
    </AppShell>
  );
}
