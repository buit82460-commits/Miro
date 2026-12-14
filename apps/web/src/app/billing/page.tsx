"use client";
import React from "react";
import { AppShell } from "@/components/miro-layout/AppShell";
import { BillingApiView } from "@/features/hedra/BillingApiView";
export default function BillingRoute() {
  return (<AppShell><BillingApiView /></AppShell>);
}
