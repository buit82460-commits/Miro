"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

export function InboxView() {
  const qc = useQueryClient();
  const inv = () => qc.invalidateQueries({ queryKey: ["hedra", "threads"] });
  const threads = useQuery({ queryKey: ["hedra", "threads"], queryFn: () => HedraService.listThreads() });
  const block = useQuery({ queryKey: ["hedra", "block"], queryFn: () => HedraService.getBlocklist() });
  const [peer, setPeer] = useState("");
  const [channel, setChannel] = useState("messenger");
  const [reply, setReply] = useState("");
  const events = useQuery({ queryKey: ["hedra", "events"], queryFn: () => HedraService.webhookEvents(20) });
  const add = useMutation({ mutationFn: () => HedraService.addThread({ channel, peer }), onSuccess: inv });
  return (
    <div style={{ padding: 24, display: "grid", gap: 16 }}>
      <TactilePageHeader topic="workflow" moduleColor="lavender" title="Hộp thư" subtitle="Đa kênh: messenger/instagram/whatsapp/zalo/shopee/review. Nhân viên gõ tay → AI tạm dừng." />
      <div style={{ display: "flex", gap: 8 }}>
        <select value={channel} onChange={(e) => setChannel(e.target.value)}>
          {["messenger", "instagram", "whatsapp", "zalo", "shopee", "google-review", "comment"].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input placeholder="peer / khách" value={peer} onChange={(e) => setPeer(e.target.value)} />
        <TactileButton onClick={() => add.mutate()} disabled={!peer}>Thêm hội thoại</TactileButton>
      </div>
      <div>Blocklist (không nhận): {(block.data as { items: string[] } | undefined)?.items?.join(", ") || "—"}</div>
      <div style={{ fontSize: 12, color: "#666" }}>Webhook events live: {((events.data ?? []) as unknown[]).length}</div>
      {(threads.data as { id: string; peer: string; channel: string; status: string; messages: { from: string; text: string }[] }[] ?? []).map((t) => (
        <div key={t.id} style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 12 }}>
          <b>{t.peer}</b> · {t.channel} · {t.status} · <code>{t.id}</code>
          {t.messages.slice(-3).map((m, i) => <div key={i} style={{ fontSize: 13 }}><i>{m.from}:</i> {m.text}</div>)}
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <input placeholder="Trả lời…" value={reply} onChange={(e) => setReply(e.target.value)} style={{ flex: 1 }} />
            <TactileButton onClick={() => HedraService.replyThread(t.id, reply, true).then(inv)}>Gõ tay</TactileButton>
            <TactileButton onClick={() => HedraService.handoff(t.id, "can-nguoi").then(inv)}>Chuyển người</TactileButton>
          </div>
        </div>
      ))}
    </div>
  );
}
