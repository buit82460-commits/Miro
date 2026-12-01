"use client";

import React from "react";
import Link from "next/link";
import { AppShell } from "@/components/miro-layout/AppShell";
import { usePublishBatches, useReceipts } from "@/hooks/data/useMiro";
import { TactilePublishingPage } from "@/features/tactile-publishing/TactilePublishingPage";

export default function PublishPageRoute() {
  const b = usePublishBatches();
  const r = useReceipts();
  const batches: Array<Record<string, unknown>> = Array.isArray(b.data)
    ? (b.data as Array<Record<string, unknown>>)
    : [];
  const receipts: Array<Record<string, unknown>> = Array.isArray(r.data)
    ? (r.data as Array<Record<string, unknown>>)
    : [];

  return (
    <AppShell>
      <div className="h-full overflow-y-auto space-y-4">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-4 space-y-3">
          <h1 data-testid="publish-title" className="text-[20px] font-extrabold text-[#1D1C27]">
            Xuất bản
          </h1>
          <p data-testid="publish-note" className="text-[12.5px] font-medium text-[#4E4A40]">
            BE-first: dry-run (allow_post=false). Post thật chỉ sau approval tươi. BE down → 502.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="ds-tactile-card p-4 space-y-2">
              <h4 className="text-[14px] font-extrabold text-[#1D1C27]">Batch đã gửi ({batches.length})</h4>
              {b.isError ? <p className="text-[12px] text-[#8A1C1C]">Không nối BE. Kiểm tra :8770.</p> : null}
              <ul data-testid="batch-list" className="text-[12.5px] space-y-1 pl-4">
                {batches.map((x) => (
                  <li key={String(x.id)}>
                    {String(x.id)} · {String(x.platform)} · {String(x.status)}
                  </li>
                ))}
                {batches.length === 0 && !b.isPending ? <li>Chưa có batch nào.</li> : null}
              </ul>
            </div>

            <div className="ds-tactile-card p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-[14px] font-extrabold text-[#1D1C27]">Receipt ({receipts.length})</h4>
                <Link href="/publishing" className="ds-btn-bronze px-3 py-1 rounded-full text-[12px] font-bold">
                  Sang luồng Threads
                </Link>
              </div>
              <ul data-testid="receipt-list" className="text-[12.5px] space-y-1 pl-4">
                {receipts.map((x, idx) => (
                  <li key={String(x.id ?? idx)}>
                    {String(x.platform)}/{String(x.account)} · {String(x.status)}
                  </li>
                ))}
                {receipts.length === 0 ? <li>Chưa có receipt — đối soát qua Reconcile.</li> : null}
              </ul>
            </div>
          </div>
        </div>

        <TactilePublishingPage initialTab="queue" />
      </div>
    </AppShell>
  );
}
