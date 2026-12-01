"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AppShell } from "@/components/miro-layout/AppShell";
import { CreativeStudioWorkspace } from "@/features/studio/CreativeStudioWorkspace";
import {
  TactileButton,
} from "@/features/design-system/components/TactileCommonComponents";

export default function MediaPageRoute() {
  const [videoId, setVideoId] = useState("");
  const [out, setOut] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    if (!videoId.trim()) return;
    setBusy(true);
    setOut("");
    try {
      const r = await fetch(`/api/studio/project/${encodeURIComponent(videoId.trim())}`);
      const j = await r.json().catch(() => null);
      setOut(r.ok ? JSON.stringify(j)?.slice(0, 1500) : `BE lỗi ${r.status}`);
    } catch (e: unknown) {
      setOut(`Không gọi được BE: ${(e as Error)?.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell>
      <div className="h-full overflow-y-auto space-y-4">
        <CreativeStudioWorkspace />
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-6">
          <div className="ds-tactile-card p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[13.5px] font-extrabold text-[#1D1C27]">
                Tra cứu Studio Project trực tiếp từ Backend (`/api/studio/project/:id`)
              </p>
              <Link href="/media-intelligence" className="ds-btn-tactile px-3 py-1 rounded-full text-[12px] font-bold">
                Mở Media Intelligence
              </Link>
            </div>
            <div className="flex gap-2">
              <input
                value={videoId}
                onChange={(e) => setVideoId(e.target.value)}
                placeholder="video_id"
                className="flex-1 h-9 rounded-[12px] bg-[#FEFDFA] border border-[#CFC4B0] px-3 text-[13px]"
              />
              <TactileButton variant="warm-bronze" size="sm" onClick={() => void load()} disabled={busy || !videoId.trim()}>
                {busy ? "…" : "Tải project"}
              </TactileButton>
            </div>
            {out ? (
              <pre className="rounded-[12px] bg-[#FAF5EC] border border-[#CFC4B0] p-3 text-[12px] font-mono whitespace-pre-wrap">
                {out}
              </pre>
            ) : (
              <p className="text-[12px] text-[#7C7465]">
                Nhập `video_id` rồi tải — mọi phân tích media đi qua adapter `miro/media_intel` duy nhất, không gọi `cv2` trực tiếp từ UI.
              </p>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
