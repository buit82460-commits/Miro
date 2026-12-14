"use client";
import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HedraService } from "@/lib/services/hedra.service";
import { TactileButton, TactileInput, TactilePageHeader } from "@/features/design-system/components/TactileCommonComponents";

const sectionCls =
  "rounded-[18px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] shadow-[0_3px_0_var(--ds-border-standard)] p-5 space-y-3";
const textareaCls =
  "w-full rounded-[12px] bg-[var(--ds-surface-clean)] border-[1.5px] border-[var(--ds-border-standard)] px-3.5 py-2.5 text-[14px] text-[var(--ds-ink-primary)] placeholder:text-[var(--ds-ink-subtle)] focus:outline-none focus:border-[var(--ds-bronze-dark)]";
const preCls =
  "max-h-64 overflow-auto rounded-[12px] bg-[var(--ds-surface-cream)] border border-[var(--ds-border-hairline)] p-3 font-mono text-[11px] text-[var(--ds-ink-primary)] whitespace-pre-wrap break-all";

export function AiAssistantView() {
  const qc = useQueryClient();
  const cfg = useQuery({ queryKey: ["hedra", "ai"], queryFn: () => HedraService.getAiConfig() });
  const [products, setProducts] = useState("");
  const [comment, setComment] = useState("");
  const [chatOut, setChatOut] = useState<unknown>(null);
  const save = useMutation({ mutationFn: () => HedraService.putAiConfig({ products }), onSuccess: () => qc.invalidateQueries({ queryKey: ["hedra", "ai"] }) });
  const c = (cfg.data ?? {}) as { shop_info?: string; products?: string; prompts?: { cmt: string; ibx: string } };
  return (
    <div className="h-full overflow-y-auto p-4 sm:p-6">
      <div className="mx-auto max-w-[1200px] space-y-4">
        <TactilePageHeader topic="ai-workspace" moduleColor="mint" title="Trợ lý AI" subtitle="Chăm sóc khách: trả lời bình luận giấu giá + tin nhắn riêng kéo vào Hộp thư." />
        <section className={sectionCls}>
          <h3 className="text-[16px] font-extrabold text-[var(--ds-ink-primary)]">Thông tin shop / Bảng sản phẩm</h3>
          <textarea value={products} onChange={(e) => setProducts(e.target.value)} rows={4} className={textareaCls} placeholder={c.products || "Nhập danh mục, chính sách, FAQ…"} />
          <TactileButton onClick={() => save.mutate()}>Lưu cấu hình</TactileButton>
        </section>
        <section className={sectionCls}>
          <h3 className="text-[16px] font-extrabold text-[var(--ds-ink-primary)]">Chat thử (offline, không gửi thật)</h3>
          <TactileInput placeholder="Bình luận của khách…" value={comment} onChange={(e) => setComment(e.target.value)} />
          <TactileButton onClick={() => HedraService.testChat({ comment }).then(setChatOut)} disabled={!comment}>Chạy thử</TactileButton>
          {chatOut ? <pre className={preCls}>{JSON.stringify(chatOut, null, 2)}</pre> : null}
        </section>
      </div>
    </div>
  );
}
