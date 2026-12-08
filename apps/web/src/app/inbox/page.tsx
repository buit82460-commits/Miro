"use client";
import React from "react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { InboxView } from "@/features/hedra/InboxView";
export default function InboxRoute() {
  return (<AppShell><InboxView /></AppShell>);
}
