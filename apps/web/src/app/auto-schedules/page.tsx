"use client";
import React from "react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { SchedulesView } from "@/features/hedra/SchedulesView";
export default function AutoSchedulesRoute() {
  return (<AppShell><SchedulesView /></AppShell>);
}
