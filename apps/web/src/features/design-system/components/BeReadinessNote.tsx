"use client";

import React from "react";
import { readinessOf, type ActionRow } from "@/lib/readiness/page-action-matrix";

const READY_LABEL: Record<ActionRow["readiness"], string> = {
  A_REAL_VERIFIED: "BE thật",
  B_CONNECTED_UNVERIFIED: "Đã nối, chưa verify",
  C_CONTRACT_MAPPED: "Contract khớp",
  D_DEMO: "Demo",
  E_STATIC: "Tĩnh",
  F_MISSING: "BE thiếu",
  G_BLOCKED: "BE chặn",
};

// Nhãn readiness tĩnh cho 5 pages mới: chỉ đọc matrix, KHÔNG fetch BE,
// KHÔNG đổi scenario mutations. Hiển thị các action bị chặn/thiếu để
// user biết giới hạn BE thật.
export function BeReadinessNote({ page }: { page: ActionRow["page"] }) {
  const rows = readinessOf(page);
  const flagged = rows.filter((r) => r.readiness === "G_BLOCKED" || r.readiness === "F_MISSING");
  if (flagged.length === 0) return null;
  return (
    <div className="rounded-[12px] bg-[#F7ECD5] border border-[#D4B26A] px-4 py-2.5 text-[12px] font-semibold text-[#6B4D12] space-y-1">
      <p>Giới hạn BE thật ({flagged.length}/{rows.length} action):</p>
      <ul className="list-disc ml-5 space-y-0.5 font-medium">
        {flagged.map((r) => (
          <li key={r.action}>
            {r.action} — [{READY_LABEL[r.readiness]}] {r.methodPath}. {r.note}
          </li>
        ))}
      </ul>
    </div>
  );
}
