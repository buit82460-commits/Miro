"use client";

import React, { useState } from "react";
import { useChannels, useChannelPosts, useCreateChannel, useCreateChannelPost, useApproveChannelPost, usePublishChannelPost } from "@/hooks/data/useChannels";
import { useConnectionAccounts } from "@/hooks/data/useConnections";
import { TactileButton, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

export function ChannelsView() {
  const { data: channels = [], isLoading: loadingCh } = useChannels();
  const { data: posts = [] } = useChannelPosts();
  const acc = useConnectionAccounts();
  const createCh = useCreateChannel();
  const createPost = useCreateChannelPost();
  const approve = useApproveChannelPost();
  const publish = usePublishChannelPost();
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState("tiktok");
  const [accountId, setAccountId] = useState("");
  const [text, setText] = useState("");
  const [sel, setSel] = useState<string[]>([]);

  const accounts = (acc.data ?? []) as { account_id: string; platform: string }[];
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  return (
    <div style={{ padding: 24, display: "grid", gap: 16 }}>
      <TactilePageHeader title="Kênh" subtitle="Nhóm kênh + soạn/lịch đăng (Hedra-style). Post thật qua adapter duy nhất của platform." />
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr 1fr", gap: 16 }}>
        <section style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16 }}>
          <h3>Thêm kênh</h3>
          <input placeholder="Tên kênh" value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%", marginBottom: 8 }} />
          <select value={platform} onChange={(e) => setPlatform(e.target.value)} style={{ width: "100%", marginBottom: 8 }}>
            {["tiktok", "youtube", "facebook", "instagram", "threads", "zalo", "shopee"].map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
          <select value={accountId} onChange={(e) => setAccountId(e.target.value)} style={{ width: "100%", marginBottom: 8 }}>
            <option value="">-- account đã kết nối --</option>
            {accounts.filter((a) => a.platform === platform).map((a) => (
              <option key={a.account_id} value={a.account_id}>{a.account_id}</option>
            ))}
          </select>
          <TactileButton onClick={() => createCh.mutate({ name, platform, account_id: accountId })} disabled={!name || !accountId}>
            Thêm kênh
          </TactileButton>
          <h3 style={{ marginTop: 16 }}>Danh sách ({loadingCh ? "…" : channels.length})</h3>
          {(channels as { id: string; name: string; platform: string }[]).map((c) => (
            <label key={c.id} style={{ display: "flex", gap: 8, padding: "4px 0" }}>
              <input type="checkbox" checked={sel.includes(c.id)} onChange={() => toggle(c.id)} />
              <span>{c.name} · {c.platform} · <code>{c.id}</code></span>
            </label>
          ))}
        </section>
        <section style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16 }}>
          <h3>Soạn bài</h3>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} style={{ width: "100%" }} placeholder="Nội dung bài (dòng đầu = tiêu đề YouTube/Zalo OA)" />
          <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
            <TactileButton onClick={() => createPost.mutate({ text, channel_ids: sel })} disabled={!text || sel.length === 0}>
              Lưu nháp / Lên lịch
            </TactileButton>
          </div>
          <p style={{ color: "#666", fontSize: 12 }}>Mặc định dry-run. Post thật cần duyệt (scope=channels_post) + adapter platform.</p>
        </section>
        <section style={{ border: "1px solid #e5e5e5", borderRadius: 12, padding: 16 }}>
          <h3>Lịch đăng ({(posts as unknown[]).length})</h3>
          {(posts as { id: string; text: string; status: string; channel_ids: string[] }[]).map((p) => (
            <div key={p.id} style={{ borderTop: "1px solid #eee", padding: "8px 0" }}>
              <div style={{ fontSize: 13 }}>{p.text.slice(0, 120)}</div>
              <div style={{ fontSize: 12, color: "#666" }}>{p.status} · {p.channel_ids.join(", ")}</div>
              <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                <TactileButton onClick={() => approve.mutate({ id: p.id })}>Duyệt</TactileButton>
                <TactileButton onClick={() => publish.mutate({ id: p.id, allowPost: false })}>Dry-run</TactileButton>
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}
