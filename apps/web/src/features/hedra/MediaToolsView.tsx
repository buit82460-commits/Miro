"use client";
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

export function MediaToolsView() {
  const [text, setText] = useState("");
  const [out, setOut] = useState<unknown>(null);
  const src = useQuery({ queryKey: ["hedra", "media-src"], queryFn: () => HedraService.mediaSources() });
  return (
    <div style={{ padding: 24, display: "grid", gap: 16 }}>
      <TactilePageHeader title="Media & Công cụ miễn phí" subtitle="Nguồn: máy tính / Google Drive / Cloudflare R2. Kiểm tra giới hạn 8 kênh, không lưu server." />
      <div>Nguồn: {((src.data ?? []) as { name: string }[]).map((s) => s.name).join(" · ")}</div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} style={{ width: "100%" }} placeholder="Dán nội dung bài — kiểm tra 8 kênh cùng lúc" />
      <TactileButton onClick={() => HedraService.mediaCheck({ text }).then(setOut)} disabled={!text}>Kiểm tra 8 kênh</TactileButton>
      {out ? <pre style={{ fontSize: 12, overflow: "auto" }}>{JSON.stringify(out, null, 2)}</pre> : null}
    </div>
  );
}
