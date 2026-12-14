"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useChannels, useChannelPosts, useCreateChannel, useCreateChannelPost, useApproveChannelPost, usePublishChannelPost } from "@/hooks/data/useChannels";
import { useConnectionAccounts } from "@/hooks/data/useConnections";
import { ChannelsService } from "@/lib/services/channels.service";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactileInput, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

const sectionCls =
  "rounded-[18px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-5 space-y-3 h-fit";
const selectCls =
  "w-full h-10 rounded-[12px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] px-3.5 text-[14px] text-[var(--ds-ink-primary)] focus:outline-none focus:border-[var(--ds-bronze-dark)]";
const textareaCls =
  "w-full rounded-[12px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] px-3.5 py-2.5 text-[14px] text-[var(--ds-ink-primary)] placeholder:text-[var(--ds-ink-subtle)] focus:outline-none focus:border-[var(--ds-bronze-dark)]";
const h3Cls = "text-[16px] font-extrabold text-[var(--ds-ink-primary)]";
const preCls =
  "max-h-64 overflow-auto rounded-[12px] bg-[var(--ds-surface-cream)] border border-[var(--ds-border-hairline)] p-3 font-mono text-[11px] text-[var(--ds-ink-primary)] whitespace-pre-wrap break-all";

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
  const [notice, setNotice] = useState("");

  const accounts = (acc.data ?? []) as { account_id: string; platform: string }[];
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const oauthLinks = useQuery({ queryKey: ["hedra", "oauth"], queryFn: () => HedraService.oauthLinks() });
  const quota = useQuery({ queryKey: ["hedra", "quota"], queryFn: () => HedraService.quota() });
  const [bulkFiles, setBulkFiles] = useState("");
  const [bulkOut, setBulkOut] = useState<unknown>(null);
  const doOauth = async () => {
    const r = (await HedraService.oauthStart(platform)) as { auth_url: string; state: string; client_configured: boolean };
    setNotice(`OAuth ${platform}: ${r.auth_url} (state=${r.state}, client=${r.client_configured ? "da cau hinh" : "chua co client-id"})`);
    oauthLinks.refetch();
  };

  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader topic="publishing" moduleColor="blue" title="Kênh" subtitle="Nhóm kênh + soạn/lịch đăng (Hedra-style). Post thật qua adapter duy nhất của platform." />
        {notice && (
          <div className="rounded-[14px] bg-[var(--sem-approval-bg)] border-[1.5px] border-[var(--sem-approval-border)] px-4 py-3 text-[12.5px] font-bold text-[var(--sem-approval-fg)] break-all">
            {notice}
          </div>
        )}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.4fr_1fr] gap-4">
          <section className={sectionCls}>
            <h3 className={h3Cls}>Thêm kênh</h3>
            <TactileInput placeholder="Tên kênh" value={name} onChange={(e) => setName(e.target.value)} />
            <select value={platform} onChange={(e) => setPlatform(e.target.value)} className={selectCls}>
              {["tiktok", "youtube", "facebook", "instagram", "threads", "zalo", "shopee"].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)} className={selectCls}>
              <option value="">-- account đã kết nối --</option>
              {accounts.filter((a) => a.platform === platform).map((a) => (
                <option key={a.account_id} value={a.account_id}>{a.account_id}</option>
              ))}
            </select>
            <TactileButton onClick={() => createCh.mutate({ name, platform, account_id: accountId })} disabled={!name || !accountId}>
              Thêm kênh
            </TactileButton>
            <div className="space-y-2">
              <TactileButton onClick={doOauth}>Kết nối OAuth {platform}</TactileButton>
              <div className="text-[12px] text-[var(--ds-ink-muted)]">
                Quota gói: {JSON.stringify(quota.data ?? {})} · OAuth links: {((oauthLinks.data ?? []) as unknown[]).length}
              </div>
            </div>
            <h3 className={h3Cls}>Danh sách ({loadingCh ? "…" : channels.length})</h3>
            {(channels as { id: string; name: string; platform: string }[]).map((c) => (
              <label key={c.id} className="flex items-center gap-2 py-1 text-[13px] text-[var(--ds-ink-secondary)] cursor-pointer">
                <input type="checkbox" checked={sel.includes(c.id)} onChange={() => toggle(c.id)} className="accent-[var(--ds-bronze-dark)]" />
                <span>{c.name} · {c.platform} · <code className="font-mono">{c.id}</code></span>
              </label>
            ))}
          </section>
          <section className={sectionCls}>
            <h3 className={h3Cls}>Soạn bài</h3>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8} className={textareaCls} placeholder="Nội dung bài (dòng đầu = tiêu đề YouTube/Zalo OA)" />
            <div className="flex gap-2">
              <TactileButton onClick={() => createPost.mutate({ text, channel_ids: sel })} disabled={!text || sel.length === 0}>
                Lưu nháp / Lên lịch
              </TactileButton>
            </div>
            <p className="text-[var(--ds-ink-muted)] text-[12px]">Mặc định dry-run. Post thật cần duyệt (scope=channels_post) + adapter platform.</p>
            <h3 className={h3Cls}>Bulk tối đa 50 video</h3>
            <TactileInput placeholder="file1.mp4,file2.mp4…" value={bulkFiles} onChange={(e) => setBulkFiles(e.target.value)} />
            <TactileButton
              onClick={() => HedraService.bulkUpload({ filenames: bulkFiles.split(",").map((s) => s.trim()).filter(Boolean), size_mb: 10, channel_ids: sel, mode: "draft" }).then(setBulkOut)}
              disabled={!bulkFiles || sel.length === 0}
            >
              Đăng ký bulk (draft)
            </TactileButton>
            {bulkOut ? <pre className={preCls}>{JSON.stringify(bulkOut, null, 2)}</pre> : null}
          </section>
          <section className={sectionCls}>
            <h3 className={h3Cls}>Lịch đăng ({(posts as unknown[]).length})</h3>
            <TactileButton onClick={() => ChannelsService.runDue().then(() => window.location.reload())}>
              Chạy đúng lịch (quét scheduled đến giờ → đăng qua adapter)
            </TactileButton>
            {(posts as { id: string; text: string; status: string; channel_ids: string[]; publish_note?: string }[]).map((p) => (
              <div key={p.id} className="border-t border-[var(--ds-border-hairline)] py-2 space-y-1">
                <div className="text-[13px] text-[var(--ds-ink-primary)]">{p.text.slice(0, 120)}</div>
                <div className="text-[12px] text-[var(--ds-ink-muted)]">{p.status} · {p.channel_ids.join(", ")}{p.publish_note ? ` · ${p.publish_note}` : ""}</div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <TactileButton size="sm" onClick={() => approve.mutate({ id: p.id })}>Duyệt</TactileButton>
                  <TactileButton size="sm" onClick={() => publish.mutate({ id: p.id, allowPost: false })}>Dry-run</TactileButton>
                  <TactileButton size="sm" onClick={() => publish.mutate({ id: p.id, allowPost: true })}>Đăng thật (adapter)</TactileButton>
                </div>
              </div>
            ))}
          </section>
        </div>
      </div>
    </div>
  );
}
