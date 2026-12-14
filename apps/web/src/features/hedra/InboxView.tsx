"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactileInput, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

const selectCls =
  "h-10 rounded-[12px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] px-3.5 text-[14px] text-[var(--ds-ink-primary)] focus:outline-none focus:border-[var(--ds-bronze-dark)] shrink-0";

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
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader topic="workflow" moduleColor="lavender" title="Hộp thư" subtitle="Đa kênh: messenger/instagram/whatsapp/zalo/shopee/review. Nhân viên gõ tay → AI tạm dừng." />
        <div className="flex flex-wrap gap-2">
          <select value={channel} onChange={(e) => setChannel(e.target.value)} className={selectCls}>
            {["messenger", "instagram", "whatsapp", "zalo", "shopee", "google-review", "comment"].map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="flex-1 min-w-[180px]">
            <TactileInput placeholder="peer / khách" value={peer} onChange={(e) => setPeer(e.target.value)} />
          </div>
          <TactileButton onClick={() => add.mutate()} disabled={!peer}>Thêm hội thoại</TactileButton>
        </div>
        <div className="text-[13px] text-[var(--ds-ink-secondary)]">Blocklist (không nhận): {(block.data as { items: string[] } | undefined)?.items?.join(", ") || "—"}</div>
        <div className="text-[12px] text-[var(--ds-ink-muted)]">Webhook events live: {((events.data ?? []) as unknown[]).length}</div>
        {(threads.data as { id: string; peer: string; channel: string; status: string; messages: { from: string; text: string }[] }[] ?? []).map((t) => (
          <div key={t.id} className="rounded-[16px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-4 space-y-2">
            <div className="text-[13.5px] text-[var(--ds-ink-secondary)]"><b className="text-[var(--ds-ink-primary)]">{t.peer}</b> · {t.channel} · {t.status} · <code className="font-mono">{t.id}</code></div>
            {t.messages.slice(-3).map((m, i) => <div key={i} className="text-[13px] text-[var(--ds-ink-secondary)]"><i>{m.from}:</i> {m.text}</div>)}
            <div className="flex flex-wrap gap-2 pt-1">
              <div className="flex-1 min-w-[180px]">
                <TactileInput placeholder="Trả lời…" value={reply} onChange={(e) => setReply(e.target.value)} />
              </div>
              <TactileButton size="sm" onClick={() => HedraService.replyThread(t.id, reply, true).then(inv)}>Gõ tay</TactileButton>
              <TactileButton size="sm" onClick={() => HedraService.handoff(t.id, "can-nguoi").then(inv)}>Chuyển người</TactileButton>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
