"use client";
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

export function MediaToolsView() {
  const [text, setText] = useState("");
  const [out, setOut] = useState<unknown>(null);
  const [kind, setKind] = useState("whatsapp");
  const [handle, setHandle] = useState("");
  const [linkOut, setLinkOut] = useState<unknown>(null);
  const src = useQuery({ queryKey: ["hedra", "media-src"], queryFn: () => HedraService.mediaSources() });
  const tpl = useQuery({ queryKey: ["hedra", "tpl"], queryFn: () => HedraService.toolTemplates() });
  return (
    <div style={{ padding: 24, display: "grid", gap: 16 }}>
      <TactilePageHeader topic="media-studio" moduleColor="pink" title="Media & Công cụ miễn phí" subtitle="Nguồn: máy tính / Google Drive / Cloudflare R2. Kiểm tra giới hạn 8 kênh, không lưu server." />
      <div>Nguồn: {((src.data ?? []) as { name: string }[]).map((s) => s.name).join(" · ")}</div>
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} style={{ width: "100%" }} placeholder="Dán nội dung bài — kiểm tra 8 kênh cùng lúc" />
      <TactileButton onClick={() => HedraService.mediaCheck({ text }).then(setOut)} disabled={!text}>Kiểm tra 8 kênh</TactileButton>
      {out ? <pre style={{ fontSize: 12, overflow: "auto" }}>{JSON.stringify(out, null, 2)}</pre> : null}
      <section style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16 }}>
        <h3>Tạo link chat</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <select value={kind} onChange={(e) => setKind(e.target.value)}>
            {(["whatsapp", "messenger", "zalo", "shopee"] as const).map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          <input placeholder="số / username" value={handle} onChange={(e) => setHandle(e.target.value)} />
          <TactileButton onClick={() => HedraService.chatLink({ kind, handle }).then(setLinkOut)} disabled={!handle}>Tạo link</TactileButton>
        </div>
        {linkOut ? <pre style={{ fontSize: 12 }}>{JSON.stringify(linkOut, null, 2)}</pre> : null}
      </section>
      <section style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16 }}>
        <h3>Mẫu kịch bản AI</h3>
        {((tpl.data ?? []) as { id: string; name: string; text: string }[]).map((t) => (
          <div key={t.id} style={{ fontSize: 13, padding: "4px 0" }}><b>{t.name}:</b> {t.text}</div>
        ))}
      </section>
    </div>
  );
}
