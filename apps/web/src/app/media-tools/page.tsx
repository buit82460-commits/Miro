"use client";
import React from "react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { MediaToolsView } from "@/features/hedra/MediaToolsView";
export default function MediaToolsRoute() {
  return (<AppShell><MediaToolsView /></AppShell>);
}
