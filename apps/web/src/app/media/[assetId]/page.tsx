"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/miro-layout/AppShell";
import {
  FourDimStateBar,
  ProjectContextBar,
} from "@/features/design-system/components/SharedWorkspaceComponents";
import {
  TactileButton,
  TactilePageHeader,
} from "@/features/design-system/components/TactileCommonComponents";

export default function MediaAssetPage() {
  const p = useParams<{ assetId: string }>();
  const id = Array.isArray(p?.assetId) ? p.assetId[0] : p?.assetId;
  const [vid, setVid] = useState(typeof id === "string" ? id : "");
  const [out, setOut] = useState("");

  const load = async () => {
    if (!vid.trim()) return;
    try {
      const r = await fetch(`/api/studio/project/${encodeURIComponent(vid.trim())}`);
      const j = await r.json().catch(() => null);
      setOut(r.ok ? String(JSON.stringify(j))?.slice(0, 1500) : `BE lỗi ${r.status}`);
    } catch (e: unknown) {
      setOut(`Không gọi được BE: ${(e as Error)?.message}`);
    }
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto p-4 sm:p-6">
        <div className="mx-auto max-w-[1040px] space-y-4">
          <TactilePageHeader
            topic="media-studio"
            moduleColor="pink"
            title={`Media Project · ${id ?? "—"}`}
            subtitle="Chi tiết Studio Project từ Backend & liên kết sang Creative Studio 9-Stage / Media Intelligence."
            action={
              <div className="flex gap-2">
                <Link href="/studio" className="ds-btn-bronze px-3.5 py-1.5 rounded-full text-[12.5px] font-bold">
                  Mở Creative Studio
                </Link>
                <Link href="/library" className="ds-btn-tactile px-3.5 py-1.5 rounded-full text-[12.5px] font-bold">
                  Mở Thư viện
                </Link>
              </div>
            }
          />
          <ProjectContextBar />
          <FourDimStateBar screenTitle={`Media Asset (${id})`} />

          <div className="ds-tactile-card p-5 space-y-3">
            <div className="flex gap-2">
              <input
                value={vid}
                onChange={(e) => setVid(e.target.value)}
                placeholder="video_id"
                className="flex-1 h-10 rounded-[12px] bg-[#FEFDFA] border border-[#CFC4B0] px-3.5 text-[13.5px]"
              />
              <TactileButton variant="warm-bronze" size="md" onClick={() => void load()}>
                Tải từ BE
              </TactileButton>
            </div>
            {out ? (
              <pre className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 text-[12px] font-mono whitespace-pre-wrap">
                {out}
              </pre>
            ) : (
              <p className="text-[12.5px] text-[#7C7465]">Nhập `video_id` rồi bấm Tải từ BE.</p>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
