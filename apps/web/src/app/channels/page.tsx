"use client";
import React from "react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { ChannelsView } from "@/features/hedra/ChannelsView";
export default function ChannelsRoute() {
  return (<AppShell><ChannelsView /></AppShell>);
}
