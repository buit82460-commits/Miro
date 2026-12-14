"use client";
import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactileInput, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

const sectionCls =
  "rounded-[18px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-5 space-y-3";
const selectCls =
  "h-10 rounded-[12px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] px-3.5 text-[14px] text-[var(--ds-ink-primary)] focus:outline-none focus:border-[var(--ds-bronze-dark)] shrink-0";
const textareaCls =
  "w-full rounded-[12px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] px-3.5 py-2.5 text-[14px] text-[var(--ds-ink-primary)] placeholder:text-[var(--ds-ink-subtle)] focus:outline-none focus:border-[var(--ds-bronze-dark)]";
const preCls =
  "max-h-64 overflow-auto rounded-[12px] bg-[var(--ds-surface-cream)] border border-[var(--ds-border-hairline)] p-3 font-mono text-[11px] text-[var(--ds-ink-primary)] whitespace-pre-wrap break-all";

export function MediaToolsView() {
  const [text, setText] = useState("");
  const [out, setOut] = useState<unknown>(null);
  const [kind, setKind] = useState("whatsapp");
  const [handle, setHandle] = useState("");
  const [linkOut, setLinkOut] = useState<unknown>(null);
  const src = useQuery({ queryKey: ["hedra", "media-src"], queryFn: () => HedraService.mediaSources() });
  const tpl = useQuery({ queryKey: ["hedra", "tpl"], queryFn: () => HedraService.toolTemplates() });
  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader topic="media-studio" moduleColor="pink" title="Media & Công cụ miễn phí" subtitle="Nguồn: máy tính / Google Drive / Cloudflare R2. Kiểm tra giới hạn 8 kênh, không lưu server." />
        <div className="text-[13px] text-[var(--ds-ink-secondary)]">Nguồn: {((src.data ?? []) as { name: string }[]).map((s) => s.name).join(" · ")}</div>
        <section className={sectionCls}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={5} className={textareaCls} placeholder="Dán nội dung bài — kiểm tra 8 kênh cùng lúc" />
          <TactileButton onClick={() => HedraService.mediaCheck({ text }).then(setOut)} disabled={!text}>Kiểm tra 8 kênh</TactileButton>
          {out ? <pre className={preCls}>{JSON.stringify(out, null, 2)}</pre> : null}
        </section>
        <section className={sectionCls}>
          <h3 className="text-[16px] font-extrabold text-[var(--ds-ink-primary)]">Tạo link chat</h3>
          <div className="flex flex-wrap gap-2">
            <select value={kind} onChange={(e) => setKind(e.target.value)} className={selectCls}>
              {(["whatsapp", "messenger", "zalo", "shopee"] as const).map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <div className="flex-1 min-w-[180px]">
              <TactileInput placeholder="số / username" value={handle} onChange={(e) => setHandle(e.target.value)} />
            </div>
            <TactileButton onClick={() => HedraService.chatLink({ kind, handle }).then(setLinkOut)} disabled={!handle}>Tạo link</TactileButton>
          </div>
          {linkOut ? <pre className={preCls}>{JSON.stringify(linkOut, null, 2)}</pre> : null}
        </section>
        <section className={sectionCls}>
          <h3 className="text-[16px] font-extrabold text-[var(--ds-ink-primary)]">Mẫu kịch bản AI</h3>
          {((tpl.data ?? []) as { id: string; name: string; text: string }[]).map((t) => (
            <div key={t.id} className="text-[13px] text-[var(--ds-ink-secondary)] py-1"><b className="text-[var(--ds-ink-primary)]">{t.name}:</b> {t.text}</div>
          ))}
        </section>
      </div>
    </div>
  );
}
