"use client";
import React from "react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { WhatsAppView } from "@/features/hedra/WhatsAppView";
export default function WhatsAppRoute() {
  return (<AppShell><WhatsAppView /></AppShell>);
}
